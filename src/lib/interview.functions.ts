import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const Message = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(2000, "Message is too long"),
});

const Input = z.object({
  analysis_id: z.string().uuid(),
  history: z.array(Message).max(60),
  action: z.enum(["start", "answer", "more", "harder", "easier", "skip", "hint", "end"]).default("answer"),
});


type Phase = "intro" | "behavioral" | "technical_basic" | "technical_intermediate" | "technical_advanced" | "wrap";

const PHASE_ORDER: Phase[] = [
  "intro",
  "behavioral",
  "technical_basic",
  "technical_intermediate",
  "technical_advanced",
  "wrap",
];

function pickPhase(turnIdx: number, action: string): Phase {
  if (action === "harder") {
    const i = Math.min(PHASE_ORDER.length - 2, Math.floor(turnIdx / 2) + 1);
    return PHASE_ORDER[i];
  }
  if (action === "easier") {
    const i = Math.max(0, Math.floor(turnIdx / 2) - 1);
    return PHASE_ORDER[i];
  }
  // 2 turns per phase by default
  const idx = Math.min(PHASE_ORDER.length - 1, Math.floor(turnIdx / 2));
  return PHASE_ORDER[idx];
}

export const interviewTurn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data, context }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("AI is not configured.");

    const { data: analysis, error } = await context.supabase
      .from("analyses")
      .select("detected_role, summary, missing_skills, missing_keywords, jd_text, role_title")
      .eq("id", data.analysis_id)
      .single();
    if (error || !analysis) throw new Error("Analysis not found.");

    const role =
      (analysis as { detected_role?: string; role_title?: string }).detected_role ||
      (analysis as { role_title?: string }).role_title ||
      "Software Engineer Intern";

    const turnIdx = Math.floor(data.history.filter((m) => m.role === "assistant").length);
    const phase = pickPhase(turnIdx, data.action);

    const skills = ((analysis as { missing_skills?: string[] }).missing_skills ?? []).slice(0, 8).join(", ");

    const sys = `You are an expert technical interviewer running a mock interview for an early-career candidate targeting: "${role}".
Conduct a realistic, encouraging interview. Always ask ONE question at a time.
Progression: intro -> behavioral -> technical_basic -> technical_intermediate -> technical_advanced -> wrap.
Current phase: ${phase}.
Candidate's known weak areas to probe: ${skills || "general fundamentals"}.

Action semantics:
- "answer": give SHORT (1-2 sentence) feedback on the last user answer, then ask the next question.
- "skip": the candidate skipped the previous question. Briefly acknowledge (one short sentence, encouraging, no scoring), then ask a NEW question of similar difficulty on a different sub-topic. Set "skipped": true.
- "hint": the candidate asked for a hint on the CURRENT (last asked) question. Provide a small clue (1-2 sentences) that nudges them without revealing the full answer. DO NOT ask a new question — repeat or rephrase the current question briefly so they can answer it. Set "hint": true.
- "end": the candidate ended the session early. Provide a concise wrap-up summary (3 bullets: strengths, gaps, next steps), no new question, finished=true.
- "more"/"harder"/"easier": continue with a new question at the appropriate difficulty.
- "start": open the interview warmly and ask the first question.

Rules:
- Keep total reply under 120 words.
- For technical phases, ask concrete, role-specific questions (concepts, debugging, design, code reasoning).
- For "wrap" or "end": provide the summary, set finished=true, no new question.
- Suggest 3 short example answers/angles the user could choose (not the literal answer — just directions to think about). Empty when finished or when action=hint.

Respond with ONLY valid JSON matching:
{
  "feedback": string,          // empty if first turn / for hint
  "hint": boolean,             // true only when action=hint
  "skipped": boolean,          // true only when action=skip
  "question": string,          // the next question (empty when finished; for hint, repeat the current question)
  "suggestions": string[],     // 3 short answer angles (≤8 words each); empty when finished or hint
  "phase": "${PHASE_ORDER.join('"|"')}",
  "difficulty": "intro"|"basic"|"intermediate"|"advanced",
  "finished": boolean
}`;


    const gateway = createLovableAiGatewayProvider(key);
    const model = gateway("google/gemini-3-flash-preview");

    const lastUser = [...data.history].reverse().find((m) => m.role === "user")?.content ?? "";
    const transcript = data.history
      .map((m) => `${m.role === "user" ? "Candidate" : "Interviewer"}: ${m.content}`)
      .join("\n");

    const prompt = `Transcript so far:\n${transcript || "(none — start the interview)"}\n\nLast candidate answer: ${lastUser || "(none)"}\nAction: ${data.action}\nProduce the JSON response now.`;

    let text: string;
    try {
      const r = await generateText({ model, system: sys, prompt, temperature: 0.6 });
      text = r.text;
    } catch (e) {
      console.error("[interviewTurn] gateway error", e);
      throw new Error("AI interviewer is temporarily unavailable. Please try again shortly.");
    }

    // Extract JSON
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("AI returned malformed response.");
    let parsed: {
      feedback?: string;
      question?: string;
      suggestions?: string[];
      phase?: string;
      difficulty?: string;
      finished?: boolean;
      hint?: boolean;
      skipped?: boolean;
    };
    try {
      parsed = JSON.parse(match[0]);
    } catch {
      throw new Error("AI returned malformed JSON.");
    }

    const isEnd = data.action === "end";
    return {
      feedback: parsed.feedback ?? "",
      question: parsed.question ?? "",
      suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 4) : [],
      phase: (parsed.phase as Phase) ?? phase,
      difficulty: parsed.difficulty ?? "basic",
      finished: isEnd || !!parsed.finished,
      hint: data.action === "hint" || !!parsed.hint,
      skipped: data.action === "skip" || !!parsed.skipped,
      role,
    };

  });
