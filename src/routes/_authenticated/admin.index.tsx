import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Activity, Users, Sparkles, MessageSquare, Mail, Shield, Server,
  AlertTriangle, Search, RefreshCw,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAdminDashboard, adminListUsers, adminChangePlan, adminResetUsage, getMyAccount } from "@/lib/account.functions";
import { PLAN_LABELS } from "@/lib/plans";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "Admin Dashboard — InternIQ" }] }),
  component: AdminDashboard,
});

function AdminDashboard() {
  const me = useServerFn(getMyAccount);
  const meQuery = useQuery({ queryKey: ["me"], queryFn: me });

  if (meQuery.isLoading) {
    return <div className="text-center text-muted-foreground">Loading…</div>;
  }
  if (!meQuery.data?.isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-destructive/30 bg-destructive/5 p-10 text-center">
        <Shield className="mx-auto mb-3 h-10 w-10 text-destructive" />
        <h1 className="font-display text-2xl font-bold">403 — Unauthorized</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You need administrator access to view this page.
        </p>
        <Button asChild className="mt-6"><Link to="/dashboard">Back to dashboard</Link></Button>
      </div>
    );
  }

  return <AdminInner />;
}

function AdminInner() {
  const fetchDash = useServerFn(getAdminDashboard);
  const dash = useQuery({ queryKey: ["admin", "dashboard"], queryFn: fetchDash, refetchInterval: 30_000 });
  const d = dash.data;

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <Badge className="bg-primary-soft text-primary hover:bg-primary-soft">
            <Shield className="mr-1 h-3 w-3" /> Administrator
          </Badge>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Real-time platform overview · refreshes every 30s</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => dash.refetch()}>
          <RefreshCw className="mr-1.5 h-4 w-4" /> Refresh
        </Button>
      </header>

      <Section title="User analytics" icon={Users}>
        <Kpi label="Total users" value={d?.users.total ?? "—"} />
        <Kpi label="New today" value={d?.users.newToday ?? "—"} />
        <Kpi label="New this week" value={d?.users.newWeek ?? "—"} />
        <Kpi label="Active (30d)" value={d?.users.active30 ?? "—"} />
        <Kpi label="Admins" value={d?.users.admins ?? "—"} />
        <Kpi label="Basic / Plus / Pro" value={
          d ? `${d.users.byPlan.basic} · ${d.users.byPlan.plus} · ${d.users.byPlan.pro}` : "—"
        } />
      </Section>

      <Section title="AI usage" icon={Sparkles}>
        <Kpi label="Analyses today" value={d?.ai.analysesToday ?? "—"} />
        <Kpi label="Analyses this month" value={d?.ai.analysesMonth ?? "—"} />
        <Kpi label="Analyses total" value={d?.ai.analysesTotal ?? "—"} />
        <Kpi label="Interview sessions today" value={d?.ai.interviewsToday ?? "—"} />
        <Kpi label="Avg resume score" value={d?.ai.avgResume ?? "—"} />
        <Kpi label="Avg ATS match" value={d?.ai.avgAts ?? "—"} />
      </Section>

      <Section title="Business" icon={MessageSquare}>
        <Kpi label="Feedback submissions" value={d?.business.feedback ?? "—"} />
        <Kpi label="Contact submissions" value={d?.business.contacts ?? "—"} />
        <Kpi label="Notify Me signups" value={d?.business.notifySignups ?? "—"} hint="Wire up when feature ships" />
        <Kpi label="Active subscriptions" value="—" hint="Awaiting payments" />
        <Kpi label="MRR" value="—" hint="Awaiting payments" />
        <Kpi label="Revenue (lifetime)" value="—" hint="Awaiting payments" />
      </Section>

      <Section title="System health" icon={Server}>
        <Kpi label="Database" value={d?.systemHealth.database ?? "—"} />
        <Kpi label="AI Gateway" value={d?.systemHealth.ai === "ok" ? "OK" : "Missing key"} />
        <Kpi label="Build version" value={d?.systemHealth.version ?? "—"} />
      </Section>

      <RecentActivity recent={d?.recentAnalyses ?? []} feedback={d?.recentFeedback ?? []} />

      <UserManager />
    </div>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold">
        <Icon className="h-4 w-4 text-primary" /> {title}
      </h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">{children}</div>
    </section>
  );
}

function Kpi({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <Card className="p-4">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-2 font-display text-2xl font-bold tabular-nums">{value}</div>
      {hint ? <div className="mt-1 text-[10px] text-muted-foreground">{hint}</div> : null}
    </Card>
  );
}

