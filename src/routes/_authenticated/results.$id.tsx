import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { Suspense, useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Target,
  Trophy,
  Download,
  Copy,
  Printer,
  ExternalLink,
  BookOpen,
  Youtube,
  Github,
  Code2,
  Award,
  FileText,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { getAnalysis } from "@/lib/data.functions";
import { cn } from "@/lib/utils";
const loadExport = () => import("@/lib/resume-export-browser");

export const Route = createFileRoute("/_authenticated/results/$id")({
  head: () => ({ meta: [{ title: "Analysis results — InternIQ" }] }),
  component: ResultsPage,
});

function ResultsPage() {
  const { id } = Route.useParams();
  return (
    <Suspense fallback={<ResultsSkeleton />}>
      <ResultsInner id={id} />
    </Suspense>
  );
}

function ResultsSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-40" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0,1,2,3].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

type Analysis = Awaited<ReturnType<ReturnType<typeof useServerFn<typeof getAnalysis>>>>;

function ResultsInner({ id }: { id: string }) {
  const fn = useServerFn(getAnalysis);
  const { data } = useSuspenseQuery(queryOptions({
    queryKey: ["analysis", id],
    queryFn: () => fn({ data: { id } }),
  }));

  const scores = (data.scores ?? {}) as { resume_score?: number; ats_match?: number; internship_readiness?: number; hiring_probability?: number };

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/dashboard"><ArrowLeft className="mr-1.5 h-4 w-4" /> Back to dashboard</Link>
        </Button>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-primary">{data.detected_role ?? "Analysis"}</p>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Your AI report</h1>
            <p className="mt-1 text-sm text-muted-foreground">Generated {new Date(data.created_at).toLocaleString()}</p>
          </div>
          <Button asChild size="sm" className="self-start sm:self-auto">
            <Link to="/interview/$id" params={{ id }}>
              <MessageSquare className="mr-1.5 h-4 w-4" /> Practice AI interview
            </Link>
          </Button>
        </div>
      </div>

      <MetricCards
        resume={scores.resume_score ?? 0}
        ats={scores.ats_match ?? 0}
        readiness={scores.internship_readiness ?? 0}
        hiring={scores.hiring_probability ?? 0}
      />

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="improvements">Improvements</TabsTrigger>
          <TabsTrigger value="resources">Resources</TabsTrigger>
          <TabsTrigger value="builder">Resume Builder</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          <OverviewTab data={data} />
        </TabsContent>
        <TabsContent value="improvements" className="mt-6">
          <ImprovementsTab data={data} />
        </TabsContent>
        <TabsContent value="resources" className="mt-6">
          <ResourcesTab data={data} />
        </TabsContent>
        <TabsContent value="builder" className="mt-6">
          <BuilderTab data={data} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function MetricCards({ resume, ats, readiness, hiring }: { resume: number; ats: number; readiness: number; hiring: number }) {
  const items = [
    { label: "Resume Score", value: resume, color: "from-primary to-secondary" },
    { label: "ATS Match", value: ats, color: "from-secondary to-primary" },
    { label: "Internship Readiness", value: readiness, color: "from-success to-secondary" },
    { label: "Hiring Probability", value: hiring, color: "from-warning to-primary" },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((it, i) => <MetricCard key={it.label} {...it} delay={i * 0.08} />)}
    </div>
  );
}

function MetricCard({ label, value, color, delay }: { label: string; value: number; color: string; delay: number }) {
  const animated = useCountUp(value);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]"
    >
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-3 font-display text-4xl font-bold tracking-tight text-foreground">
        {animated}<span className="text-base font-medium text-muted-foreground">/100</span>
      </p>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.8, ease: "easeOut", delay: delay + 0.1 }}
          className={cn("h-full rounded-full bg-gradient-to-r", color)}
        />
      </div>
    </motion.div>
  );
}

function useCountUp(target: number, duration = 900) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return n;
}

