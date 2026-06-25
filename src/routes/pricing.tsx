import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Sparkles, ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Logo } from "@/lib/branding";
import { toast } from "sonner";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — InternIQ" },
      {
        name: "description",
        content:
          "Free for a limited time — every InternIQ feature unlimited. Pro at ₹49/month coming soon.",
      },
      { property: "og:title", content: "Pricing — InternIQ" },
      {
        property: "og:description",
        content:
          "Free for a limited time — every feature unlimited. Pro at ₹49/month coming soon.",
      },
    ],
  }),
  component: PricingPage,
});

const tiers = [
  {
    name: "Free",
    price: "Free",
    period: " for a limited time",
    blurb:
      "All features are free and unlimited — limited time offer while we're in early access.",
    features: [
      "Unlimited resume analyses",
      "ATS-ready resume rewrite",
      "AI interview simulator",
      "Curated learning library",
      "4-week roadmap",
      "Priority AI support",
    ],
    cta: "Get started free",
    featured: true,
    comingSoon: false,
  },
  {
    name: "Pro",
    price: "₹49",
    period: "/month",
    blurb: "Coming soon — for power users who want even more.",
    features: [
      "Everything in Free",
      "Premium templates",
      "Advanced analytics",
      "Early access to new features",
    ],
    cta: "Notify me",
    featured: false,
    comingSoon: true,
  },
] as const;

function PricingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Button asChild variant="ghost" size="sm">
            <Link to="/">
              <ArrowLeft className="mr-1 h-4 w-4" /> Home
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="text-center">
          <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">
            <Sparkles className="mr-1 h-3 w-3" /> Early access
          </Badge>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">
            Simple pricing, premium quality
          </h1>
          <p className="mt-4 text-sm text-muted-foreground sm:text-base">
            Every feature is free and unlimited for a limited time. Pro arrives later for power users.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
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
                  <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">
                    Limited time
                  </Badge>
                )}
                {t.comingSoon && (
                  <Badge variant="outline" className="text-muted-foreground">
                    Coming soon
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{t.blurb}</p>
              <p className="mt-5 font-display text-3xl font-bold">
                {t.price}
                {t.period && (
                  <span className="text-lg font-medium text-muted-foreground">
                    {t.period}
                  </span>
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
              {t.featured ? (
                <Button asChild className="mt-7 w-full">
                  <Link to="/auth">{t.cta}</Link>
                </Button>
              ) : (
                <Button
                  className="mt-7 w-full"
                  variant="outline"
                  onClick={() =>
                    toast.success("We'll let you know when Pro is ready.")
                  }
                >
                  {t.cta}
                </Button>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
