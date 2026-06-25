import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { PLAN_LIMITS, limitsEnabled, type PlanId } from "./plans";

const ROLES = [
  "Software Engineer",
  "Data Analyst",
  "Data Scientist",
  "Product Manager",
  "Marketing",
  "Finance",
  "Consulting",
  "Custom Role",
] as const;
const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;

const RoleSchema = z.enum(ROLES);
const DifficultySchema = z.enum(DIFFICULTIES);

function gateway() {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("AI service is not configured.");
  return createLovableAiGatewayProvider(apiKey);
}

function extractJson<T>(raw: string): T {
  const cleaned = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Malformed AI response.");
  return JSON.parse(cleaned.slice(start, end + 1)) as T;
}

// ============== Question generation ==============
const ResumeContextSchema = z.object({
  detectedRole: z.string().max(200).optional(),
  summary: z.string().max(2000).optional(),
  skills: z.array(z.string().max(120)).max(40).optional(),
  projects: z.array(z.string().max(400)).max(15).optional(),
  experience: z.array(z.string().max(400)).max(15).optional(),
  education: z.array(z.string().max(400)).max(10).optional(),
  missingSkills: z.array(z.string().max(120)).max(20).optional(),
  rawText: z.string().max(8000).optional(),
}).partial();
export type InterviewResumeContext = z.infer<typeof ResumeContextSchema>;

const CategorySchema = z.enum(["resume", "role", "behavioral", "gap", "auto"]).default("auto");

const QuestionInput = z.object({
  role: RoleSchema,
  customRole: z.string().max(120).optional(),
  difficulty: DifficultySchema,
  previousQuestions: z.array(z.string().max(500)).max(20).default([]),
  resume: ResumeContextSchema.optional(),
  category: CategorySchema.optional(),
});

export const generateInterviewQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => QuestionInput.parse(d))
  .handler(async ({ data, context }) => {
    // Treat the first question of a session as a session start; enforce quota then.
    if (data.previousQuestions.length === 0 && limitsEnabled()) {
      const { data: prof } = await context.supabase
        .from("profiles")
        .select("plan, admin_override, interview_usage")
        .eq("id", context.userId)
        .maybeSingle();
      const { data: roles } = await context.supabase
        .from("user_roles").select("role").eq("user_id", context.userId);
      const isAdmin = prof?.admin_override === true || (roles ?? []).some((r) => r.role === "admin");
      if (!isAdmin) {
        const plan: PlanId = (prof?.plan ?? "basic") as PlanId;
        const limit = PLAN_LIMITS[plan].interview;
        if (limit >= 0 && (prof?.interview_usage ?? 0) >= limit) {
          throw new Error(`Monthly interview session limit reached (${limit}). Upgrade your plan to continue.`);
        }
      }
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.rpc("consume_quota", { _user_id: context.userId, _feature: "interview", _limit: -1 });
    }
    const role =
      data.role === "Custom Role"
        ? (data.customRole?.trim() || "Generalist")
        : data.role;

    const difficultyHints: Record<typeof DIFFICULTIES[number], string> = {
      Easy: "Easy questions: introduce yourself, strengths, weaknesses, career goals.",
      Medium: "Medium questions: behavioral, situational, past experience (STAR-style).",
      Hard: "Hard questions: technical, case study, problem solving, role-specific deep dive.",
    };

    const avoid = data.previousQuestions.length
      ? `Do NOT repeat or paraphrase any of these previously asked questions:\n- ${data.previousQuestions.join("\n- ")}`
      : "";

    const r = data.resume ?? {};
    const hasResume = !!(r.skills?.length || r.projects?.length || r.experience?.length || r.rawText);
    const resumeBlock = hasResume
      ? `\nCANDIDATE RESUME CONTEXT (use this as the PRIMARY source for the question):
- Detected role: ${r.detectedRole ?? "n/a"}
- Skills: ${(r.skills ?? []).slice(0, 20).join(", ") || "n/a"}
- Projects:\n${(r.projects ?? []).slice(0, 8).map((p) => `  • ${p}`).join("\n") || "  n/a"}
- Experience:\n${(r.experience ?? []).slice(0, 6).map((e) => `  • ${e}`).join("\n") || "  n/a"}
- ATS missing skills (gap areas): ${(r.missingSkills ?? []).slice(0, 10).join(", ") || "none"}
${r.summary ? `- Summary: ${r.summary}` : ""}
${r.rawText && !r.skills?.length ? `- Resume excerpt:\n${r.rawText.slice(0, 3000)}` : ""}`
      : "";

    const cat = data.category ?? "auto";
    const categoryHint = (() => {
      if (!hasResume) return "Ask a role-relevant question.";
      switch (cat) {
        case "resume":
          return "Ask a question DIRECTLY about a specific project, skill, internship, or experience from the candidate's resume. Reference it by name.";
        case "role":
          return `Ask a role-specific technical or domain question for a ${role}.`;
        case "behavioral":
          return "Ask a behavioral question (teamwork, conflict, leadership, failure, motivation). Tie it to their background if natural.";
        case "gap":
          return "Ask a question that probes a SKILL GAP from the ATS missing skills (e.g. how they would learn / approach it). Be encouraging, not gotcha.";
        default:
          return "Pick the most useful category for the candidate: resume-based, role-specific, behavioral, or skill-gap.";
      }
    })();

    const model = gateway()("google/gemini-3-flash-preview");
    const { text } = await generateText({
      model,
      prompt: `You are a senior interviewer at a top company. Generate ONE fresh, realistic interview question.

Role: ${role}
Difficulty: ${data.difficulty}
${difficultyHints[data.difficulty]}
${resumeBlock}

Question category for this turn: ${categoryHint}

${avoid}

Rules:
- If resume context is provided, prefer questions that reference REAL items (projects, tools, internships) from it.
- Do NOT ask generic questions if you can ask a personalized one.
- One question only. No preamble.

Return ONLY valid JSON in this exact shape (no markdown, no prose):
{"question": "..."}`,
    });
    const parsed = extractJson<{ question?: string }>(text);
    const question = (parsed.question ?? "").trim();
    if (!question) throw new Error("AI did not return a question. Please try again.");
    return { question };
  });