function OverviewTab({ data }: { data: Analysis }) {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] lg:col-span-3">
        <h3 className="font-display text-base font-semibold">Evaluation summary</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{data.summary}</p>
      </div>

      <Panel icon={CheckCircle2} tone="success" title="Strengths">
        <BulletList items={(data.strengths as string[]) ?? []} />
      </Panel>
      <Panel icon={AlertTriangle} tone="warning" title="Weaknesses">
        <BulletList items={(data.weaknesses as string[]) ?? []} />
      </Panel>
      <Panel icon={Lightbulb} tone="primary" title="Recommendations">
        <BulletList items={(data.recommendations as string[]) ?? []} />
      </Panel>
    </div>
  );
}

function Panel({ icon: Icon, tone, title, children }: { icon: React.ComponentType<{ className?: string }>; tone: "success" | "warning" | "primary"; title: string; children: React.ReactNode }) {
  const toneMap = {
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    primary: "bg-primary-soft text-primary",
  } as const;
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-3">
        <div className={cn("grid h-9 w-9 place-items-center rounded-lg", toneMap[tone])}>
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="font-display text-base font-semibold">{title}</h3>
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5 text-sm text-foreground">
      {items.map((s, i) => (
        <li key={i} className="flex gap-2.5">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
          <span className="leading-relaxed">{s}</span>
        </li>
      ))}
    </ul>
  );
}

