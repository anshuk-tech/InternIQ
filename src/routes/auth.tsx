import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Logo } from "@/lib/branding";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — InternIQ" },
      { name: "description", content: "Sign in to InternIQ with Google to start your AI career analysis." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard" });
    });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary-soft/40 px-4 py-10">
      <div className="mx-auto max-w-md">
        <Link to="/" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back home
        </Link>
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="rounded-2xl border border-border bg-card p-7 shadow-[var(--shadow-elegant)]"
        >
          <div className="flex justify-center">
            <Logo />
          </div>
          <h1 className="mt-6 text-center font-display text-2xl font-bold tracking-tight">
            Welcome to InternIQ
          </h1>
          <p className="mt-1 text-center text-sm text-muted-foreground">
            Sign in with Google to access your career OS.
          </p>

          <Button
            type="button"
            className="mt-7 h-11 w-full gap-2"
            disabled={loading}
            onClick={async () => {
              setLoading(true);
              const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
              if (r.error) {
                toast.error("Google sign-in failed. Please try again.");
                setLoading(false);
                return;
              }
              if (r.redirected) return;
              navigate({ to: "/dashboard" });
            }}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
            Continue with Google
          </Button>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            By continuing, you agree to InternIQ's terms and privacy policy.
          </p>
        </motion.div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.5 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h5.9c-.25 1.36-1 2.51-2.14 3.28v2.72h3.46c2.03-1.87 3.28-4.62 3.28-7.99z"/>
      <path fill="#34A853" d="M12 23c2.88 0 5.3-.96 7.07-2.6l-3.46-2.72c-.96.64-2.18 1.02-3.61 1.02-2.77 0-5.12-1.87-5.96-4.39H2.46v2.76A10.99 10.99 0 0 0 12 23z"/>
      <path fill="#FBBC04" d="M6.04 14.31a6.6 6.6 0 0 1 0-4.61V6.94H2.46a11 11 0 0 0 0 10.12l3.58-2.75z"/>
      <path fill="#EA4335" d="M12 5.38c1.57 0 2.97.54 4.07 1.6l3.05-3.05C17.3 2.16 14.88 1.2 12 1.2 7.7 1.2 3.99 3.67 2.46 6.94l3.58 2.76C6.88 7.25 9.23 5.38 12 5.38z"/>
    </svg>
  );
}
