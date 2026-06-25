import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Loader2,
  Mic,
  ArrowRight,
  RotateCcw,
  Wand2,
  Copy,
  Check,
  Trophy,
  Target,
  ChevronRight,
  Play,
  Award,
  Lightbulb,
  SkipForward,
  StopCircle,
  Upload,
  FileText,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  awardInterviewXp,
  evaluateInterviewAnswer,
  generateInterviewQuestion,
  generateInterviewReport,
  getLatestResumeContext,
  improveInterviewAnswer,
  type Evaluation,
  type InterviewReport,
  type InterviewResumeContext,
} from "@/lib/interview-sim.functions";

export const Route = createFileRoute("/_authenticated/interview/")({
  head: () => ({ meta: [{ title: "Interview Simulator — InternIQ" }] }),
  component: InterviewSimPage,
});


const ROLES = [
  "Software Engineer",
  "Data Analyst",
  "Data Scientist",
  "Product Manager",
  "Marketing",
  "Finance",
  "Consulting",
  "Custom Role",
] as const;
type RoleOpt = (typeof ROLES)[number];
type Difficulty = "Easy" | "Medium" | "Hard";

type Phase = "setup" | "session" | "report";
type Turn = {
  question: string;
  answer: string;
  evaluation: Evaluation;
  skipped?: boolean;
};


const TOTAL_QUESTIONS = 5;

type ResumeChoice = "none" | "existing" | "fresh";
type ExistingResume = { id: string; createdAt: string; filename: string | null; context: InterviewResumeContext };
// Category rotation across a 5-question interview
const CATEGORY_PLAN: ("resume" | "role" | "behavioral" | "gap")[] = [
  "resume",
  "role",
  "resume",
  "behavioral",
  "gap",
];

