import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Sparkles,
  Target,
  Compass,
  GraduationCap,
  BarChart3,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/lib/branding";
import { SiteFooter } from "@/components/site-footer";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { toast } from "sonner";


export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "InternIQ — Land Better Internships and Jobs with AI" },
      {
        name: "description",
        content:
          "Analyze your resume, discover skill gaps, prepare for interviews, and become job-ready with personalized AI guidance.",
      },
      { property: "og:title", content: "InternIQ — AI Career Operating System" },
      {
        property: "og:description",
        content:
          "Your personal AI career coach for ATS-ready resumes, skill-gap roadmaps, and tailored learning resources.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <Hero />
      <LogoStrip />
      <Features />
      <HowItWorks />
      <Testimonials />
      <Pricing />
      <FAQ />
      <CTA />
      <Footer />
    </div>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex">
          <a href="#features" className="transition hover:text-foreground">Features</a>
          <a href="#how" className="transition hover:text-foreground">How it works</a>
          <Link to="/pricing" className="transition hover:text-foreground">Pricing</Link>
          <a href="#faq" className="transition hover:text-foreground">FAQ</a>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link to="/auth">Sign in</Link>
          </Button>
          <Button asChild size="sm" className="shadow-[var(--shadow-elegant)]">
            <Link to="/auth">Get started</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-grid-soft opacity-60" aria-hidden />
      <div
        className="absolute -top-32 left-1/2 h-[520px] w-[760px] -translate-x-1/2 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, rgb(59 130 246 / 0.18), transparent 70%)",
        }}
        aria-hidden
      />
      <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 sm:pt-28 lg:pb-32">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-3xl text-center"
        >
          <Badge variant="secondary" className="mb-6 gap-1.5 rounded-full border border-border/70 bg-primary-soft px-3 py-1 text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            AI Career Operating System — now in early access
          </Badge>
          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Land better internships and jobs with{" "}
            <span className="text-gradient-brand">AI</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Analyze your resume, discover skill gaps, prepare for interviews, and become job-ready with personalized AI guidance — built for students, freshers, and professionals worldwide.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="h-12 px-6 text-base shadow-[var(--shadow-elegant)]">
              <Link to="/auth">
                Analyze Resume <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
              <a href="#features">View sample report</a>
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" /> No credit card required
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" /> Private &amp; secure
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" /> 25-second analysis
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="relative mx-auto mt-16 max-w-5xl"
        >
          <div className="rounded-2xl border border-border/80 bg-card p-2 shadow-[var(--shadow-glow)]">
            <div className="rounded-xl bg-gradient-to-br from-muted to-background p-8">
              <DashboardMock />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function DashboardMock() {
  const metrics = [
    { label: "Resume Score", value: 86, tone: "text-success" },
    { label: "ATS Match", value: 78, tone: "text-primary" },
    { label: "Readiness", value: 72, tone: "text-secondary" },
    { label: "Hire Probability", value: 64, tone: "text-warning" },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-xl border border-border bg-card p-4 text-left">
            <p className="text-xs font-medium text-muted-foreground">{m.label}</p>
            <p className={`mt-1 font-display text-2xl font-bold ${m.tone}`}>{m.value}<span className="text-sm font-medium text-muted-foreground">/100</span></p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-to-r from-primary to-secondary" style={{ width: `${m.value}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: Target, title: "Skill gap: System Design", body: "12 hr roadmap • +40 XP" },
          { icon: Compass, title: "Project idea: URL shortener", body: "Adds 3 missing keywords" },
          { icon: GraduationCap, title: "Course: Meta Frontend", body: "Coursera • Certificate" },
        ].map((it) => (
          <div key={it.title} className="rounded-xl border border-border bg-card p-4 text-left">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary-soft text-primary">
              <it.icon className="h-4 w-4" />
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">{it.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">{it.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function LogoStrip() {
  const items = ["Coursera", "Google", "IBM", "Microsoft Learn", "AWS", "Meta", "freeCodeCamp"];
  return (
    <section className="border-y border-border/70 bg-muted/40 py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-center text-xs font-medium uppercase tracking-widest text-muted-foreground">
          Curated learning from trusted providers
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-sm font-semibold text-muted-foreground/80">
          {items.map((i) => (
            <span key={i} className="tracking-tight">
              {i}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function Features() {
  const features = [
    {
      icon: FileText,
      title: "ATS-ready resume builder",
      body: "Rewrites every bullet using the X-Y-Z formula, quantified with measurable impact. Export to PDF or DOCX.",
    },
    {
      icon: BarChart3,
      title: "Four scoring engines",
      body: "Resume score, ATS match, internship readiness, and hiring probability — calibrated against real JDs.",
    },
    {
      icon: Compass,
      title: "Personalized 4-week roadmap",
      body: "Weekly focus, micro-tasks, and XP — climb from Intern to Expert with a plan tailored to your gaps.",
    },
    {
      icon: GraduationCap,
      title: "Curated learning library",
      body: "Hand-picked courses, videos, and practice from Coursera, Google, freeCodeCamp, LeetCode, and more.",
    },
    {
      icon: Target,
      title: "Project ideas that close gaps",
      body: "We suggest portfolio projects that surface the exact keywords recruiters are scanning for.",
    },
    {
      icon: Shield,
      title: "Private by default",
      body: "Your resumes are stored encrypted and only ever visible to you. Cancel and delete anytime.",
    },
  ];
  return (
    <section id="features" className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Everything you need to get hired — in one place
          </h2>
          <p className="mt-4 text-muted-foreground">
            Not just a resume checker. A career operating system.
          </p>
        </div>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.4 }}
              className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] transition hover:shadow-[var(--shadow-elegant)]"
            >
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary-soft text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-base font-semibold text-foreground">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { n: "01", t: "Upload your resume", d: "PDF, JPG, or PNG. We extract the text and keep it private." },
    { n: "02", t: "Paste a job description", d: "Or generate a realistic sample for your target role." },
    { n: "03", t: "Get your AI report", d: "Scores, gaps, roadmap, resources, and an ATS-rewritten resume — in ~25 seconds." },
  ];
  return (
    <section id="how" className="border-y border-border/70 bg-muted/30 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            From resume to offer in three steps
          </h2>
        </div>
        <div className="mt-14 grid gap-6 sm:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="relative rounded-2xl border border-border bg-card p-6">
              <p className="font-display text-xs font-semibold tracking-[0.2em] text-primary">{s.n}</p>
              <h3 className="mt-3 font-display text-lg font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  const items = [
    {
      q: "InternIQ told me exactly what was missing from my resume. I landed three interviews in a week.",
      a: "Aanya R.",
      r: "CS Student, BITS Pilani",
    },
    {
      q: "The 4-week roadmap is what I wish I had at the start of my degree. It just makes sense.",
      a: "Marcus T.",
      r: "Bootcamp Grad, Berlin",
    },
    {
      q: "The ATS rewrite alone is worth it — my recruiter response rate doubled.",
      a: "Priya S.",
      r: "Product Analyst, Toronto",
    },
  ];
  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 sm:grid-cols-3">
          {items.map((t) => (
            <figure key={t.a} className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
              <blockquote className="text-sm leading-relaxed text-foreground">
                &ldquo;{t.q}&rdquo;
              </blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-secondary to-primary text-xs font-bold text-primary-foreground">
                  {t.a[0]}
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-foreground">{t.a}</p>
                  <p className="text-muted-foreground">{t.r}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const tiers = [
    {
      name: "Free",
      price: "Free",
      period: " for a limited time",
      blurb: "All features are free and unlimited — limited time offer while we're in early access.",
      features: ["Unlimited resume analyses", "ATS-ready resume rewrite", "AI interview simulator", "Curated learning library", "4-week roadmap", "Priority AI support"],
      cta: "Get started free",
      featured: true,
    },
  ];
  return (
    <section id="pricing" className="border-y border-border/70 bg-muted/30 py-20 sm:py-28">
      <div className="mx-auto max-w-xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Simple pricing, premium quality
          </h2>
        </div>
        <div className="mt-12 grid gap-6">
          {tiers.map((t) => (
            <div
              key={t.name}
              className={`rounded-2xl border p-7 ${
                t.featured
                  ? "border-primary/30 bg-card shadow-[var(--shadow-glow)]"
                  : "border-border bg-card shadow-[var(--shadow-soft)]"
              }`}
            >
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-xl font-semibold">{t.name}</h3>
                {t.featured && (
                  <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">Most popular</Badge>
                )}
                {!t.featured && t.name === "Pro" && (
                  <Badge variant="outline" className="text-muted-foreground">Coming soon</Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{t.blurb}</p>
              <p className="mt-5 font-display text-3xl font-bold">
                {t.price}
                {t.period && <span className="text-lg font-medium text-muted-foreground">{t.period}</span>}
              </p>
              <ul className="mt-6 space-y-2 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    <span className="text-foreground">{f}</span>
                  </li>
                ))}
              </ul>
              {t.featured ? (
                <Button asChild className="mt-7 w-full">
                  <Link to="/auth">{t.cta}</Link>
                </Button>
              ) : (
                <Button
                  className="mt-7 w-full"
                  variant="outline"
                  onClick={() => toast.success("We'll let you know when Pro is ready.")}
                >
                  {t.cta}
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FAQ() {
  const faqs = [
    { q: "Is InternIQ really free to try?", a: "Yes. Sign up with email or Google and you get free analyses every month — no credit card required." },
    { q: "Will my resume stay private?", a: "Always. Your resume is stored encrypted and only readable by you. Delete it anytime." },
    { q: "Which file types are supported?", a: "PDF is recommended. JPG and PNG work too, though PDF gives the most accurate text extraction." },
    { q: "How accurate is the ATS match score?", a: "We calibrate scoring against real job descriptions and recruiter keyword patterns — expect industry-leading accuracy." },
  ];
  return (
    <section id="faq" className="py-20 sm:py-28">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <h2 className="text-center font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Questions, answered
        </h2>
        <Accordion type="single" collapsible className="mt-10">
          {faqs.map((f, i) => (
            <AccordionItem key={f.q} value={`item-${i}`}>
              <AccordionTrigger className="text-left text-base font-medium">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="px-4 pb-24 sm:px-6">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary to-secondary p-10 text-center text-primary-foreground shadow-[var(--shadow-glow)] sm:p-16">
        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Your AI career coach is ready
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-primary-foreground/90 sm:text-base">
          Upload a resume. Get the report. Land the offer. It really is that simple.
        </p>
        <Button asChild size="lg" variant="secondary" className="mt-7 h-12 px-7 text-base text-primary">
          <Link to="/auth">
            Analyze Resume <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}

function Footer() {
  return <SiteFooter />;
}