function ImprovementsTab({ data }: { data: Analysis }) {
  const roadmap = (data.roadmap ?? {}) as {
    current_readiness?: number;
    expected_readiness?: number;
    weeks?: Array<{ week: number; focus: string; tasks: string[]; xp: number }>;
  };
  const missingSkills = (data.missing_skills as string[]) ?? [];
  const missingKeywords = (data.missing_keywords as string[]) ?? [];
  const missingProjects = (data.missing_projects as string[]) ?? [];
  const totalXp = (roadmap.weeks ?? []).reduce((s, w) => s + (w.xp ?? 0), 0);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">Readiness trajectory</h3>
            <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">{totalXp} XP available</Badge>
          </div>
          <div className="mt-5 space-y-4">
            <ReadinessBar label="Current" value={roadmap.current_readiness ?? 0} tone="warning" />
            <ReadinessBar label="In 4 weeks" value={roadmap.expected_readiness ?? 0} tone="success" />
          </div>
          <div className="mt-6 grid grid-cols-4 gap-1.5">
            {(["Intern","Associate","Professional","Expert"] as const).map((lvl) => (
              <div key={lvl} className="rounded-lg border border-border bg-muted/40 px-2 py-2 text-center text-[11px] font-semibold text-muted-foreground">
                {lvl}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
          <h3 className="font-display text-base font-semibold">What's missing</h3>
          <div className="mt-4 space-y-3">
            <ChipGroup title="Skills" items={missingSkills} tone="primary" />
            <ChipGroup title="Keywords" items={missingKeywords} tone="warning" />
            <ChipGroup title="Project ideas" items={missingProjects} tone="success" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
        <h3 className="font-display text-base font-semibold">4-week learning plan</h3>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(roadmap.weeks ?? []).map((w) => (
            <div key={w.week} className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">Week {w.week}</p>
                <Badge variant="secondary" className="bg-success/10 text-success hover:bg-success/10">+{w.xp} XP</Badge>
              </div>
              <p className="mt-2 font-semibold text-foreground">{w.focus}</p>
              <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                {w.tasks.map((t, i) => (
                  <li key={i} className="flex gap-1.5">
                    <Target className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ReadinessBar({ label, value, tone }: { label: string; value: number; tone: "warning" | "success" }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-medium">
        <span className="text-muted-foreground">{label}</span>
        <span className={tone === "success" ? "text-success" : "text-warning"}>{value}/100</span>
      </div>
      <Progress value={value} className="mt-1.5 h-2" />
    </div>
  );
}

function ChipGroup({ title, items, tone }: { title: string; items: string[]; tone: "primary" | "warning" | "success" }) {
  const map = {
    primary: "bg-primary-soft text-primary",
    warning: "bg-warning/10 text-warning",
    success: "bg-success/10 text-success",
  } as const;
  if (items.length === 0) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {items.map((it) => (
          <span key={it} className={cn("rounded-full px-2.5 py-1 text-xs font-medium", map[tone])}>{it}</span>
        ))}
      </div>
    </div>
  );
}

type Resource = { title: string; provider: string; type: string; skills: string[]; difficulty: string; duration: string; has_certification: boolean; url: string };

function ResourcesTab({ data }: { data: Analysis }) {
  const all = (data.resources as Resource[]) ?? [];
  const [filter, setFilter] = useState<string>("all");
  const filtered = useMemo(
    () => filter === "all" ? all : all.filter((r) => r.type === filter),
    [filter, all],
  );

  const tabs: Array<{ id: string; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "all", label: "All", icon: BookOpen },
    { id: "course", label: "Courses", icon: Award },
    { id: "video", label: "Videos", icon: Youtube },
    { id: "blog", label: "Blogs", icon: FileText },
    { id: "github", label: "GitHub", icon: Github },
    { id: "practice", label: "Practice", icon: Code2 },
  ];

  return (
    <div className="space-y-5">
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id)}
            className={cn(
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
              filter === t.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No resources in this category.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((r, i) => (
            <a
              key={i}
              href={/^https?:\/\//i.test(r.url ?? "") ? r.url : "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition hover:border-primary/30 hover:shadow-[var(--shadow-elegant)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">{r.provider}</p>
                  <h4 className="mt-1 font-display text-base font-semibold leading-snug text-foreground group-hover:text-primary">{r.title}</h4>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:text-primary" />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary" className="bg-muted">{r.difficulty}</Badge>
                <Badge variant="secondary" className="bg-muted">{r.duration}</Badge>
                {r.has_certification && <Badge className="bg-success/10 text-success hover:bg-success/10">Certificate</Badge>}
              </div>
              {r.skills?.length > 0 && (
                <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                  Skills: {r.skills.slice(0, 5).join(" · ")}
                </p>
              )}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function BuilderTab({ data }: { data: Analysis }) {
  const r = (data.ats_resume ?? {}) as {
    name?: string; headline?: string; summary?: string; skills?: string[];
    experience?: Array<{ role: string; company: string; period: string; bullets: Array<{ original: string; improved: string; reason: string }> }>;
    projects?: Array<{ name: string; stack: string[]; bullets: string[] }>;
    education?: Array<{ degree: string; school: string; period: string }>;
    certifications?: string[]; achievements?: string[];
  };

  const [template, setTemplate] = useState<"classic" | "modern" | "minimal">("modern");

  return (
    <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
      <aside className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
          <h3 className="font-display text-sm font-semibold">Template</h3>
          <div className="mt-3 space-y-2">
            {(["classic", "modern", "minimal"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTemplate(t)}
                className={cn(
                  "block w-full rounded-lg border px-3 py-2 text-left text-sm font-medium capitalize transition",
                  template === t
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
          <h3 className="font-display text-sm font-semibold">Export</h3>
          <div className="mt-3 space-y-2">
            <Button
              size="sm"
              className="w-full justify-start"
              onClick={async () => { (await loadExport()).exportResumePdf(r, template); }}
            >
              <Download className="mr-2 h-4 w-4" /> Download PDF
            </Button>
            <Button size="sm" variant="outline" className="w-full justify-start" onClick={async () => { await (await loadExport()).exportResumeDocx(r); }}>
              <Download className="mr-2 h-4 w-4" /> Download DOCX
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="w-full justify-start"
              onClick={async () => { (await loadExport()).copyResumeText(r); toast.success("Resume copied to clipboard."); }}
            >
              <Copy className="mr-2 h-4 w-4" /> Copy text
            </Button>
            <Button size="sm" variant="outline" className="w-full justify-start" onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" /> Print
            </Button>
          </div>
        </div>
      </aside>

      <div id="resume-preview" className="rounded-2xl border border-border bg-card p-7 shadow-[var(--shadow-soft)] print:border-0 print:shadow-none">
        <ResumePreview r={r} template={template} />

        {(r.experience ?? []).some(e => e.bullets?.length > 0) && (
          <div className="mt-10 border-t border-border pt-6">
            <h4 className="flex items-center gap-2 font-display text-sm font-semibold">
              <Trophy className="h-4 w-4 text-primary" /> Bullet improvements
            </h4>
            <div className="mt-4 space-y-4">
              {(r.experience ?? []).flatMap(e => e.bullets ?? []).slice(0, 8).map((b, i) => (
                <div key={i} className="rounded-xl border border-border bg-muted/30 p-4 text-sm">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Original</p>
                  <p className="mt-1 text-foreground">{b.original}</p>
                  <p className="mt-3 text-xs uppercase tracking-wider text-success">Improved</p>
                  <p className="mt-1 font-medium text-foreground">{b.improved}</p>
                  <p className="mt-2 text-xs text-muted-foreground"><span className="font-semibold">Why:</span> {b.reason}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ResumePreview({ r, template }: { r: any; template: "classic" | "modern" | "minimal" }) {
  const title = template === "modern" ? "text-primary" : "text-foreground";
  const headerAlign = template === "minimal" ? "text-left" : "text-center";
  return (
    <article className="mx-auto max-w-2xl text-sm text-foreground">
      <header className={cn("border-b pb-4", template === "modern" ? "border-primary/40" : "border-border", headerAlign)}>
        <h2 className={cn("font-display text-2xl font-bold tracking-tight", title)}>{r.name || "Your Name"}</h2>
        {r.headline && <p className="mt-1 text-sm text-muted-foreground">{r.headline}</p>}
      </header>

      {r.summary && (
        <Section title="Summary"><p className="leading-relaxed">{r.summary}</p></Section>
      )}

      {r.skills?.length > 0 && (
        <Section title="Skills">
          <p className="leading-relaxed">{r.skills.join(" · ")}</p>
        </Section>
      )}

      {r.experience?.length > 0 && (
        <Section title="Experience">
          {r.experience.map((e: any, i: number) => (
            <div key={i} className="mb-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="font-semibold">{e.role} · {e.company}</p>
                <p className="text-xs text-muted-foreground">{e.period}</p>
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {(e.bullets ?? []).map((b: any, j: number) => <li key={j}>{b.improved}</li>)}
              </ul>
            </div>
          ))}
        </Section>
      )}

      {r.projects?.length > 0 && (
        <Section title="Projects">
          {r.projects.map((p: any, i: number) => (
            <div key={i} className="mb-3">
              <p className="font-semibold">{p.name} <span className="text-xs font-normal text-muted-foreground">— {(p.stack ?? []).join(", ")}</span></p>
              <ul className="mt-1 list-disc space-y-1 pl-5 leading-relaxed">
                {(p.bullets ?? []).map((b: string, j: number) => <li key={j}>{b}</li>)}
              </ul>
            </div>
          ))}
        </Section>
      )}

      {r.education?.length > 0 && (
        <Section title="Education">
          {r.education.map((e: any, i: number) => (
            <div key={i} className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p><span className="font-semibold">{e.degree}</span> · {e.school}</p>
              <p className="text-xs text-muted-foreground">{e.period}</p>
            </div>
          ))}
        </Section>
      )}

      {r.certifications?.length > 0 && (
        <Section title="Certifications"><p>{r.certifications.join(" · ")}</p></Section>
      )}
      {r.achievements?.length > 0 && (
        <Section title="Achievements">
          <ul className="list-disc space-y-1 pl-5 leading-relaxed">
            {r.achievements.map((a: string, i: number) => <li key={i}>{a}</li>)}
          </ul>
        </Section>
      )}
    </article>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="font-display text-xs font-bold uppercase tracking-[0.18em] text-primary">{title}</h3>
      <div className="mt-2">{children}</div>
    </section>
  );
}
