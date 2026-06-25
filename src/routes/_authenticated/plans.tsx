import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Infinity as InfinityIcon, Rocket, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { getMyAccount } from "@/lib/account.functions";
import { PLAN_LABELS, PLAN_LIMITS, type PlanId } from "@/lib/plans";

export const Route = createFileRoute("/_authenticated/plans")({
  head: () => ({
    meta: [
      { title: "Plans — InternIQ" },
      { name: "description", content: "Choose your InternIQ plan. Pro coming soon." },
    ],
  }),
  component: PlansPage,
});

const tiers: { id: PlanId; price: string; period?: string; blurb: string; features: string[] }[] = [
  {
    id: "basic",
    price: "Free",
    blurb: "Get started with core AI features for occasional use.",
    features: [
      `${PLAN_LIMITS.basic.resume} resume analyses / month`,
      `${PLAN_LIMITS.basic.interview} interview sessions / month`,
      "ATS-ready resume rewrite",
      "Curated learning library",
    ],
  },
  {
    id: "plus",
    price: "₹49",
    period: "/month",
    blurb: "For students applying actively this season.",
    features: [
      `${PLAN_LIMITS.plus.resume} resume analyses / month`,
      "Unlimited Easy & Medium interviews",
      "Priority AI",
      "Everything in Basic",
    ],
  },
  {
    id: "pro",
    price: "₹149",
    period: "/month",
    blurb: "Unlimited fair-use for power users.",
    features: [
      "Unlimited resume analyses",
      "Unlimited interview sessions (all difficulty)",
      "Advanced analytics",
      "Early access to new features",
    ],
  },
];

function PlansPage() {
  const me = useServerFn(getMyAccount);
  const meQuery = useQuery({ queryKey: ["me"], queryFn: me });
  const account = meQuery.data;

  if (account?.isAdmin) return <AdminPlanCard email={account.email} />;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="text-center">
        <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">
          <Sparkles className="mr-1 h-3 w-3" /> Pricing
        </Badge>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Plans &amp; pricing
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Pick the tier that matches how often you're applying.
        </p>
        {account && !account.limitsEnabled ? (
          <p className="mt-3 text-xs text-success">
            Early-access: limits are currently disabled — everyone is on unlimited.
          </p>
        ) : null}
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {tiers.map((t) => {
          const current = account?.plan === t.id;
          return (
            <Card key={t.id} className={`p-7 ${current ? "border-primary/40 shadow-[var(--shadow-glow)]" : ""}`}>
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-xl font-semibold">{PLAN_LABELS[t.id]}</h3>
                {current && (
                  <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">Current</Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{t.blurb}</p>
              <p className="mt-5 font-display text-3xl font-bold">
                {t.price}
                {t.period && (
                  <span className="text-lg font-medium text-muted-foreground">{t.period}</span>
                )}
              </p>
              <ul className="mt-6 space-y-2 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span className="text-foreground">{f}</span>
                  </li>
                ))}
              </ul>
              <Button
                className="mt-7 w-full"
                variant={current ? "outline" : "default"}
                disabled={current}
                onClick={() => toast.success("Payments coming soon — we'll let you know.")}
              >
                {current ? "Your current plan" : `Choose ${PLAN_LABELS[t.id]}`}
              </Button>
            </Card>
          );
        })}
      </div>

      {account && account.limitsEnabled ? (
        <Card className="mx-auto mt-8 max-w-2xl p-5 text-sm">
          <div className="font-medium">Your usage this month</div>
          <div className="mt-2 grid grid-cols-2 gap-4 text-muted-foreground">
            <UsageRow label="Resume analyses" used={account.resumeUsage} limit={account.limits.resume} />
            <UsageRow label="Interview sessions" used={account.interviewUsage} limit={account.limits.interview} />
          </div>
        </Card>
      ) : null}
    </div>
  );
}

function UsageRow({ label, used, limit }: { label: string; used: number; limit: number }) {
  const unlimited = limit < 0;
  const pct = unlimited ? 0 : Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span>{label}</span>
        <span className="tabular-nums">{unlimited ? `${used} / ∞` : `${used} / ${limit}`}</span>
      </div>
      {!unlimited && (
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

function AdminPlanCard({ email }: { email: string | null }) {
  return (
    <div className="mx-auto max-w-2xl">
      <Card className="border-primary/40 bg-gradient-to-br from-primary/10 via-card to-card p-10 text-center shadow-[var(--shadow-glow)]">
        <Badge className="bg-primary text-primary-foreground">
          <Rocket className="mr-1 h-3 w-3" /> ADMIN
        </Badge>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight">Unlimited Access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Signed in as <span className="font-medium text-foreground">{email}</span>
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            "Resume Analyses",
            "Interview Sessions",
            "Resume Re-analysis",
            "Resource Generation",
            "Roadmap Generation",
            "All AI Requests",
          ].map((label) => (
            <div key={label} className="flex items-center justify-between rounded-xl border border-border bg-background/50 px-4 py-3 text-left">
              <span className="text-sm font-medium">{label}</span>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                <InfinityIcon className="h-4 w-4" /> Unlimited
              </span>
            </div>
          ))}
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          No usage limits · No upgrade prompts · No payment required
        </p>
      </Card>
    </div>
  );
}