function InterviewSimPage() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [role, setRole] = useState<RoleOpt>("Software Engineer");
  const [customRole, setCustomRole] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");

  // Resume personalization
  const [existing, setExisting] = useState<ExistingResume | null>(null);
  const [loadingExisting, setLoadingExisting] = useState(true);
  const [resumeChoice, setResumeChoice] = useState<ResumeChoice>("none");
  const [freshResumeText, setFreshResumeText] = useState("");
  const [freshResumeName, setFreshResumeName] = useState<string | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [report, setReport] = useState<InterviewReport | null>(null);

  const [loadingQ, setLoadingQ] = useState(false);
  const [loadingEval, setLoadingEval] = useState(false);
  const [loadingImprove, setLoadingImprove] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);
  const [copied, setCopied] = useState(false);

  // Skip / Hint / End state
  const [skippedCount, setSkippedCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [loadingHint, setLoadingHint] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);

  const SKIP_LIMITS: Record<Difficulty, number> = { Easy: Infinity, Medium: 3, Hard: 2 };
  const skipLimit = SKIP_LIMITS[difficulty];
  const remainingSkips = skipLimit === Infinity ? Infinity : Math.max(0, skipLimit - skippedCount);
  const skipsLeftLabel = skipLimit === Infinity ? "∞" : String(remainingSkips);
  const reachedSkipLimit = remainingSkips <= 0;

  const genQ = useServerFn(generateInterviewQuestion);
  const evalA = useServerFn(evaluateInterviewAnswer);
  const improve = useServerFn(improveInterviewAnswer);
  const buildReport = useServerFn(generateInterviewReport);
  const awardXp = useServerFn(awardInterviewXp);
  const fetchExisting = useServerFn(getLatestResumeContext);

  // Load most-recent resume analysis on mount
  useEffect(() => {
    let cancelled = false;
    fetchExisting()
      .then((r) => {
        if (cancelled) return;
        if (r) {
          setExisting(r);
          setResumeChoice("existing");
        }
      })
      .catch(() => undefined)
      .finally(() => !cancelled && setLoadingExisting(false));
    return () => {
      cancelled = true;
    };
  }, [fetchExisting]);

  const effectiveRole = role === "Custom Role" ? customRole.trim() || "Generalist" : role;
  const completed = turns.length;
  const answeredCount = turns.filter((t) => !(t as Turn & { skipped?: boolean }).skipped).length;
  const progressPct = Math.round((completed / TOTAL_QUESTIONS) * 100);
  const sessionAvg = useMemo(
    () =>
      answeredCount === 0
        ? 0
        : Math.round(
            turns
              .filter((t) => !(t as Turn & { skipped?: boolean }).skipped)
              .reduce((s, t) => s + t.evaluation.overallScore, 0) / answeredCount,
          ),
    [turns, answeredCount],
  );
  const sessionXp = answeredCount * 10 + turns.filter((t) => t.evaluation.overallScore > 80).length * 5;

  const activeResume: InterviewResumeContext | undefined = useMemo(() => {
    if (resumeChoice === "existing" && existing) return existing.context;
    if (resumeChoice === "fresh" && freshResumeText.trim().length > 50) {
      return { rawText: freshResumeText.trim().slice(0, 8000) };
    }
    return undefined;
  }, [resumeChoice, existing, freshResumeText]);

  const customRoleTrim = customRole.trim();
  const customRoleValid = role !== "Custom Role" || (customRoleTrim.length >= 3 && customRoleTrim.length <= 100);
  const canStart = customRoleValid && !uploadingResume && !loadingQ;

  async function nextQuestion(previousQuestions: string[], turnIndex: number) {
    setLoadingQ(true);
    setEvaluation(null);
    setAnswer("");
    setHint(null);
    try {
      const category = activeResume ? CATEGORY_PLAN[turnIndex % CATEGORY_PLAN.length] : "auto";
      const r = await genQ({
        data: {
          role,
          customRole: role === "Custom Role" ? customRole.trim() : undefined,
          difficulty,
          previousQuestions: previousQuestions.slice(-10),
          resume: activeResume,
          category,
        },
      });
      setQuestion(r.question);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't load a question.");
    } finally {
      setLoadingQ(false);
    }
  }

  async function startInterview() {
    if (!customRoleValid) {
      toast.error("Custom role must be 3-100 characters.");
      return;
    }
    setTurns([]);
    setReport(null);
    setPhase("session");
    await nextQuestion([], 0);
  }

  async function handleFreshUpload(file: File) {
    const ok = ["application/pdf", "image/png", "image/jpeg"].includes(file.type) || /\.(pdf|png|jpe?g)$/i.test(file.name);
    if (!ok) {
      toast.error("Upload a PDF, PNG, or JPG.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Max file size is 8 MB.");
      return;
    }
    setUploadingResume(true);
    try {
      const { extractResumeText } = await import("@/lib/resume-extract-browser");
      const text = await extractResumeText(file);
      if (text.trim().length < 100) {
        toast.error("Couldn't read enough text from this file.");
        return;
      }
      setFreshResumeText(text);
      setFreshResumeName(file.name);
      setResumeChoice("fresh");
      toast.success("Resume loaded for this interview");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't read this file.");
    } finally {
      setUploadingResume(false);
    }
  }

  async function submitAnswer() {
    if (answer.trim().length < 5) {
      toast.error("Please write a longer answer.");
      return;
    }
    setLoadingEval(true);
    try {
      const res = await evalA({
        data: { question, answer: answer.trim(), role: effectiveRole },
      });
      setEvaluation(res);
      // Award XP in background, ignore failures
      awardXp({ data: { reason: "answer" } }).catch(() => undefined);
      if (res.overallScore > 80) {
        awardXp({ data: { reason: "high_score" } }).catch(() => undefined);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Evaluation failed.");
    } finally {
      setLoadingEval(false);
    }
  }

  async function onImprove() {
    setLoadingImprove(true);
    try {
      const res = await improve({ data: { question, answer: answer.trim() || "(no answer yet)" } });
      setAnswer(res.improvedAnswer);
      toast.success("Answer improved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't improve answer.");
    } finally {
      setLoadingImprove(false);
    }
  }

  async function onNext() {
    if (!evaluation) return;
    const nextTurns: Turn[] = [...turns, { question, answer: answer.trim(), evaluation }];
    setTurns(nextTurns);

    if (nextTurns.length >= TOTAL_QUESTIONS) {
      setLoadingReport(true);
      try {
        const r = await buildReport({
          data: {
            role: effectiveRole,
            difficulty,
            turns: nextTurns.map((t) => ({
              question: t.question,
              answer: t.answer,
              overallScore: t.evaluation.overallScore,
            })),
          },
        });
        setReport(r);
        awardXp({ data: { reason: "complete" } }).catch(() => undefined);
        setPhase("report");
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Couldn't generate report.");
      } finally {
        setLoadingReport(false);
      }
    } else {
      await nextQuestion(nextTurns.map((t) => t.question), nextTurns.length);
    }
  }

  function resetAll() {
    setPhase("setup");
    setQuestion("");
    setAnswer("");
    setEvaluation(null);
    setTurns([]);
    setReport(null);
    setSkippedCount(0);
    setHintsUsed(0);
    setHint(null);
  }

  async function copyIdeal() {
    if (!evaluation?.idealAnswer) return;
    try {
      await navigator.clipboard.writeText(evaluation.idealAnswer);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy");
    }
  }

  async function handleHint() {
    if (loadingHint || loadingQ || !question) return;
    setLoadingHint(true);
    setHintsUsed((n) => n + 1);
    try {
      const res = await improve({
        data: { question, answer: "(give me a short hint to approach this question, do not write a full answer)" },
      });
      // Reuse improve fn; trim to a hint-style snippet
      const tip = res.improvedAnswer.split(/\n\n/)[0].slice(0, 320);
      setHint(tip || "Try the STAR framework: Situation → Task → Action → Result. Be specific and quantify impact.");
    } catch {
      setHint("Try the STAR framework: Situation → Task → Action → Result. Lead with a concrete example, then quantify your impact.");
    } finally {
      setLoadingHint(false);
    }
  }

  async function performSkip() {
    setConfirmSkip(false);
    if (reachedSkipLimit) {
      toast.error(`Skip limit reached for ${difficulty} mode.`);
      return;
    }
    const emptyEval: Evaluation = {
      overallScore: 0,
      confidence: 0,
      clarity: 0,
      relevance: 0,
      communication: 0,
      structure: 0,
      strengths: [],
      weaknesses: [],
      suggestions: [],
      idealAnswer: "",
    };
    const nextTurns: Turn[] = [
      ...turns,
      { question, answer: "(skipped)", evaluation: emptyEval, skipped: true },
    ];
    setTurns(nextTurns);
    setSkippedCount((n) => n + 1);
    setHint(null);
    if (nextTurns.length >= TOTAL_QUESTIONS) {
      await finalizeReport(nextTurns);
    } else {
      await nextQuestion(nextTurns.map((t) => t.question), nextTurns.length);
    }
  }

  async function performEnd() {
    setConfirmEnd(false);
    if (turns.length === 0) {
      resetAll();
      return;
    }
    await finalizeReport(turns);
  }

  async function finalizeReport(currentTurns: Turn[]) {
    setLoadingReport(true);
    try {
      const r = await buildReport({
        data: {
          role: effectiveRole,
          difficulty,
          turns: currentTurns
            .filter((t) => !t.skipped)
            .map((t) => ({
              question: t.question,
              answer: t.answer,
              overallScore: t.evaluation.overallScore,
            })),
        },
      });
      setReport(r);
      awardXp({ data: { reason: "complete" } }).catch(() => undefined);
      setPhase("report");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't generate report.");
    } finally {
      setLoadingReport(false);
    }
  }


  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Mic className="h-3.5 w-3.5" /> Premium AI Interview
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Interview Simulator
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Practice realistic interview questions and get instant, granular feedback.
        </p>
      </header>

      <AnimatePresence mode="wait">
        {phase === "setup" && (
          <SetupCard
            key="setup"
            role={role}
            setRole={setRole}
            customRole={customRole}
            setCustomRole={setCustomRole}
            difficulty={difficulty}
            setDifficulty={setDifficulty}
            onStart={startInterview}
            existing={existing}
            loadingExisting={loadingExisting}
            resumeChoice={resumeChoice}
            setResumeChoice={setResumeChoice}
            uploadingResume={uploadingResume}
            onUploadResume={handleFreshUpload}
            freshResumeName={freshResumeName}
            customRoleValid={customRoleValid}
            canStart={canStart}
          />
        )}

        {phase === "session" && (
          <motion.div
            key="session"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <ProgressBar completed={completed} avg={sessionAvg} pct={progressPct} />

            {/* Live stats bar */}
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-border/70 bg-card/80 p-3 text-xs sm:grid-cols-5">
              <Stat label="Answered" value={answeredCount} />
              <Stat label="Skipped" value={skippedCount} />
              <Stat label="Hints" value={hintsUsed} />
              <Stat label="Skips left" value={skipsLeftLabel} />
              <Stat label="Session XP" value={`+${sessionXp}`} />
            </div>

            <GlassCard className="mt-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Question {completed + 1} of {TOTAL_QUESTIONS}
                </div>
                <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {difficulty}
                </span>
              </div>
              {loadingQ ? (
                <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Generating question…
                </div>
              ) : (
                <p className="mt-3 font-display text-lg font-semibold leading-snug">{question}</p>
              )}

              {hint && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
                    <Lightbulb className="h-3.5 w-3.5" /> Hint
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed">{hint}</p>
                </div>
              )}

              <div className="mt-5 space-y-2">
                <Label htmlFor="answer">Your answer</Label>
                <Textarea
                  id="answer"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer here…"
                  className="min-h-40 resize-y"
                  disabled={!!evaluation || loadingQ}
                />
              </div>

              {!evaluation ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button onClick={() => void submitAnswer()} disabled={loadingEval || loadingQ}>
                    {loadingEval ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                    Submit Answer
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => void handleHint()}
                    disabled={loadingHint || loadingQ}
                    className="border-amber-300 text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                  >
                    {loadingHint ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Lightbulb className="mr-2 h-4 w-4" />}
                    I Need a Hint
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setConfirmSkip(true)}
                    disabled={loadingEval || loadingQ || reachedSkipLimit}
                  >
                    <SkipForward className="mr-2 h-4 w-4" /> Skip Question
                  </Button>
                  <Button variant="outline" onClick={() => void onImprove()} disabled={loadingImprove || loadingQ || answer.trim().length < 3}>
                    {loadingImprove ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                    Improve My Answer
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => setConfirmEnd(true)}
                    disabled={loadingEval || loadingQ || loadingReport}
                    className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <StopCircle className="mr-2 h-4 w-4" /> End Interview
                  </Button>
                </div>
              ) : (
                <EvaluationPanel
                  evaluation={evaluation}
                  onCopy={copyIdeal}
                  copied={copied}
                  onNext={() => void onNext()}
                  loading={loadingReport}
                  isLast={completed + 1 >= TOTAL_QUESTIONS}
                />
              )}
              {reachedSkipLimit && !evaluation && (
                <p className="mt-2 text-xs text-destructive">Skip limit reached for {difficulty} mode.</p>
              )}
            </GlassCard>
          </motion.div>
        )}

        {phase === "report" && report && (
          <ReportCard key="report" report={report} onRestart={resetAll} />
        )}
      </AnimatePresence>

      {/* Skip confirmation */}
      <AlertDialog open={confirmSkip} onOpenChange={setConfirmSkip}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Skip this question?</AlertDialogTitle>
            <AlertDialogDescription>
              You can continue the interview, but skipped questions are excluded from your average score and may impact your final readiness.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void performSkip()}>Skip question</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* End confirmation */}
      <AlertDialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End interview now?</AlertDialogTitle>
            <AlertDialogDescription>
              We'll build your final report from the questions you've answered so far.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <AlertDialogAction onClick={() => void performEnd()}>End interview</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-border bg-background/60 px-3 py-2">
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-base font-bold tabular-nums">{value}</p>
    </div>
  );
}


