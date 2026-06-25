import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateText } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const Input = z.object({
  text: z.string().min(1).max(30000),
});

/**
 * Ask the model whether the provided text looks like a resume.
 * Returns { isResume: boolean, reason?: string }.
 */
export const classifyResumeContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("AI service is not configured.");
    const gateway = createLovableAiGatewayProvider(apiKey);

    // Cap to keep prompt small
    const sample = data.text.slice(0, 6000);

    try {
      const { text } = await generateText({
        model: gateway("google/gemini-3-flash-preview"),
        prompt: `Decide if the following extracted text is a RESUME / CV (contains things like education, work/internship experience, skills, projects, or contact info).
Answer with ONLY one word: YES or NO.

TEXT:
"""
${sample}
"""`,
      });
      const verdict = text.trim().toUpperCase();
      const isResume = verdict.startsWith("YES");
      return { isResume };
    } catch (e) {
      console.error("[classifyResumeContent] gateway error", e);
      // Fail open: don't block analyses when classifier is down — heuristic indicators already gate it client-side.
      return { isResume: true };
    }
  });
