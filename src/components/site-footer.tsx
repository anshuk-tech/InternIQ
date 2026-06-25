import { Link } from "@tanstack/react-router";
import { Logo } from "@/lib/branding";
import { FeedbackDialog } from "@/components/feedback-dialog";
import { SUPPORT_EMAIL, APP_VERSION } from "@/lib/constants";

const links = [
  { to: "/about", label: "About" },
  { to: "/pricing", label: "Pricing" },
  { to: "/privacy", label: "Privacy" },
  { to: "/terms", label: "Terms" },
  { to: "/contact", label: "Contact" },
  { to: "/changelog", label: "Changelog" },
] as const;

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <footer className="border-t border-border/70 bg-background py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:px-6 md:flex-row">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} InternIQ · {APP_VERSION}
          </p>
          <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            {links.map((l) => (
              <Link key={l.to} to={l.to} className="transition hover:text-foreground">
                {l.label}
              </Link>
            ))}
            <FeedbackDialog />
            <a href={`mailto:${SUPPORT_EMAIL}`} className="transition hover:text-foreground">
            </a>
          </nav>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-border/70 bg-background">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-4 max-w-sm text-sm text-muted-foreground">
              InternIQ is your AI career copilot — helping students and professionals build
              better careers with personalized AI guidance.
            </p>
            <p className="mt-4 text-sm">
              <span className="text-muted-foreground">Support: </span>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="font-medium text-primary hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-foreground">Product</h4>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li><Link to="/about" className="hover:text-foreground">About</Link></li>
              <li><Link to="/pricing" className="hover:text-foreground">Pricing</Link></li>
              <li><Link to="/changelog" className="hover:text-foreground">Changelog</Link></li>
              <li><FeedbackDialog /></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-foreground">Company & Legal</h4>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li><Link to="/contact" className="hover:text-foreground">Contact</Link></li>
              <li><Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-foreground">Terms & Conditions</Link></li>
              <li>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-foreground">
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-6 text-xs text-muted-foreground md:flex-row">
          <p>© {new Date().getFullYear()} InternIQ. All rights reserved.</p>
          <p>Built with ❤️ to help students launch their careers.</p>
          <p>{APP_VERSION}</p>
        </div>
      </div>
    </footer>
  );
}