// ============== Latest resume context ==============
export const getLatestResumeContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("analyses")
      .select("id, created_at, detected_role, summary, missing_skills, ats_resume, resume_filename")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) {
      console.error("[getLatestResumeContext] error", error);
      return null;
    }
    if (!data) return null;
    const ats = (data.ats_resume ?? {}) as {
      skills?: string[];
      summary?: string;
      projects?: { name?: string; bullets?: string[] }[];
      experience?: { role?: string; company?: string; period?: string; bullets?: { improved?: string; original?: string }[] }[];
      education?: { degree?: string; school?: string; period?: string }[];
    };
    const projects = (ats.projects ?? []).map((p) =>
      [p?.name, (p?.bullets ?? []).slice(0, 2).join(" — ")].filter(Boolean).join(": "),
    ).filter(Boolean);
    const experience = (ats.experience ?? []).map((e) =>
      [`${e?.role ?? ""} @ ${e?.company ?? ""} (${e?.period ?? ""})`,
       (e?.bullets ?? []).map((b) => b?.improved || b?.original).filter(Boolean).slice(0, 2).join(" — ")]
        .filter(Boolean).join(" — "),
    ).filter(Boolean);
    const education = (ats.education ?? []).map((e) =>
      [e?.degree, e?.school, e?.period].filter(Boolean).join(" — "),
    ).filter(Boolean);
    const ctx: InterviewResumeContext = {
      detectedRole: (data.detected_role ?? undefined) as string | undefined,
      summary: (data.summary ?? ats.summary ?? undefined) as string | undefined,
      skills: (ats.skills ?? []) as string[],
      projects,
      experience,
      education,
      missingSkills: ((data.missing_skills as string[] | null) ?? []) as string[],
    };
    return {
      id: data.id as string,
      createdAt: data.created_at as string,
      filename: (data.resume_filename ?? null) as string | null,
      context: ctx,
    };
  });

// ============== Answer evaluation ==============
const EvaluationInput = z.object({
  question: z.string().min(1).max(1000),
  answer: z.string().min(1).max(4000),
  role: z.string().max(120).optional(),
});

const EvaluationSchema = z.object({
  overallScore: z.number().min(0).max(100),
  confidence: z.number().min(0).max(100),
  clarity: z.number().min(0).max(100),
  relevance: z.number().min(0).max(100),
  communication: z.number().min(0).max(100),
  structure: z.number().min(0).max(100),
  strengths: z.array(z.string()).max(6).default([]),
  weaknesses: z.array(z.string()).max(6).default([]),
  suggestions: z.array(z.string()).max(6).default([]),
  idealAnswer: z.string().default(""),
});
export type Evaluation = z.infer<typeof EvaluationSchema>;

