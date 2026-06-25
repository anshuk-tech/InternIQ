import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Suspense } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, FileText, History, Inbox, Sparkles, Target, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { listAnalyses } from "@/lib/data.functions";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [{ title: "Analysis history — InternIQ" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  return (
    <Suspense fallback={<HistorySkeleton />}>
      <HistoryInner />
    </Suspense>
  );
}

function HistorySkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

function HistoryInner() {
  const listFn = useServerFn(listAnalyses);
  const { data: analyses } = useSuspenseQuery(queryOptions({ queryKey: ["analyses-history"], queryFn: () => listFn() }));

  const completed = analyses.length;
  const averageAts = completed
    ? Math.round(analyses.reduce((sum, item) => sum + (((item.scores as { ats_match?: number } | null)?.ats_match ?? 0)), 0) / completed)
    : 0;
  const latest = analyses[0]?.created_at ? new Date(analyses[0].created_at).toLocaleDateString() : "—";

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-primary">History</p>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Analysis history</h1>
          <p className="mt-1 text-sm text-muted-foreground">Review every resume report and continue interview practice.</p>
        </div>
        <Button asChild size="lg" className="shadow-[var(--shadow-elegant)]">
          <Link to="/analyze">
            <Sparkles className="mr-2 h-4 w-4" /> New analysis
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Reports" value={completed.toString()} icon={FileText} tone="primary" delay={0} />
        <StatCard label="Average ATS" value={`${averageAts}/100`} icon={Target} tone="success" delay={0.05} />
        <StatCard label="Latest" value={latest} icon={CalendarDays} tone="warning" delay={0.1} />
      </div>

      <section className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary-soft text-primary">
            <History className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold">Past analyses</h2>
            <p className="text-sm text-muted-foreground">Newest reports appear first.</p>
          </div>
        </div>

        {analyses.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-border bg-muted/40 p-10 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary-soft text-primary">
              <Inbox className="h-5 w-5" />
            </div>
            <p className="mt-4 text-sm font-medium text-foreground">No history yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Run an analysis to start building your timeline.</p>
            <Button asChild className="mt-5">
              <Link to="/analyze"><Sparkles className="mr-2 h-4 w-4" /> Analyze a resume</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-5 divide-y divide-border">
            {analyses.map((item, index) => {
              const scores = (item.scores ?? {}) as { ats_match?: number; resume_score?: number; internship_readiness?: number };
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.18) }}
                >
                  <Link
                    to="/results/$id"
                    params={{ id: item.id }}
                    className="grid gap-4 py-5 transition hover:bg-muted/50 sm:grid-cols-[1fr_auto] sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-base font-semibold text-foreground">
                        {item.detected_role ?? "Untitled analysis"}
                      </p>
                      <p className="mt-1 truncate text-sm text-muted-foreground">
                        {item.resume_filename ?? "Resume"} · {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">ATS {scores.ats_match ?? 0}</Badge>
                      <Badge variant="secondary" className="bg-success/10 text-success hover:bg-success/10">
                        <TrendingUp className="mr-1 h-3 w-3" /> Resume {scores.resume_score ?? 0}
                      </Badge>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, tone, delay }: { label: string; value: string; icon: React.ComponentType<{ className?: string }>; tone: "primary" | "success" | "warning"; delay: number }) {
  const toneMap = {
    primary: "bg-primary-soft text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
  } as const;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <div className={`grid h-9 w-9 place-items-center rounded-lg ${toneMap[tone]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-4 truncate font-display text-2xl font-bold tracking-tight text-foreground">{value}</p>
    </motion.div>
  );
}