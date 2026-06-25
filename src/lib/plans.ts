// Plan limits and feature-flag config (shared by server fns).
// Limit enforcement is opt-in via VITE_LIMITS_ENABLED / LIMITS_ENABLED env.
// Admin accounts ALWAYS bypass limits, regardless of the flag.

export type PlanId = "basic" | "plus" | "pro";

export type PlanLimits = {
  resume: number; // -1 = unlimited
  interview: number;
};

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  basic: { resume: 10, interview: 10 },
  plus: { resume: 50, interview: -1 },
  pro: { resume: -1, interview: -1 },
};

export const PLAN_LABELS: Record<PlanId, string> = {
  basic: "Basic",
  plus: "Plus",
  pro: "Pro",
};

export function limitsEnabled(): boolean {
  // Server-side flag. Default OFF — current launch is unlimited for everyone.
  const raw = (typeof process !== "undefined" ? process.env?.LIMITS_ENABLED : undefined) ?? "false";
  return String(raw).toLowerCase() === "true";
}
