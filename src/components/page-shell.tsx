import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUp } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "@/lib/branding";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/site-footer";

export function PageHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center"><Logo /></Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
          <Link to="/about" className="hover:text-foreground">About</Link>
          <Link to="/pricing" className="hover:text-foreground">Pricing</Link>
          <Link to="/contact" className="hover:text-foreground">Contact</Link>
          <Link to="/changelog" className="hover:text-foreground">Changelog</Link>
        </nav>
        <Button asChild variant="ghost" size="sm">
          <Link to="/"><ArrowLeft className="mr-1 h-4 w-4" /> Home</Link>
        </Button>
      </div>
    </header>
  );
}

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 400);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!show) return null;
  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to top"
      className="fixed bottom-6 right-6 z-50 grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-elegant)] transition hover:scale-105 print:hidden"
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background scroll-smooth">
      <PageHeader />
      <main className="mx-auto w-full">{children}</main>
      <SiteFooter />
      <BackToTop />
    </div>
  );
}

export function LegalLayout({
  title,
  subtitle,
  toc,
  children,
}: {
  title: string;
  subtitle?: string;
  toc: { id: string; label: string }[];
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-10">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">{title}</h1>
        {subtitle && (
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">{subtitle}</p>
        )}
      </div>
      <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className="hidden lg:block print:hidden">
          <nav className="sticky top-24 space-y-1 text-sm">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              On this page
            </p>
            {toc.map((t) => (
              <a
                key={t.id}
                href={`#${t.id}`}
                className="block rounded-md px-2 py-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                {t.label}
              </a>
            ))}
          </nav>
        </aside>
        <article className="prose prose-neutral max-w-none dark:prose-invert prose-headings:font-display prose-headings:tracking-tight prose-h2:mt-12 prose-h2:scroll-mt-24 prose-h2:text-2xl prose-h2:font-bold prose-h3:text-lg prose-p:text-foreground/85 prose-li:text-foreground/85 prose-a:text-primary">
          {children}
        </article>
      </div>
    </div>
  );
}
