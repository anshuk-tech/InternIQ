import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { Suspense } from "react";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { getProfile, updateProfile } from "@/lib/data.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — InternIQ" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  return (
    <Suspense fallback={<Skeleton className="h-80 w-full max-w-2xl rounded-2xl" />}>
      <ProfileInner />
    </Suspense>
  );
}

function ProfileInner() {
  const navigate = useNavigate();
  const fn = useServerFn(getProfile);
  const updateFn = useServerFn(updateProfile);
  const { data } = useSuspenseQuery(queryOptions({ queryKey: ["profile"], queryFn: () => fn() }));

  const [fullName, setFullName] = useState(data?.full_name ?? "");
  const [targetRole, setTargetRole] = useState(data?.target_role ?? "");
  const [goals, setGoals] = useState(data?.career_goals ?? "");
  const [saving, setSaving] = useState(false);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Your profile</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Sharper context = sharper analyses. Set your goals so we can tailor every recommendation.
      </p>

      <div className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]">
        <div className="flex items-center gap-4">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-secondary to-primary text-xl font-bold text-primary-foreground">
            {(data?.full_name ?? data?.email ?? "?")[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{data?.email}</p>
            <p className="text-xs text-muted-foreground">{data?.level} · {data?.xp ?? 0} XP</p>
          </div>
        </div>

        <form
          className="mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
              await updateFn({ data: { full_name: fullName, target_role: targetRole, career_goals: goals } });
              toast.success("Profile saved.");
            } catch {
              toast.error("Couldn't save profile. Try again.");
            } finally {
              setSaving(false);
            }
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="full_name">Full name</Label>
            <Input id="full_name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="target_role">Target role</Label>
            <Input id="target_role" placeholder="e.g. Data Scientist Intern" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="goals">Career goals</Label>
            <Textarea id="goals" rows={5} placeholder="What does success look like in 6 months?" value={goals} onChange={(e) => setGoals(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save profile
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={async () => {
                await supabase.auth.signOut();
                navigate({ to: "/" });
              }}
            >
              Sign out
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
