import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const Input = z.object({ id: z.string().uuid() });

export const getAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("analyses")
      .select("*")
      .eq("id", data.id)
      .single();
    if (error || !row) throw new Error("Analysis not found.");
    return row;
  });

export const listAnalyses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("analyses")
      .select("id, detected_role, scores, resume_filename, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error("Failed to load analyses.");
    return data ?? [];
  });

export const getDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: rows } = await context.supabase
      .from("analyses")
      .select("scores, created_at")
      .order("created_at", { ascending: false });

    const list = rows ?? [];
    const total = list.length;
    const avgAts =
      total === 0
        ? 0
        : Math.round(
            list.reduce((s, r) => s + (((r.scores as { ats_match?: number } | null)?.ats_match ?? 0)), 0) / total,
          );

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("xp, level, full_name, target_role")
      .eq("id", context.userId)
      .maybeSingle();

    return {
      total_analyses: total,
      avg_ats: avgAts,
      xp: profile?.xp ?? 0,
      level: profile?.level ?? "Intern",
      full_name: profile?.full_name ?? null,
      target_role: profile?.target_role ?? null,
    };
  });

const UpdateProfileInput = z.object({
  full_name: z.string().max(120).optional(),
  target_role: z.string().max(120).optional(),
  career_goals: z.string().max(2000).optional(),
});

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => UpdateProfileInput.parse(data))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq("id", context.userId);
    if (error) throw new Error("Couldn't update profile.");
    return { ok: true };
  });

export const getProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .maybeSingle();
    return data;
  });