// ====================== Sub-components ======================

function GlassCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={
        "rounded-2xl border border-border/70 bg-card/80 p-6 shadow-[var(--shadow-soft)] backdrop-blur " +
        (className ?? "")
      }
    >
      {children}
    </div>
  );
}

function SetupCard({
  role,
  setRole,
  customRole,
  setCustomRole,
  difficulty,
  setDifficulty,
  onStart,
  existing,
  loadingExisting,
  resumeChoice,
  setResumeChoice,
  uploadingResume,
  onUploadResume,
  freshResumeName,
  customRoleValid,
  canStart,
}: {
  role: RoleOpt;
  setRole: (r: RoleOpt) => void;
  customRole: string;
  setCustomRole: (s: string) => void;
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  onStart: () => void;
  existing: ExistingResume | null;
  loadingExisting: boolean;
  resumeChoice: ResumeChoice;
  setResumeChoice: (c: ResumeChoice) => void;
  uploadingResume: boolean;
  onUploadResume: (f: File) => void;
  freshResumeName: string | null;
  customRoleValid: boolean;
  canStart: boolean;
}) {
  const personalized = (resumeChoice === "existing" && !!existing) || (resumeChoice === "fresh" && !!freshResumeName);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
    >
      <GlassCard>
        <h2 className="font-display text-lg font-semibold">Set up your interview</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a role, add your resume, and we&apos;ll tailor each question to your background.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as RoleOpt)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Difficulty</Label>
            <Select value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Easy">Easy</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {role === "Custom Role" && (
          <div className="mt-4 space-y-2">
            <Label htmlFor="customRole">Custom role title</Label>
            <Input
              id="customRole"
              value={customRole}
              onChange={(e) => setCustomRole(e.target.value.slice(0, 100))}
              placeholder="e.g. ML Engineer Intern, AI Product Manager, Data Analyst, Investment Banking Analyst, Management Consultant, Frontend Developer"
              maxLength={100}
              minLength={3}
              aria-invalid={!customRoleValid}
            />
            <p className={"text-xs " + (customRoleValid ? "text-muted-foreground" : "text-destructive")}>
              {customRole.trim().length}/100 · minimum 3 characters
            </p>
          </div>
        )}

        {/* Resume personalization */}
        <div className="mt-6 rounded-xl border border-border bg-muted/30 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-sm font-semibold">Personalize Your Interview <span className="text-xs font-normal text-muted-foreground">(Recommended)</span></p>
              <p className="mt-1 text-xs text-muted-foreground">
                Upload your resume to generate questions based on your projects, skills, education, internships, and skill gaps.
              </p>
              <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                <li>✓ Projects</li>
                <li>✓ Skills</li>
                <li>✓ Education</li>
                <li>✓ Internships</li>
                <li>✓ ATS Weaknesses</li>
                <li>✓ Missing Skills</li>
              </ul>
            </div>
          </div>

          {loadingExisting ? (
            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking for an existing resume…
            </div>
          ) : existing ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-lg border border-success/40 bg-success/5 p-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-success">
                  <CheckCircle2 className="h-4 w-4" /> Resume Found
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Last analyzed: {new Date(existing.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
                  {existing.filename ? ` · ${existing.filename}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant={resumeChoice === "existing" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setResumeChoice("existing")}
                >
                  <FileText className="mr-2 h-4 w-4" /> Use Existing Resume
                </Button>
                <label>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadResume(f);
                      e.currentTarget.value = "";
                    }}
                  />
                  <Button type="button" variant="outline" size="sm" asChild>
                    <span>
                      {uploadingResume ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                      Upload New Resume
                    </span>
                  </Button>
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setResumeChoice("none")}
                  className="text-muted-foreground"
                >
                  Skip
                </Button>
              </div>
              {resumeChoice === "fresh" && freshResumeName && (
                <p className="text-xs text-success">Using: {freshResumeName}</p>
              )}
              <p className="text-[11px] text-muted-foreground">
                Want a full re-analysis? <Link to="/analyze" className="text-primary underline-offset-2 hover:underline">Open Resume Analyzer</Link>
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              <label className="block">
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadResume(f);
                    e.currentTarget.value = "";
                  }}
                />
                <Button type="button" variant="outline" asChild>
                  <span>
                    {uploadingResume ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                    Upload Resume
                  </span>
                </Button>
              </label>
              <p className="text-[11px] text-muted-foreground">Supported: PDF, JPG, PNG · max 8 MB</p>
              {freshResumeName && (
                <p className="text-xs text-success">Using: {freshResumeName}</p>
              )}
            </div>
          )}
        </div>

        <Button
          size="lg"
          className="mt-6 h-12 w-full text-base shadow-[var(--shadow-elegant)]"
          onClick={onStart}
          disabled={!canStart}
        >
          <Play className="mr-2 h-4 w-4" />
          {personalized ? "Start Personalized Interview" : "Start Interview"}
        </Button>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          {personalized
            ? "Questions will use your resume, projects, skills, target role, and industry expectations."
            : "Add a resume above to get questions tailored to your background."}
        </p>
      </GlassCard>
    </motion.div>
  );
}

function ProgressBar({ completed, avg, pct }: { completed: number; avg: number; pct: number }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card/80 p-4 backdrop-blur">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-muted-foreground">
          {completed} / {TOTAL_QUESTIONS} questions
        </span>
        <span className="font-semibold tabular-nums">
          Avg {avg || 0}/100
        </span>
      </div>
      <Progress value={pct} className="mt-2 h-2" />
    </div>
  );
}

function EvaluationPanel({
  evaluation,
  onCopy,
  copied,
  onNext,
  loading,
  isLast,
}: {
  evaluation: Evaluation;
  onCopy: () => void;
  copied: boolean;
  onNext: () => void;
  loading: boolean;
  isLast: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-5 space-y-5 rounded-xl border border-border bg-muted/30 p-5"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Overall Score
          </p>
          <p className="mt-1 font-display text-3xl font-bold tracking-tight">
            {evaluation.overallScore}
            <span className="text-base font-medium text-muted-foreground">/100</span>
          </p>
        </div>
        <ScoreRing value={evaluation.overallScore} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Metric label="Confidence" value={evaluation.confidence} />
        <Metric label="Clarity" value={evaluation.clarity} />
        <Metric label="Relevance" value={evaluation.relevance} />
        <Metric label="Communication" value={evaluation.communication} />
        <Metric label="Structure" value={evaluation.structure} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <BulletList title="Strengths" tone="success" items={evaluation.strengths} />
        <BulletList title="Weaknesses" tone="warning" items={evaluation.weaknesses} />
      </div>

      {evaluation.suggestions.length > 0 && (
        <BulletList title="Suggestions" tone="primary" items={evaluation.suggestions} />
      )}

      {evaluation.idealAnswer && (
        <div className="rounded-xl border border-border bg-card/80 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Ideal Answer
            </p>
            <Button variant="ghost" size="sm" onClick={onCopy}>
              {copied ? <Check className="mr-1 h-3.5 w-3.5" /> : <Copy className="mr-1 h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {evaluation.idealAnswer}
          </p>
        </div>
      )}

      <Button onClick={onNext} disabled={loading} className="w-full">
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ArrowRight className="mr-2 h-4 w-4" />}
        {isLast ? (loading ? "Building report…" : "Finish & view report") : "Next question"}
      </Button>
    </motion.div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-background/60 p-3">
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-bold tabular-nums">{value}</p>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-secondary"
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

function BulletList({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "success" | "warning" | "primary";
}) {
  const toneClass =
    tone === "success" ? "text-success" : tone === "warning" ? "text-warning" : "text-primary";
  if (!items.length) return null;
  return (
    <div>
      <p className={"text-xs font-semibold uppercase tracking-wider " + toneClass}>{title}</p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2">
            <ChevronRight className={"h-4 w-4 shrink-0 " + toneClass} />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ScoreRing({ value }: { value: number }) {
  const pct = Math.min(100, Math.max(0, value));
  const bg = `conic-gradient(hsl(var(--primary)) ${pct}%, hsl(var(--muted)) 0)`;
  return (
    <div
      className="grid h-16 w-16 place-items-center rounded-full"
      style={{ background: bg }}
      aria-label={`Score ${pct} of 100`}
    >
      <div className="grid h-12 w-12 place-items-center rounded-full bg-card text-sm font-bold tabular-nums">
        {pct}
      </div>
    </div>
  );
}

function ReportCard({ report, onRestart }: { report: InterviewReport; onRestart: () => void }) {
  return (
    <motion.div
      key="report"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="space-y-4"
    >
      <GlassCard>
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <Trophy className="h-3.5 w-3.5" /> Interview Report
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight">
              Overall {report.overallScore}/100
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{report.summary}</p>
          </div>
          <ScoreRing value={report.overallScore} />
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <ReadinessTile label="Interview Readiness" value={report.readiness} icon={Target} />
          <ReadinessTile label="Overall Score" value={report.overallScore} icon={Award} />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <BulletList title="Top Strengths" tone="success" items={report.topStrengths} />
          <BulletList title="Improvement Areas" tone="warning" items={report.improvementAreas} />
        </div>

        {report.resources.length > 0 && (
          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Recommended Resources</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {report.resources.map((r, i) => (
                <li key={i}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {r.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        <Button size="lg" className="mt-6 w-full" onClick={onRestart}>
          <RotateCcw className="mr-2 h-4 w-4" /> Practice again
        </Button>
      </GlassCard>
    </motion.div>
  );
}

function ReadinessTile({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-xl border border-border bg-background/60 p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <p className="mt-2 font-display text-2xl font-bold tabular-nums">{value}%</p>
      <Progress value={value} className="mt-2 h-1.5" />
    </div>
  );
}