function RecentActivity({ recent, feedback }: {
  recent: { id: string; user_id: string; detected_role: string | null; scores: unknown; created_at: string }[];
  feedback: { id: string; category: string; message: string; email: string | null; created_at: string }[];
}) {
  return (
    <section className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <h3 className="flex items-center gap-2 font-display font-semibold"><Activity className="h-4 w-4 text-primary" /> Recent analyses</h3>
        <ul className="mt-3 divide-y divide-border">
          {recent.length === 0 ? <li className="py-3 text-sm text-muted-foreground">No activity yet.</li> :
            recent.slice(0, 10).map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2 text-sm">
                <span className="truncate">{r.detected_role ?? "Analysis"}</span>
                <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()}</span>
              </li>
            ))}
        </ul>
      </Card>
      <Card className="p-5">
        <h3 className="flex items-center gap-2 font-display font-semibold"><Mail className="h-4 w-4 text-primary" /> Recent feedback</h3>
        <ul className="mt-3 divide-y divide-border">
          {feedback.length === 0 ? <li className="py-3 text-sm text-muted-foreground">No feedback yet.</li> :
            feedback.map((f) => (
              <li key={f.id} className="py-2 text-sm">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="text-[10px]">{f.category}</Badge>
                  <span className="text-xs text-muted-foreground">{new Date(f.created_at).toLocaleString()}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-muted-foreground">{f.message}</p>
              </li>
            ))}
        </ul>
      </Card>
    </section>
  );
}

function UserManager() {
  const [search, setSearch] = useState("");
  const [submitted, setSubmitted] = useState("");
  const list = useServerFn(adminListUsers);
  const changePlan = useServerFn(adminChangePlan);
  const reset = useServerFn(adminResetUsage);
  const qc = useQueryClient();

  const users = useQuery({
    queryKey: ["admin", "users", submitted],
    queryFn: () => list({ data: { search: submitted, limit: 50 } }),
  });

  const planMut = useMutation({
    mutationFn: (v: { user_id: string; plan: "basic" | "plus" | "pro" }) => changePlan({ data: v }),
    onSuccess: () => { toast.success("Plan updated"); qc.invalidateQueries({ queryKey: ["admin"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const resetMut = useMutation({
    mutationFn: (v: { user_id: string; feature: "resume" | "interview" | "both" }) => reset({ data: v }),
    onSuccess: () => { toast.success("Usage reset"); qc.invalidateQueries({ queryKey: ["admin"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold">
        <Users className="h-4 w-4 text-primary" /> User management
      </h2>
      <form
        className="mb-3 flex gap-2"
        onSubmit={(e) => { e.preventDefault(); setSubmitted(search); }}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by email or name" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Button type="submit" variant="outline">Search</Button>
      </form>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2">User</th>
                <th className="px-3 py-2">Plan</th>
                <th className="px-3 py-2">Usage (R / I)</th>
                <th className="px-3 py-2">Joined</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(users.data ?? []).map((u) => (
                <tr key={u.id} className="border-t border-border">
                  <td className="px-3 py-2">
                    <div className="font-medium">{u.full_name ?? "—"}</div>
                    <div className="text-xs text-muted-foreground">{u.email ?? "—"}</div>
                  </td>
                  <td className="px-3 py-2">
                    {u.admin_override ? (
                      <Badge className="bg-primary text-primary-foreground">Admin</Badge>
                    ) : (
                      <Badge variant="outline">{PLAN_LABELS[u.plan as "basic" | "plus" | "pro"]}</Badge>
                    )}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-muted-foreground">
                    {u.resume_usage} / {u.interview_usage}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <div className="flex justify-end gap-1">
                      {(["basic", "plus", "pro"] as const).map((p) => (
                        <Button key={p} size="sm" variant={u.plan === p ? "default" : "outline"}
                          onClick={() => planMut.mutate({ user_id: u.id, plan: p })}>
                          {PLAN_LABELS[p]}
                        </Button>
                      ))}
                      <Button size="sm" variant="ghost"
                        onClick={() => resetMut.mutate({ user_id: u.id, feature: "both" })}>
                        Reset
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {!users.isLoading && (users.data ?? []).length === 0 && (
                <tr><td colSpan={5} className="px-3 py-6 text-center text-sm text-muted-foreground">No users found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <AlertTriangle className="h-3 w-3" /> All changes are written server-side and audited via the user_roles table.
      </p>
    </section>
  );
}
