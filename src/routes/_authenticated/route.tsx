import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { History, LayoutDashboard, Sparkles, User2, LogOut, Plus, CreditCard, Mic, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/lib/branding";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { SiteFooter } from "@/components/site-footer";
import { getMyAccount } from "@/lib/account.functions";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    if (location.pathname === "/plans") return { user: null };

    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthedShell,
});

function AuthedShell() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <TopBar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <Outlet />
      </main>
      <SiteFooter compact />
    </div>
  );
}


function TopBar() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user } = Route.useRouteContext();

  const me = useServerFn(getMyAccount);
  const meQuery = useQuery({ queryKey: ["me"], queryFn: me, enabled: !!user });
  const isAdmin = meQuery.data?.isAdmin === true;

  const nav = user ? [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/analyze", label: "Analyze", icon: Sparkles },
    { to: "/interview", label: "Interview", icon: Mic },
    { to: "/history", label: "History", icon: History },
    { to: "/plans", label: "Plans", icon: CreditCard },
    { to: "/profile", label: "Profile", icon: User2 },
    ...(isAdmin ? [{ to: "/admin", label: "Admin", icon: Shield } as const] : []),
  ] : [
    { to: "/", label: "Home", icon: LayoutDashboard },
    { to: "/plans", label: "Plans", icon: CreditCard },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-4 px-4 sm:px-6">
        <Link to="/dashboard" className="flex items-center"><Logo /></Link>
        <nav className="flex justify-center gap-1 overflow-x-auto">
          {nav.map((n) => {
            const active = pathname.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-primary-soft text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <n.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{n.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link to={user ? "/analyze" : "/auth"}>
              <Plus className="mr-1 h-4 w-4" /> {user ? "New analysis" : "Get started"}
            </Link>
          </Button>
          {user ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Sign out"
              onClick={async () => {
                await supabase.auth.signOut();
                toast.success("Signed out.");
                navigate({ to: "/" });
              }}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
