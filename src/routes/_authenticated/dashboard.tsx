import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { Suspense } from "react";
import { motion } from "framer-motion";
import {
  Sparkles,
  Trophy,
  FileText,
  Target,
  TrendingUp,
  ArrowRight,
  Inbox,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboardStats, listAnalyses } from "@/lib/data.functions";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — InternIQ" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardInner />
    </Suspense>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-72" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardInner() {
  const statsFn = useServerFn(getDashboardStats);
  const listFn = useServerFn(listAnalyses);
  const { data: stats } = useSuspenseQuery(queryOptions({ queryKey: ["dashboard-stats"], queryFn: () => statsFn() }));
  const { data: analyses } = useSuspenseQuery(queryOptions({ queryKey: ["analyses-list"], queryFn: () => listFn() }));

  const greeting = stats.full_name ? `Welcome back, ${stats.full_name.split(" ")[0]}` : "Welcome back";

  const cards = [
    { label: "Total Analyses", value: stats.total_analyses, icon: FileText, tone: "text-primary", bg: "bg-primary-soft" },
    { label: "Average ATS Score", value: `${stats.avg_ats}`, suffix: "/100", icon: Target, tone: "text-secondary", bg: "bg-accent" },
    { label: "Level", value: stats.level, icon: Trophy, tone: "text-warning", bg: "bg-warning/10" },
    { label: "XP Earned", value: stats.xp, icon: TrendingUp, tone: "text-success", bg: "bg-success/10" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{greeting}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {stats.target_role ? `Targeting: ${stats.target_role}` : "Set a target role in your profile for sharper analyses."}
          </p>
        </div>
        <Button asChild size="lg" className="shadow-[var(--shadow-elegant)]">
          <Link to="/analyze">
            <Sparkles className="mr-2 h-4 w-4" /> New analysis
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.05 }}
            className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{c.label}</p>
              <div className={`grid h-9 w-9 place-items-center rounded-lg ${c.bg}`}>
                <c.icon className={`h-4 w-4 ${c.tone}`} />
              </div>
            </div>
            <p className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground">
              {c.value}
              {"suffix" in c && c.suffix ? <span className="text-base font-medium text-muted-foreground">{c.suffix}</span> : null}
            </p>
          </motion.div>
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Recent activity</h2>
          {analyses.length > 0 && (
            <Button asChild variant="ghost" size="sm">
              <Link to="/history">View history <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link>
            </Button>
          )}
        </div>

        {analyses.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-border bg-muted/40 p-10 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary-soft text-primary">
              <Inbox className="h-5 w-5" />
            </div>
            <p className="mt-4 text-sm font-medium text-foreground">No analyses yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Run your first analysis to see your scores and roadmap.</p>
            <Button asChild className="mt-5">
              <Link to="/analyze"><Sparkles className="mr-2 h-4 w-4" /> Analyze a resume</Link>
            </Button>
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-border">
            {analyses.map((a) => {
              const scores = (a.scores ?? {}) as { ats_match?: number; resume_score?: number };
              return (
                <li key={a.id}>
                  <Link
                    to="/results/$id"
                    params={{ id: a.id }}
                    className="grid grid-cols-[1fr_auto] items-center gap-4 py-4 transition hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {a.detected_role ?? "Untitled analysis"}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {a.resume_filename ?? "Resume"} · {new Date(a.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
                        ATS {scores.ats_match ?? 0}
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
