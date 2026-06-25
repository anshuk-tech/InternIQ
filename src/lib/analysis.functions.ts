import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";
import { PLAN_LIMITS, limitsEnabled, type PlanId } from "./plans";

// ============ Analysis Schema ============
const AnalysisSchema = z.object({
  detected_role: z.string().describe("The most likely target role inferred from the JD and resume, e.g. 'Frontend Engineer', 'Data Analyst Intern'"),
  scores: z.object({
    resume_score: z.number().min(0).max(100),
    ats_match: z.number().min(0).max(100),
    internship_readiness: z.number().min(0).max(100),
    hiring_probability: z.number().min(0).max(100),
  }),
  summary: z.string().describe("2-3 sentence executive summary of candidate fit"),
  strengths: z.array(z.string()).min(3).max(6),
  weaknesses: z.array(z.string()).min(3).max(6),
  recommendations: z.array(z.string()).min(3).max(6),
  missing_skills: z.array(z.string()).max(12),
  missing_keywords: z.array(z.string()).max(15),
  missing_projects: z.array(z.string()).max(5).describe("Project ideas that would close gaps"),
  roadmap: z.object({
    current_readiness: z.number().min(0).max(100),
    expected_readiness: z.number().min(0).max(100),
    weeks: z.array(z.object({
      week: z.number(),
      focus: z.string(),
      tasks: z.array(z.string()).min(2).max(5),
      xp: z.number(),
    })).length(4),
  }),
  resources: z.array(z.object({
    title: z.string(),
    provider: z.string().describe("Coursera, Udemy, freeCodeCamp, YouTube, etc."),
    type: z.enum(["course", "video", "blog", "github", "practice", "book"]),
    skills: z.array(z.string()),
    difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
    duration: z.string(),
    has_certification: z.boolean(),
    url: z.string().url().refine((u) => /^https?:\/\//i.test(u), { message: "URL must be http(s)" }),
  })).min(8).max(14),
  ats_resume: z.object({
    name: z.string(),
    headline: z.string(),
    summary: z.string(),
    skills: z.array(z.string()),
    experience: z.array(z.object({
      role: z.string(),
      company: z.string(),
      period: z.string(),
      bullets: z.array(z.object({
        original: z.string(),
        improved: z.string(),
        reason: z.string(),
      })),
    })),
    projects: z.array(z.object({
      name: z.string(),
      stack: z.array(z.string()),
      bullets: z.array(z.string()),
    })),
    education: z.array(z.object({
      degree: z.string(),
      school: z.string(),
      period: z.string(),
    })),
    certifications: z.array(z.string()),
    achievements: z.array(z.string()),
  }),
});

export type AnalysisResult = z.infer<typeof AnalysisSchema>;

const Input = z.object({
  resume_text: z.string().min(50, "Resume text is too short").max(30000, "Resume text is too long"),
  resume_filename: z.string().max(255).optional(),
  resume_file_path: z.string().max(500).optional(),
  jd_text: z.string().max(10000, "Job description is too long").optional().default(""),
  role_title: z.string().max(200).optional().default(""),
});


const SYSTEM_PROMPT = `You are InternIQ, a world-class career coach, ATS expert, and hiring manager.
You analyze resumes against job descriptions and produce structured, honest, encouraging feedback for students and early-career professionals worldwide.

Rules:
- Be specific, never generic. Reference real items from the resume and JD.
- Scores must reflect actual fit; do not inflate.
- For resources, ONLY recommend from trusted providers: Coursera, Udemy, Google Career Certificates, IBM Professional Certificates, Microsoft Learn, AWS, Meta, freeCodeCamp (YouTube), CodeWithHarry (YouTube), CampusX (YouTube), Chai Aur Code (YouTube), Programming with Mosh (YouTube), Fireship (YouTube), GeeksforGeeks, Medium, roadmap.sh, MDN, LeetCode, HackerRank, InterviewBit, Codewars, Exercism, official documentation.
- URLs must be real homepages of those providers (e.g. https://www.coursera.org, https://roadmap.sh, https://leetcode.com).
- Roadmap is exactly 4 weeks. XP per week between 30 and 80.
- Improved resume bullets must use the X-Y-Z formula (Accomplished X, as measured by Y, by doing Z) and be quantified where possible.
- Do not include pricing.
- Output strictly matches the schema.`;

export const analyzeResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data, context }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("AI service is not configured.");

    // Quota enforcement — admin always bypasses, feature flag gates everyone else
    if (limitsEnabled()) {
      const { data: prof } = await context.supabase
        .from("profiles")
        .select("plan, admin_override, resume_usage, usage_reset_at")
        .eq("id", context.userId)
        .maybeSingle();
      const { data: roles } = await context.supabase
        .from("user_roles").select("role").eq("user_id", context.userId);
      const isAdmin = prof?.admin_override === true || (roles ?? []).some((r) => r.role === "admin");
      if (!isAdmin) {
        const plan: PlanId = (prof?.plan ?? "basic") as PlanId;
        const limit = PLAN_LIMITS[plan].resume;
        if (limit >= 0 && (prof?.resume_usage ?? 0) >= limit) {
          throw new Error(`Monthly resume analysis limit reached (${limit}). Upgrade your plan to continue.`);
        }
      }
    }

    const gateway = createLovableAiGatewayProvider(apiKey);

    const role = (data.role_title ?? "").trim();
    const jd = (data.jd_text ?? "").trim();
    const target = jd.length >= 30
      ? `JOB DESCRIPTION:\n${jd}`
      : role
        ? `TARGET ROLE: ${role}\n(No job description provided — infer typical 2026 requirements for this role and evaluate the resume against them.)`
        : `TARGET ROLE: General early-career role inferred from the resume.\n(No job description or title provided — detect the most relevant role from the resume itself and evaluate against typical 2026 requirements.)`;

    const SHAPE = `{
  "detected_role": string,
  "scores": { "resume_score": 0-100, "ats_match": 0-100, "internship_readiness": 0-100, "hiring_probability": 0-100 },
  "summary": "2-3 sentence string",
  "strengths": string[3-6],
  "weaknesses": string[3-6],
  "recommendations": string[3-6],
  "missing_skills": string[<=12],
  "missing_keywords": string[<=15],
  "missing_projects": string[<=5],
  "roadmap": {
    "current_readiness": 0-100,
    "expected_readiness": 0-100,
    "weeks": [ { "week": 1-4, "focus": string, "tasks": string[2-5], "xp": 30-80 } x4 ]
  },
  "resources": [ { "title": string, "provider": string, "type": "course|video|blog|github|practice|book", "skills": string[], "difficulty": "Beginner|Intermediate|Advanced", "duration": string, "has_certification": boolean, "url": string } ] (8-14 items),
  "ats_resume": {
    "name": string, "headline": string, "summary": string, "skills": string[],
    "experience": [ { "role": string, "company": string, "period": string, "bullets": [ { "original": string, "improved": string, "reason": string } ] } ],
    "projects": [ { "name": string, "stack": string[], "bullets": string[] } ],
    "education": [ { "degree": string, "school": string, "period": string } ],
    "certifications": string[], "achievements": string[]
  }
}`;

    let analysis: z.infer<typeof AnalysisSchema>;
    try {
      const { text } = await generateText({
        model: gateway("google/gemini-3-flash-preview"),
        system: SYSTEM_PROMPT,
        prompt: `RESUME:\n${data.resume_text}\n\n---\n\n${target}\n\nReturn ONLY a single JSON object (no prose, no markdown, no code fences) that EXACTLY matches this shape and field names:\n\n${SHAPE}\n\nProduce the full analysis now.`,
      });
      const cleaned = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
      const start = cleaned.indexOf("{");
      const end = cleaned.lastIndexOf("}");
      if (start === -1 || end === -1) throw new Error("No JSON in response");
      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      const validated = AnalysisSchema.safeParse(parsed);
      if (!validated.success) {
        console.error("[analyzeResume] schema mismatch", validated.error.issues.slice(0, 5));
        throw new Error("The AI returned an unexpected shape. Please try again.");
      }
      analysis = validated.data;
    } catch (e) {
      console.error("[analyzeResume] gateway error", e);
      throw new Error(e instanceof Error && e.message.includes("unexpected shape")
        ? e.message
        : "AI is temporarily unavailable. Please try again shortly.");
    }


    const { data: row, error } = await context.supabase
      .from("analyses")
      .insert({
        user_id: context.userId,
        resume_file_path: data.resume_file_path ?? null,
        resume_filename: data.resume_filename ?? null,
        jd_text: jd || (role ? `Target role: ${role}` : ""),

        detected_role: analysis.detected_role,
        scores: analysis.scores,
        summary: analysis.summary,
        strengths: analysis.strengths,
        weaknesses: analysis.weaknesses,
        recommendations: analysis.recommendations,
        missing_skills: analysis.missing_skills,
        missing_keywords: analysis.missing_keywords,
        missing_projects: analysis.missing_projects,
        roadmap: analysis.roadmap,
        resources: analysis.resources,
        ats_resume: analysis.ats_resume,
      })
      .select("id")
      .single();

    if (error) {
      console.error("[analyzeResume] save error", error);
      throw new Error("We couldn't save your analysis. Please try again.");
    }
    // Increment usage counter (always; UI hides it for admins)
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.rpc("consume_quota", { _user_id: context.userId, _feature: "resume", _limit: -1 });

    return { id: row.id as string };
  });

// ============ Sample JD generator ============
const SampleInput = z.object({ role: z.string().min(2).max(80) });
export const generateSampleJd = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => SampleInput.parse(data))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("AI service is not configured.");
    const gateway = createLovableAiGatewayProvider(apiKey);
    const { text } = await generateText({
      model: gateway("google/gemini-3-flash-preview"),
      prompt: `Write a realistic 2026 job description (about 250 words) for a ${data.role}. Include: Company snippet, Role overview, Responsibilities (5-7 bullets), Requirements (5-7 bullets), Nice-to-haves. Plain text, no markdown headings beyond ALL CAPS labels. Return only the JD text, no preamble.`,
    });
    return { jd: text.trim() };
  });
