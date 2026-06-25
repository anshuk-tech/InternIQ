import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/unsubscribe")({
  component: UnsubscribePage,
  head: () => ({
    meta: [
      { title: "Unsubscribe — InternIQ" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

type State =
  | { kind: "loading" }
  | { kind: "ready" }
  | { kind: "already" }
  | { kind: "invalid" }
  | { kind: "submitting" }
  | { kind: "done" }
  | { kind: "error"; message: string };

function UnsubscribePage() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const token =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("token")
      : null;

  useEffect(() => {
    if (!token) {
      setState({ kind: "invalid" });
      return;
    }
    fetch(`/email/unsubscribe?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setState({ kind: "invalid" });
          return;
        }
        if (data.valid === false && data.reason === "already_unsubscribed") {
          setState({ kind: "already" });
          return;
        }
        if (data.valid === true) {
          setState({ kind: "ready" });
          return;
        }
        setState({ kind: "invalid" });
      })
      .catch(() => setState({ kind: "error", message: "Couldn't validate this link." }));
  }, [token]);

  async function confirm() {
    if (!token) return;
    setState({ kind: "submitting" });
    try {
      const res = await fetch("/email/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState({ kind: "error", message: data?.error ?? "Something went wrong." });
        return;
      }
      if (data.success === false && data.reason === "already_unsubscribed") {
        setState({ kind: "already" });
        return;
      }
      setState({ kind: "done" });
    } catch {
      setState({ kind: "error", message: "Network error." });
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <h1 className="font-display text-2xl font-semibold text-foreground">
          Email preferences
        </h1>

        {state.kind === "loading" && (
          <p className="mt-3 text-sm text-muted-foreground">Validating your link…</p>
        )}

        {state.kind === "invalid" && (
          <p className="mt-3 text-sm text-muted-foreground">
            This unsubscribe link is invalid or has expired.
          </p>
        )}

        {state.kind === "already" && (
          <p className="mt-3 text-sm text-muted-foreground">
            You've already been unsubscribed from InternIQ emails.
          </p>
        )}

        {(state.kind === "ready" || state.kind === "submitting") && (
          <>
            <p className="mt-3 text-sm text-muted-foreground">
              Click the button below to stop receiving emails from InternIQ.
            </p>
            <Button
              className="mt-6 w-full"
              disabled={state.kind === "submitting"}
              onClick={() => void confirm()}
            >
              {state.kind === "submitting" ? "Unsubscribing…" : "Confirm unsubscribe"}
            </Button>
          </>
        )}

        {state.kind === "done" && (
          <p className="mt-3 text-sm text-muted-foreground">
            You've been unsubscribed. You won't receive further emails from InternIQ.
          </p>
        )}

        {state.kind === "error" && (
          <p className="mt-3 text-sm text-destructive">{state.message}</p>
        )}
      </div>
    </div>
  );
}
