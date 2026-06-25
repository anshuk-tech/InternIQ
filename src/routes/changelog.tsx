import { createFileRoute } from "@tanstack/react-router";
import { Sparkles, Wrench, Rocket, Clock } from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { SITE_URL, APP_VERSION } from "@/lib/constants";

export const Route = createFileRoute("/changelog")({
  head: () => ({
    meta: [
      { title: "Changelog — InternIQ" },
      {
        name: "description",
        content:
          "Track InternIQ updates — upcoming features, recently added improvements, bug fixes, and version history.",
      },
      { property: "og:title", content: "Changelog — InternIQ" },
      { property: "og:description", content: "Upcoming features, recently shipped improvements, and version history." },
      { property: "og:url", content: `${SITE_URL}/changelog` },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/changelog` }],
  }),
  component: ChangelogPage,
});

const upcoming = [
  "AI Cover Letter generator",
  "Multi-resume comparison",
  "Application tracker with deadlines",
  "Mock recruiter calls (voice interview)",
  "Team / college dashboards",
];

const recent = [
  { title: "Personalized interview simulator", desc: "Now uses your resume + selected role to generate fully role-specific questions." },
  { title: "Custom Role support", desc: "Create interview sessions for any role — ML Intern, IB Analyst, PM, and more." },
  { title: "Feedback system", desc: "Send feedback, bug reports, and feature requests from anywhere in the app." },
  { title: "Legal & Company pages", desc: "About, Privacy, Terms, Contact, and Changelog — all live." },
];

const fixes = [
  "Improved resume PDF extraction for multi-column layouts",
  "More accurate ATS keyword matching",
  "Faster dashboard load times on slow networks",
];

function ChangelogPage() {
  return (
    <PageShell>
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="text-center">
          <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">
            <Sparkles className="mr-1 h-3 w-3" /> {APP_VERSION}
          </Badge>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">
            Changelog
          </h1>
          <p className="mt-4 text-muted-foreground">
            Track what's new, what's shipping next, and what's been improved.
          </p>
        </div>

        <Section icon={Rocket} title="Upcoming features" badge="Coming Soon">
          <ul className="space-y-3">
            {upcoming.map((u) => (
              <li key={u} className="flex items-start gap-3 rounded-xl border border-dashed border-border bg-card/50 p-4">
                <Clock className="mt-0.5 h-4 w-4 text-primary" />
                <span className="text-sm text-foreground">{u}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section icon={Sparkles} title="Recently added">
          <ul className="space-y-4">
            {recent.map((r) => (
              <li key={r.title} className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
                <h3 className="font-display text-base font-semibold">{r.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{r.desc}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section icon={Wrench} title="Bug fixes & improvements">
          <ul className="list-disc space-y-2 pl-5 text-sm text-foreground/85">
            {fixes.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </Section>

        <Section icon={Clock} title="Version history">
          <div className="space-y-3 text-sm">
            <div className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{APP_VERSION}</span>
                <span className="text-xs text-muted-foreground">Current</span>
              </div>
              <p className="mt-1 text-muted-foreground">Initial public release with full AI career toolkit.</p>
            </div>
          </div>
        </Section>
      </div>
    </PageShell>
  );
}

function Section({
  icon: Icon,
  title,
  badge,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-12">
      <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-primary" />
        <h2 className="font-display text-xl font-bold tracking-tight">{title}</h2>
        {badge && (
          <Badge variant="outline" className="ml-2 text-muted-foreground">{badge}</Badge>
        )}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}