export const evaluateInterviewAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => EvaluationInput.parse(d))
  .handler(async ({ data }) => {
    const model = gateway()("google/gemini-3-flash-preview");
    const { text } = await generateText({
      model,
      prompt: `Evaluate this interview answer for a ${data.role ?? "general"} interview. Be specific and concise.

Question: ${data.question}

Answer: ${data.answer}

Return ONLY valid JSON in this exact shape (numbers integers, no markdown):
{
  "overallScore": 0-100,
  "confidence": 0-100,
  "clarity": 0-100,
  "relevance": 0-100,
  "communication": 0-100,
  "structure": 0-100,
  "strengths": ["..."],
  "weaknesses": ["..."],
  "suggestions": ["..."],
  "idealAnswer": "A model-quality answer to the question."
}`,
    });
    const parsed = extractJson<unknown>(text);
    const result = EvaluationSchema.safeParse(parsed);
    if (!result.success) {
      console.error("[evaluateInterviewAnswer] schema mismatch", result.error.issues.slice(0, 3));
      throw new Error("AI returned an unexpected response. Try again.");
    }
    return result.data;
  });

// ============== Improve answer ==============
const ImproveInput = z.object({
  question: z.string().min(1).max(1000),
  answer: z.string().min(1).max(4000),
});

export const improveInterviewAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ImproveInput.parse(d))
  .handler(async ({ data }) => {
    const model = gateway()("google/gemini-3-flash-preview");
    const { text } = await generateText({
      model,
      prompt: `Rewrite the candidate's interview answer to be stronger, more structured (STAR if behavioral), and more specific. Keep the candidate's voice and any genuine details. Do not invent facts; if specifics are missing, leave neutral placeholders like "[a recent project]".

Question: ${data.question}

Original answer: ${data.answer}

Return ONLY valid JSON:
{"improvedAnswer": "..."}`,
    });
    const parsed = extractJson<{ improvedAnswer?: string }>(text);
    return { improvedAnswer: (parsed.improvedAnswer ?? "").trim() };
  });

// ============== Final report ==============
const ReportTurn = z.object({
  question: z.string(),
  answer: z.string(),
  overallScore: z.number(),
});

const ReportInput = z.object({
  role: z.string().max(120),
  difficulty: DifficultySchema,
  turns: z.array(ReportTurn).min(1).max(30),
});

const ReportSchema = z.object({
  overallScore: z.number().min(0).max(100),
  summary: z.string(),
  topStrengths: z.array(z.string()).max(6).default([]),
  improvementAreas: z.array(z.string()).max(6).default([]),
  resources: z.array(z.object({ title: z.string(), url: z.string() })).max(6).default([]),
  readiness: z.number().min(0).max(100),
});
export type InterviewReport = z.infer<typeof ReportSchema>;

export const generateInterviewReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ReportInput.parse(d))
  .handler(async ({ data }) => {
    const model = gateway()("google/gemini-3-flash-preview");
    const avg = Math.round(
      data.turns.reduce((s, t) => s + t.overallScore, 0) / data.turns.length,
    );
    const transcript = data.turns
      .map((t, i) => `Q${i + 1} (score ${t.overallScore}): ${t.question}\nA: ${t.answer}`)
      .join("\n\n");

    const { text } = await generateText({
      model,
      prompt: `You are an interview coach. Summarize the mock interview below.

Role: ${data.role}
Difficulty: ${data.difficulty}
Average per-answer score: ${avg}

Transcript:
${transcript}

Return ONLY valid JSON:
{
  "overallScore": 0-100,
  "summary": "2-4 sentence performance summary",
  "topStrengths": ["..."],
  "improvementAreas": ["..."],
  "resources": [{"title":"...","url":"https://..."}],
  "readiness": 0-100
}`,
    });
    const parsed = extractJson<unknown>(text);
    const result = ReportSchema.safeParse(parsed);
    if (!result.success) {
      console.error("[generateInterviewReport] schema mismatch", result.error.issues.slice(0, 3));
      throw new Error("AI returned an unexpected report shape.");
    }
    return result.data;
  });

// ============== Award XP (via SECURITY DEFINER RPC) ==============
const XP_REASONS = ["answer", "complete", "high_score"] as const;
const XP_AMOUNT: Record<typeof XP_REASONS[number], number> = {
  answer: 10,
  complete: 50,
  high_score: 25,
};

const AwardInput = z.object({
  reason: z.enum(XP_REASONS),
});

export const awardInterviewXp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => AwardInput.parse(d))
  .handler(async ({ data, context }) => {
    const amount = XP_AMOUNT[data.reason];
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin.rpc("award_xp", {
      _user_id: context.userId,
      _amount: amount,
    });
    if (error) {
      console.error("[awardInterviewXp] rpc error", error);
      throw new Error("Couldn't award XP.");
    }
    const result = Array.isArray(row) ? row[0] : row;
    return {
      awarded: amount,
      xp: (result?.xp as number | undefined) ?? 0,
      level: (result?.level as string | undefined) ?? "Intern",
    };
  });
