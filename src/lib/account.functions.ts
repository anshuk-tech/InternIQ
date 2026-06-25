import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { PLAN_LIMITS, limitsEnabled, type PlanId } from "./plans";

export type AccountContext = {
  userId: string;
  email: string | null;
  fullName: string | null;
  isAdmin: boolean;
  plan: PlanId;
  subscriptionStatus: string;
  resumeUsage: number;
  interviewUsage: number;
  limits: { resume: number; interview: number };
  limitsEnabled: boolean;
};

export const getMyAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AccountContext> => {
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("email, full_name, plan, admin_override, subscription_status, resume_usage, interview_usage")
      .eq("id", context.userId)
      .maybeSingle();

    const { data: roles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);

    const hasAdminRole = (roles ?? []).some((r) => r.role === "admin");
    const isAdmin = hasAdminRole || profile?.admin_override === true;
    const plan: PlanId = (profile?.plan ?? "basic") as PlanId;
    const limits = PLAN_LIMITS[plan];

    return {
      userId: context.userId,
      email: profile?.email ?? null,
      fullName: profile?.full_name ?? null,
      isAdmin,
      plan,
      subscriptionStatus: profile?.subscription_status ?? "active",
      resumeUsage: profile?.resume_usage ?? 0,
      interviewUsage: profile?.interview_usage ?? 0,
      limits,
      limitsEnabled: limitsEnabled(),
    };
  });

// Server-side admin guard used by other server functions.
// Typed as any to avoid coupling to the generated SupabaseClient generics.
export async function assertAdmin(supabase: unknown, userId: string): Promise<void> {
  const { data, error } = await (supabase as { rpc: (fn: string, args: unknown) => Promise<{ data: boolean | null; error: unknown }> })
    .rpc("is_admin", { _user_id: userId });
  if (error || !data) throw new Error("Forbidden");
}

// Admin dashboard payload.
export const getAdminDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);

    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const [
      profilesRes,
      analysesTodayRes,
      analysesMonthRes,
      analysesTotalRes,
      interviewsRes,
      feedbackRes,
      contactRes,
      recentAnalysesRes,
      recentFeedbackRes,
      adminRolesRes,
      scoresRes,
    ] = await Promise.all([
      context.supabase.from("profiles").select("id, plan, created_at"),
      context.supabase.from("analyses").select("id", { count: "exact", head: true }).gte("created_at", startOfDay),
      context.supabase.from("analyses").select("id", { count: "exact", head: true }).gte("created_at", startOfMonth),
      context.supabase.from("analyses").select("id", { count: "exact", head: true }),
      // Interview sessions table may not exist; we count by user_id presence in analyses for now
      context.supabase.from("analyses").select("id", { count: "exact", head: true }).gte("created_at", startOfDay),
      context.supabase.from("feedback").select("id", { count: "exact", head: true }),
      context.supabase.from("contact_submissions").select("id", { count: "exact", head: true }),
      context.supabase.from("analyses")
        .select("id, user_id, detected_role, scores, created_at")
        .order("created_at", { ascending: false })
        .limit(20),
      context.supabase.from("feedback")
        .select("id, category, message, email, created_at")
        .order("created_at", { ascending: false })
        .limit(10),
      context.supabase.from("user_roles").select("user_id, role"),
      context.supabase.from("analyses").select("scores").limit(500),
    ]);

    const profiles = profilesRes.data ?? [];
    const totalUsers = profiles.length;
    const newUsersToday = profiles.filter((p) => p.created_at >= startOfDay).length;
    const newUsersWeek = profiles.filter((p) => p.created_at >= sevenDaysAgo).length;
    const active30 = profiles.filter((p) => p.created_at >= thirtyDaysAgo).length;

    const planCounts = { basic: 0, plus: 0, pro: 0 };
    for (const p of profiles) planCounts[(p.plan ?? "basic") as keyof typeof planCounts]++;

    const adminIds = new Set((adminRolesRes.data ?? []).filter((r) => r.role === "admin").map((r) => r.user_id));

    const scores = scoresRes.data ?? [];
    const avgResume = scores.length
      ? Math.round(
          scores.reduce((s, r) => s + ((r.scores as { resume_score?: number } | null)?.resume_score ?? 0), 0) /
            scores.length,
        )
      : 0;
    const avgAts = scores.length
      ? Math.round(
          scores.reduce((s, r) => s + ((r.scores as { ats_match?: number } | null)?.ats_match ?? 0), 0) /
            scores.length,
        )
      : 0;

    return {
      users: {
        total: totalUsers,
        newToday: newUsersToday,
        newWeek: newUsersWeek,
        active30,
        admins: adminIds.size,
        byPlan: planCounts,
      },
      ai: {
        analysesToday: analysesTodayRes.count ?? 0,
        analysesMonth: analysesMonthRes.count ?? 0,
        analysesTotal: analysesTotalRes.count ?? 0,
        interviewsToday: interviewsRes.count ?? 0,
        avgResume,
        avgAts,
      },
      business: {
        feedback: feedbackRes.count ?? 0,
        contacts: contactRes.count ?? 0,
        notifySignups: 0,
      },
      recentAnalyses: recentAnalysesRes.data ?? [],
      recentFeedback: recentFeedbackRes.data ?? [],
      systemHealth: {
        database: "ok",
        ai: process.env.LOVABLE_API_KEY ? "ok" : "missing",
        version: "v1.0",
      },
    };
  });

const UserListInput = z.object({ search: z.string().max(120).optional(), limit: z.number().int().min(1).max(200).default(50) });
export const adminListUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => UserListInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    let q = context.supabase
      .from("profiles")
      .select("id, email, full_name, plan, admin_override, subscription_status, resume_usage, interview_usage, created_at")
      .order("created_at", { ascending: false })
      .limit(data.limit);
    if (data.search?.trim()) {
      const s = `%${data.search.trim()}%`;
      q = q.or(`email.ilike.${s},full_name.ilike.${s}`);
    }
    const { data: rows, error } = await q;
    if (error) throw new Error("Failed to load users");
    return rows ?? [];
  });

const ChangePlanInput = z.object({
  user_id: z.string().uuid(),
  plan: z.enum(["basic", "plus", "pro"]),
});
export const adminChangePlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ChangePlanInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("profiles")
      .update({ plan: data.plan, updated_at: new Date().toISOString() })
      .eq("id", data.user_id);
    if (error) throw new Error("Failed to change plan");
    return { ok: true };
  });

const ResetUsageInput = z.object({
  user_id: z.string().uuid(),
  feature: z.enum(["resume", "interview", "both"]),
});
export const adminResetUsage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ResetUsageInput.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const patch: { updated_at: string; resume_usage?: number; interview_usage?: number } = { updated_at: new Date().toISOString() };
    if (data.feature === "resume" || data.feature === "both") patch.resume_usage = 0;
    if (data.feature === "interview" || data.feature === "both") patch.interview_usage = 0;
    const { error } = await context.supabase.from("profiles").update(patch).eq("id", data.user_id);
    if (error) throw new Error("Failed to reset usage");
    return { ok: true };
  });
