import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Send,
  Loader2,
  Sparkles,
  RotateCcw,
  TrendingUp,
  TrendingDown,
  MessageSquare,
  Lightbulb,
  SkipForward,
  StopCircle,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { interviewTurn } from "@/lib/interview.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/interview/$id")({
  head: () => ({ meta: [{ title: "AI Interview — InternIQ" }] }),
  component: InterviewPage,
});

type Msg = {
  role: "user" | "assistant";
  content: string;
  suggestions?: string[];
  kind?: "question" | "answer" | "skip" | "hint" | "feedback" | "system" | "summary";
  phase?: string;
};

type Mode = "easy" | "medium" | "hard";
const SKIP_LIMITS: Record<Mode, number> = { easy: Infinity, medium: 3, hard: 2 };
const TOTAL_QUESTIONS = 10;

function InterviewPage() {
  const { id } = Route.useParams();
  const turn = useServerFn(interviewTurn);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState<string>("intro");
  const [difficulty, setDifficulty] = useState<string>("intro");
  const [finished, setFinished] = useState(false);
  const [role, setRole] = useState<string>("");
  const [mode] = useState<Mode>("medium");
  const [answered, setAnswered] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [skippedPhases, setSkippedPhases] = useState<string[]>([]);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const skipLimit = SKIP_LIMITS[mode];
  const remainingSkips = skipLimit === Infinity ? Infinity : Math.max(0, skipLimit - skipped);
  const skipsLeftLabel = skipLimit === Infinity ? "∞" : String(remainingSkips);
  const questionNumber = Math.min(TOTAL_QUESTIONS, answered + skipped + 1);
  const progressPct = Math.min(100, ((answered + skipped) / TOTAL_QUESTIONS) * 100);
  const completionRate = answered + skipped > 0 ? Math.round((answered / (answered + skipped)) * 100) : 0;

  const skipInsight = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of skippedPhases) counts[p] = (counts[p] ?? 0) + 1;
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (!top || top[1] < 2) return "";
    const label = top[0].replace(/_/g, " ");
    return `You skipped several ${label} questions. Consider strengthening your ${label} interview preparation.`;
  }, [skippedPhases]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void send("start", []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(
    action: "start" | "answer" | "more" | "harder" | "easier" | "skip" | "hint" | "end",
    history: Msg[],
    userText?: string,
  ) {
    setLoading(true);
    try {
      const apiHistory = history.map((m) => ({ role: m.role, content: m.content }));
      const res = await turn({ data: { analysis_id: id, history: apiHistory, action } });
      setPhase(res.phase);
      setDifficulty(res.difficulty);
      setFinished(res.finished);
      setRole(res.role);
      const parts: string[] = [];
      if (res.feedback) parts.push(res.feedback);
      if (res.question) parts.push(res.question);
      const content = parts.join("\n\n") || "Thanks — that wraps our session.";
      const kind: Msg["kind"] = res.finished
        ? "summary"
        : res.hint
        ? "hint"
        : "question";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content, suggestions: res.suggestions, kind, phase: res.phase },
      ]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Interview error.");
      if (userText) setMessages((prev) => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    const text = input.trim();
    if (!text || loading || finished) return;
    setInput("");
    const next: Msg[] = [...messages, { role: "user", content: text, kind: "answer" }];
    setMessages(next);
    setAnswered((n) => n + 1);
    await send("answer", next, text);
  }

  async function handleHint() {
    if (loading || finished) return;
    setHintsUsed((n) => n + 1);
    await send("hint", messages);
  }

  async function performSkip() {
    setConfirmSkip(false);
    if (loading || finished) return;
    if (remainingSkips <= 0) {
      toast.error("Skip limit reached for this interview.");
      return;
    }
    const skipMsg: Msg = {
      role: "user",
      content: "(Skipped)",
      kind: "skip",
    };
    const next = [...messages, skipMsg];
    setMessages(next);
    setSkipped((n) => n + 1);
    setSkippedPhases((arr) => [...arr, phase]);
    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        kind: "system",
        content: "Question skipped. Moving to the next question…",
      },
    ]);
    await send("skip", next);
  }

  async function performEnd() {
    setConfirmEnd(false);
    if (loading || finished) return;
    await send("end", messages);
  }

  async function handleChip(action: "more" | "harder" | "easier") {
    if (loading) return;
    await send(action, messages);
  }

  function restart() {
    setMessages([]);
    setFinished(false);
    setPhase("intro");
    setDifficulty("intro");
    setAnswered(0);
    setSkipped(0);
    setHintsUsed(0);
    setSkippedPhases([]);
    started.current = false;
    setTimeout(() => {
      started.current = true;
      void send("start", []);
    }, 0);
  }

  const xpEarned = answered * 10 + (finished ? 50 : 0);
  const reachedSkipLimit = remainingSkips <= 0;

  return (
    <div className="mx-auto flex max-w-3xl flex-col" style={{ height: "calc(100vh - 8rem)" }}>
      <header className="flex items-start justify-between gap-3 pb-3">
        <div className="min-w-0">
          <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1">
            <Link to="/results/$id" params={{ id }}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to results
            </Link>
          </Button>
          <h1 className="font-display text-2xl font-bold tracking-tight">AI Interview</h1>
          {role && <p className="mt-0.5 text-sm text-muted-foreground truncate">{role}</p>}
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Badge className="bg-primary-soft text-primary hover:bg-primary-soft capitalize">
            {phase.replace(/_/g, " ")}
          </Badge>
          <Badge variant="secondary" className="capitalize">{difficulty}</Badge>
        </div>
      </header>

      {/* Stats bar */}
      {!finished && (
        <div className="mb-3 rounded-xl border border-border bg-card p-3 shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Question {questionNumber} of {TOTAL_QUESTIONS}</span>
            <span className="capitalize">{mode} mode · {skipsLeftLabel} skips left</span>
          </div>
          <Progress value={progressPct} className="mt-2 h-1.5" />
          <div className="mt-2 flex gap-3 text-xs text-muted-foreground">
            <span>Answered: <strong className="text-foreground">{answered}</strong></span>
            <span>Skipped: <strong className="text-foreground">{skipped}</strong></span>
            <span>Hints: <strong className="text-foreground">{hintsUsed}</strong></span>
          </div>
        </div>
      )}

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-soft)] sm:p-6"
      >
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
              >
                <div className="max-w-[85%] space-y-2">
                  {m.role === "assistant" && (
                    <div className={cn(
                      "flex items-center gap-1.5 text-xs font-medium",
                      m.kind === "hint" ? "text-amber-600" : "text-primary"
                    )}>
                      {m.kind === "hint" ? <Lightbulb className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                      {m.kind === "hint" ? "Hint" : m.kind === "system" ? "System" : "Interviewer"}
                    </div>
                  )}
                  <div
                    className={cn(
                      "whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed",
                      m.role === "user" && m.kind === "skip"
                        ? "bg-muted text-muted-foreground italic"
                        : m.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : m.kind === "hint"
                        ? "bg-amber-50 text-amber-900 border border-amber-200"
                        : m.kind === "system"
                        ? "bg-muted/60 text-muted-foreground text-xs"
                        : "bg-muted text-foreground",
                    )}
                  >
                    {m.content}
                  </div>
                  {m.role === "assistant" && m.suggestions && m.suggestions.length > 0 && i === messages.length - 1 && !finished && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {m.suggestions.map((s, j) => (
                        <button
                          key={j}
                          onClick={() => setInput((prev) => (prev ? prev + " " + s : s))}
                          className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {loading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Thinking…
            </div>
          )}

          {finished && (
            <div className="mt-4 rounded-2xl border border-border bg-gradient-to-br from-primary-soft/40 to-transparent p-5">
              <div className="flex items-center gap-2 text-primary">
                <Trophy className="h-4 w-4" />
                <h3 className="font-display text-lg font-semibold">Interview Completion Report</h3>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="Answered" value={answered} />
                <Stat label="Skipped" value={skipped} />
                <Stat label="Completion" value={`${completionRate}%`} />
                <Stat label="XP earned" value={`+${xpEarned}`} />
              </div>
              {skipInsight && (
                <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 border border-amber-200">
                  💡 {skipInsight}
                </p>
              )}
              <p className="mt-3 text-xs text-muted-foreground">
                Skipped questions are excluded from your average answer, confidence, and communication scores.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Action chips */}
      {!finished && messages.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-3">
          <button
            onClick={() => handleChip("harder")}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground disabled:opacity-50"
          >
            <TrendingUp className="h-3 w-3" /> Harder
          </button>
          <button
            onClick={() => handleChip("easier")}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground disabled:opacity-50"
          >
            <TrendingDown className="h-3 w-3" /> Easier
          </button>
        </div>
      )}

      {/* Composer */}
      <div className="pt-3">
        {finished ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button onClick={restart} variant="outline" className="flex-1">
              <RotateCcw className="mr-2 h-4 w-4" /> Restart interview
            </Button>
            <Button asChild className="flex-1">
              <Link to="/results/$id" params={{ id }}>
                <MessageSquare className="mr-2 h-4 w-4" /> Back to results
              </Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSubmit();
                }
              }}
              placeholder="Type your answer… (Shift+Enter for newline)"
              rows={2}
              className="min-h-[56px] resize-none"
              disabled={loading}
            />
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleSubmit} disabled={loading || !input.trim()} className="flex-1 min-w-[140px]">
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                Submit Answer
              </Button>
              <Button
                onClick={handleHint}
                disabled={loading}
                variant="outline"
                className="border-amber-300 text-amber-700 hover:bg-amber-50 hover:text-amber-800"
              >
                <Lightbulb className="mr-2 h-4 w-4" /> I Need a Hint
              </Button>
              <Button
                onClick={() => setConfirmSkip(true)}
                disabled={loading || reachedSkipLimit}
                variant="outline"
              >
                <SkipForward className="mr-2 h-4 w-4" />
                Skip Question
              </Button>
              <Button
                onClick={() => setConfirmEnd(true)}
                disabled={loading}
                variant="ghost"
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <StopCircle className="mr-2 h-4 w-4" /> End Interview
              </Button>
            </div>
            {reachedSkipLimit && (
              <p className="text-xs text-destructive">Skip limit reached for this interview.</p>
            )}
          </div>
        )}
      </div>

      {/* Skip confirmation */}
      <AlertDialog open={confirmSkip} onOpenChange={setConfirmSkip}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Skip this question?</AlertDialogTitle>
            <AlertDialogDescription>
              You can continue the interview, but skipped questions may impact your final readiness score.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={performSkip}>Continue Skip</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* End confirmation */}
      <AlertDialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End interview now?</AlertDialogTitle>
            <AlertDialogDescription>
              You'll get a wrap-up summary based on what you've answered so far.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <AlertDialogAction onClick={performEnd}>End interview</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-card border border-border px-3 py-2">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="font-display text-xl font-bold">{value}</p>
    </div>
  );
}
