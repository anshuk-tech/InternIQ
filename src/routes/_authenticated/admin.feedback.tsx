import { createFileRoute, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { Loader2, MessageSquare, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  checkIsAdmin,
  listFeedbackAdmin,
  type AdminFeedbackRow,
} from "@/lib/feedback.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/feedback")({
  head: () => ({ meta: [{ title: "Feedback · Admin — InternIQ" }] }),
  component: AdminFeedbackPage,
});

const CATEGORIES = [
  "all",
  "General Feedback",
  "Feature Request",
  "Bug Report",
  "UI/UX Suggestion",
  "Interview Simulator",
  "Resume Analysis",
  "Resources & Roadmap",
  "Other",
] as const;

function AdminFeedbackPage() {
  const checkAdmin = useServerFn(checkIsAdmin);
  const listFn = useServerFn(listFeedbackAdmin);

  const [allowed, setAllowed] = useState<null | boolean>(null);
  const [rows, setRows] = useState<AdminFeedbackRow[]>([]);
  const [loading, setLoading] = useState(false);

  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("all");
  const [rating, setRating] = useState<string>("any");
  const [sinceDays, setSinceDays] = useState<string>("30");

  useEffect(() => {
    let cancelled = false;
    checkAdmin()
      .then((r) => !cancelled && setAllowed(r.isAdmin))
      .catch(() => !cancelled && setAllowed(false));
    return () => {
      cancelled = true;
    };
  }, [checkAdmin]);

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    setLoading(true);
    listFn({
      data: {
        category: category === "all" ? undefined : category,
        rating: rating === "any" ? undefined : Number(rating),
        sinceDays: sinceDays === "all" ? undefined : Number(sinceDays),
      },
    })
      .then((r) => !cancelled && setRows(r.rows))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Couldn't load feedback."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [allowed, category, rating, sinceDays, listFn]);

  const avg = useMemo(() => {
    if (!rows.length) return 0;
    return Math.round((rows.reduce((s, r) => s + r.rating, 0) / rows.length) * 10) / 10;
  }, [rows]);

  if (allowed === null) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Checking access…
      </div>
    );
  }

  if (allowed === false) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-border/70 bg-card p-8 text-center">
        <h1 className="font-display text-xl font-semibold">Admins only</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You don&apos;t have access to the feedback dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <MessageSquare className="h-3.5 w-3.5" /> Admin · Feedback
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
          User feedback
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {rows.length} submission{rows.length === 1 ? "" : "s"} · avg rating {avg || "—"}/5
        </p>
      </header>

      <div className="mb-4 grid gap-3 rounded-2xl border border-border/70 bg-card/80 p-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label className="text-xs">Category</Label>
          <Select value={category} onValueChange={(v) => setCategory(v as typeof category)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>{c === "all" ? "All categories" : c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Rating</Label>
          <Select value={rating} onValueChange={setRating}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any</SelectItem>
              {[5, 4, 3, 2, 1].map((n) => (
                <SelectItem key={n} value={String(n)}>{n} star{n > 1 ? "s" : ""}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Date range</Label>
          <Select value={sinceDays} onValueChange={setSinceDays}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Last 24 hours</SelectItem>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="all">All time</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading feedback…
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/70 p-10 text-center text-sm text-muted-foreground">
            No feedback matches these filters yet.
          </div>
        ) : (
          rows.map((r) => (
            <article
              key={r.id}
              className="rounded-2xl border border-border/70 bg-card/80 p-4 shadow-[var(--shadow-soft)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{r.category}</Badge>
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={cn(
                          "h-4 w-4",
                          n <= r.rating
                            ? "fill-warning text-warning"
                            : "text-muted-foreground/30",
                        )}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleString()}
                </p>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{r.message}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                <span>User: {r.user_email ?? r.user_id ?? "anonymous"}</span>
                {r.email && <span>Contact: {r.email}</span>}
                {r.page_url && (
                  <span className="truncate">Page: {r.page_url}</span>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
