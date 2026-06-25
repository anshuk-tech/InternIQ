import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Sparkles,
  Target,
  ShieldCheck,
  Eye,
  Heart,
  Brain,
  FileText,
  Mic,
  Compass,
  GraduationCap,
  BarChart3,
  Wrench,
  Lock,
  Globe2,
  Zap,
} from "lucide-react";
import { PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SITE_URL } from "@/lib/constants";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — InternIQ | Your AI Career Copilot" },
      {
        name: "description",
        content:
          "InternIQ helps students and professionals build better careers using AI — resume analysis, ATS optimization, interview prep, skill gaps, and personalized roadmaps.",
      },
      { property: "og:title", content: "About InternIQ — Your AI Career Copilot" },
      {
        property: "og:description",
        content:
          "Helping students and professionals build better careers using AI.",
      },
      { property: "og:url", content: `${SITE_URL}/about` },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/about` }],
  }),
  component: AboutPage,
});

const features = [
  { icon: FileText, title: "AI Resume Analysis", desc: "Deep, recruiter-grade feedback in seconds." },
  { icon: Target, title: "ATS Optimization", desc: "Rewrites tuned to beat the bots and reach humans." },
  { icon: Mic, title: "Interview Simulator", desc: "Practice real role-specific interviews with AI." },
  { icon: BarChart3, title: "Skill Gap Analysis", desc: "Know exactly what's missing for your dream role." },
  { icon: Compass, title: "Personalized Roadmaps", desc: "Week-by-week plans tailored to your goals." },
  { icon: GraduationCap, title: "Verified Learning Resources", desc: "Hand-picked courses, books, and projects." },
  { icon: Wrench, title: "Resume Builder", desc: "Beautiful, recruiter-ready resumes — fast." },
  { icon: Brain, title: "Career Progress Tracking", desc: "Watch yourself level-up with clear metrics." },
];

const values = [
  { icon: Lock, title: "Privacy First", desc: "Your data is encrypted, never sold, deletable anytime." },
  { icon: Eye, title: "Transparency", desc: "Clear pricing, clear AI behavior, no dark patterns." },
  { icon: Globe2, title: "Accessibility", desc: "World-class career tools for every student, anywhere." },
  { icon: Zap, title: "Continuous Innovation", desc: "We ship improvements every single week." },
  { icon: ShieldCheck, title: "Responsible AI", desc: "AI as a guide — your decisions, your career." },
];

function AboutPage() {
  return (
    <PageShell>
      <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-primary-soft/40 to-background">
        <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">
              <Sparkles className="mr-1 h-3 w-3" /> About InternIQ
            </Badge>
            <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-6xl">
              Your AI Career Copilot
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base text-muted-foreground sm:text-lg">
              Helping students and professionals build better careers using AI.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg"><Link to="/auth">Get started free</Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/pricing">See pricing</Link></Button>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Who we are</h2>
        <p className="mt-4 text-muted-foreground sm:text-lg">
          InternIQ is an AI-powered career operating system built for the next generation of
          professionals. We combine state-of-the-art language models with proven recruiter
          frameworks to turn career anxiety into clear, achievable progress.
        </p>
      </section>

      <section className="border-y border-border/60 bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">What we do</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            One platform for every step of your career — from resume to offer.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary-soft text-primary">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-10 sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-soft)]">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary-soft text-primary">
              <Target className="h-5 w-5" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold">Our Mission</h2>
            <p className="mt-3 text-muted-foreground">
              Help every student confidently prepare for internships and jobs using AI.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-soft)]">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary-soft text-primary">
              <Eye className="h-5 w-5" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold">Our Vision</h2>
            <p className="mt-3 text-muted-foreground">
              Become the world's most trusted AI-powered career platform.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-border/60 bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="text-center">
            <Heart className="mx-auto h-6 w-6 text-primary" />
            <h2 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">Our values</h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {values.map((v) => (
              <div key={v.title} className="rounded-2xl border border-border bg-card p-5 text-center shadow-[var(--shadow-soft)]">
                <div className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-primary-soft text-primary">
                  <v.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold">{v.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
