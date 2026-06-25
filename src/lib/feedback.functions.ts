import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const FILTER_CATEGORY = z
  .enum([
    "all",
    "General Feedback",
    "Feature Request",
    "Bug Report",
    "UI/UX Suggestion",
    "Interview Simulator",
    "Resume Analysis",
    "Resources & Roadmap",
    "Other",
  ])
  .default("all");

const ListInput = z.object({
  category: FILTER_CATEGORY.optional(),
  rating: z.number().int().min(1).max(5).optional(),
  sinceDays: z.number().int().min(1).max(365).optional(),
  limit: z.number().int().min(1).max(200).default(100),
});

export type AdminFeedbackRow = {
  id: string;
  user_id: string | null;
  category: string;
  rating: number;
  message: string;
  email: string | null;
  page_url: string | null;
  created_at: string;
  user_email: string | null;
};

export const listFeedbackAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ListInput.parse(d ?? {}))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleErr } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleErr || !isAdmin) {
      throw new Error("Forbidden");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let q = supabaseAdmin
      .from("feedback")
      .select("id, user_id, category, rating, message, email, page_url, created_at")
      .order("created_at", { ascending: false })
      .limit(data.limit);

    if (data.category && data.category !== "all") q = q.eq("category", data.category);
    if (data.rating) q = q.eq("rating", data.rating);
    if (data.sinceDays) {
      const since = new Date(Date.now() - data.sinceDays * 86_400_000).toISOString();
      q = q.gte("created_at", since);
    }

    const { data: rows, error } = await q;
    if (error) {
      console.error("[listFeedbackAdmin]", error);
      throw new Error("Couldn't load feedback.");
    }

    // Enrich with user emails when available
    const userIds = Array.from(new Set((rows ?? []).map((r) => r.user_id).filter(Boolean) as string[]));
    const emailById = new Map<string, string>();
    for (const uid of userIds) {
      try {
        const { data: u } = await supabaseAdmin.auth.admin.getUserById(uid);
        if (u?.user?.email) emailById.set(uid, u.user.email);
      } catch {
        // ignore
      }
    }

    const enriched: AdminFeedbackRow[] = (rows ?? []).map((r) => ({
      ...r,
      user_email: r.user_id ? emailById.get(r.user_id) ?? null : null,
    }));

    return { rows: enriched };
  });

export const checkIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error) return { isAdmin: false };
    return { isAdmin: !!data };
  });
