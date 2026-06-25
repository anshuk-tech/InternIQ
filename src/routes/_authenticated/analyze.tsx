import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  FileText,
  Loader2,
  Sparkles,
  CheckCircle2,
  X,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  FileX2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { analyzeResume } from "@/lib/analysis.functions";
import { classifyResumeContent } from "@/lib/resume-validation.functions";
import { meaningfulWordCount, resumeIndicatorHits } from "@/lib/resume-extract-browser";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/analyze")({
  head: () => ({ meta: [{ title: "New Analysis — InternIQ" }] }),
  component: AnalyzePage,
});

type Stage =
  | "idle"
  | "understanding"
  | "matching"
  | "building"
  | "done";

const STAGE_LABELS: Record<Exclude<Stage, "idle">, string> = {
  understanding: "Understanding your resume",
  matching: "Matching against the role",
  building: "Building your roadmap",
  done: "Wrapping up",
};

const STAGE_DURATIONS: Record<Exclude<Stage, "idle" | "done">, number> = {
  understanding: 8000,
  matching: 9000,
  building: 8000,
};

function AnalyzePage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [file, setFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");

  const [uploadPct, setUploadPct] = useState(0);
  const [uploading, setUploading] = useState(false);

  const [roleTitle, setRoleTitle] = useState("");
  const [jd, setJd] = useState("");

  const [running, setRunning] = useState(false);
  const [stage, setStage] = useState<Stage>("idle");

  type ValidationError =
    | { kind: "unsupported" }
    | { kind: "not_resume" }
    | { kind: "insufficient" }
    | { kind: "read_failed"; message: string };
  const [validationError, setValidationError] = useState<ValidationError | null>(null);

  const analyzeFn = useServerFn(analyzeResume);
  const classifyFn = useServerFn(classifyResumeContent);

  function resetUpload() {
    setFile(null);
    setResumeText("");
    setUploadPct(0);
    setUploading(false);
  }

  async function handleFile(f: File) {
    setValidationError(null);

    const ok = ["application/pdf", "image/png", "image/jpeg"].includes(f.type) || /\.(pdf|png|jpe?g)$/i.test(f.name);
    if (!ok) {
      setValidationError({ kind: "unsupported" });
      return;
    }
    if (f.size > 8 * 1024 * 1024) {
      toast.error("Max file size is 8 MB.");
      return;
    }

    setFile(f);
    setUploading(true);
    setUploadPct(0);

    // Simulated smooth upload progress while we extract text locally
    let pct = 0;
    const tick = setInterval(() => {
      pct = Math.min(90, pct + Math.random() * 14 + 4);
      setUploadPct(Math.round(pct));
    }, 180);

    try {
      const { extractResumeText } = await import("@/lib/resume-extract-browser");
      const text = await extractResumeText(f);
      clearInterval(tick);

      // Rule D: insufficient content
      if (meaningfulWordCount(text) < 50) {
        resetUpload();
        setValidationError({ kind: "insufficient" });
        return;
      }

      // Rule C: resume classification (heuristic first, then AI confirms when heuristic is weak)
      const hits = resumeIndicatorHits(text);
      let isResume = hits >= 3;
      if (!isResume) {
        try {
          const r = await classifyFn({ data: { text } });
          isResume = r.isResume;
        } catch {
          // fail open
          isResume = true;
        }
      }
      if (!isResume) {
        resetUpload();
        setValidationError({ kind: "not_resume" });
        return;
      }

      setResumeText(text);
      setUploadPct(100);
      setTimeout(() => setUploading(false), 350);
    } catch (e) {
      clearInterval(tick);
      resetUpload();
      setValidationError({
        kind: "read_failed",
        message: e instanceof Error ? e.message : "Couldn't read this file.",
      });
    }
  }


  async function runAnalysis() {
    if (!file || resumeText.length < 50) return toast.error("Please upload a resume first.");

    setRunning(true);
    setStage("understanding");

    // Smooth synced stage ticker
    const order: Exclude<Stage, "idle" | "done">[] = ["understanding", "matching", "building"];
    let i = 0;
    const advance = () => {
      i += 1;
      if (i < order.length) {
        setStage(order[i]);
        timer = setTimeout(advance, STAGE_DURATIONS[order[i]]);
      }
    };
    let timer = setTimeout(advance, STAGE_DURATIONS[order[0]]);

    let filePath: string | null = null;
    try {
      const { data: user } = await supabase.auth.getUser();
      const uid = user.user?.id;
      if (uid) {
        const ext = file.name.split(".").pop() ?? "pdf";
        const key = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabase.storage.from("resumes").upload(key, file, {
          upsert: false,
          contentType: file.type || "application/pdf",
        });
        if (!error) filePath = key;
      }

      const result = await analyzeFn({
        data: {
          resume_text: resumeText,
          resume_filename: file.name,
          resume_file_path: filePath ?? undefined,
          jd_text: jd.trim(),
          role_title: roleTitle.trim(),
        },
      });

      clearTimeout(timer);
      setStage("done");
      await wait(400);
      navigate({ to: "/results/$id", params: { id: result.id } });
    } catch (e) {
      clearTimeout(timer);
      setRunning(false);
      setStage("idle");
      toast.error(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    }
  }

  const canNextFromUpload = !!file && resumeText.length >= 50 && !uploading;

  return (
    <div className="mx-auto max-w-2xl">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">New analysis</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Three quick steps — upload, target role, and analyze.
        </p>
      </header>

      <Stepper step={step} />

      <div className="relative mt-6 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          {step === 1 && (
            <motion.section
              key="step1"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]"
            >
              <SectionHeader n={1} title="Upload your resume" />
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleFile(f);
                }}
              />

              {file ? (
                <div className="mt-4 rounded-xl border border-border bg-muted/40 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{file.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(file.size / 1024).toFixed(0)} KB
                          {uploading ? " · Reading…" : " · Ready"}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={uploading}
                      onClick={() => { setFile(null); setResumeText(""); setUploadPct(0); }}
                      aria-label="Remove file"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-secondary"
                      initial={false}
                      animate={{ width: `${uploadPct}%` }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                    />
                  </div>
                  <p className="mt-2 text-right text-xs text-muted-foreground">{uploadPct}%</p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) void handleFile(f);
                  }}
                  className="mt-4 grid w-full place-items-center rounded-xl border-2 border-dashed border-border bg-muted/30 p-10 text-center transition hover:border-primary/40 hover:bg-primary-soft/40"
                >
                  <div className="grid h-12 w-12 place-items-center rounded-full bg-primary-soft text-primary">
                    <Upload className="h-5 w-5" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">Click or drop your resume</p>
                  <p className="mt-1 text-xs text-muted-foreground">PDF, JPG, or PNG · up to 8 MB</p>
                </button>
              )}

              {validationError && (
                <ValidationErrorCard
                  error={validationError}
                  onRetry={() => {
                    setValidationError(null);
                    fileInputRef.current?.click();
                  }}
                />
              )}

              <NavRow
                onNext={() => setStep(2)}
                nextDisabled={!canNextFromUpload}
                nextLabel="Continue"
              />
            </motion.section>
          )}

          {step === 2 && (
            <motion.section
              key="step2"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]"
            >
              <SectionHeader n={2} title="Target role" subtitle="Just a job title is enough. Description is optional." />

              <div className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="role">Job title</Label>
                  <Input
                    id="role"
                    placeholder="e.g. Frontend Engineer Intern"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="jd" className="flex items-center gap-2">
                    Job description
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      Optional
                    </span>
                  </Label>
                  <Textarea
                    id="jd"
                    value={jd}
                    onChange={(e) => setJd(e.target.value)}
                    placeholder="Paste the JD here if you have one. Leave empty to analyze against the title only."
                    className="min-h-40 resize-y"
                  />
                </div>
              </div>

              <NavRow
                onBack={() => setStep(1)}
                onNext={() => setStep(3)}
                nextDisabled={roleTitle.trim().length < 2 && jd.trim().length < 30}
                nextLabel="Continue"
              />
            </motion.section>
          )}

          {step === 3 && (
            <motion.section
              key="step3"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)]"
            >
              <SectionHeader n={3} title="Analyze" subtitle="We'll score your resume and build a roadmap in about 25 seconds." />

              <div className="mt-5 space-y-3 rounded-xl border border-border bg-muted/30 p-4 text-sm">
                <Row label="Resume" value={file?.name ?? "—"} />
                <Row label="Role" value={roleTitle.trim() || "Auto-detect from resume"} />
                <Row label="JD provided" value={jd.trim().length >= 30 ? "Yes" : "No"} />
              </div>

              <Button
                size="lg"
                className="mt-5 h-12 w-full text-base shadow-[var(--shadow-elegant)]"
                disabled={running}
                onClick={() => void runAnalysis()}
              >
                {running ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                {running ? "Analyzing…" : "Start analysis"}
              </Button>

              {!running && (
                <NavRow onBack={() => setStep(2)} />
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {running && <AnalysisLoader stage={stage} />}
      </AnimatePresence>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="truncate text-right font-medium">{value}</span>
    </div>
  );
}

function SectionHeader({ n, title, subtitle }: { n: number; title: string; subtitle?: string }) {
  return (
    <header className="flex items-start gap-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
        {n}
      </span>
      <div>
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
    </header>
  );
}

function NavRow({
  onBack,
  onNext,
  nextDisabled,
  nextLabel = "Next",
}: {
  onBack?: () => void;
  onNext?: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
}) {
  return (
    <div className="mt-6 flex items-center justify-between">
      {onBack ? (
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
        </Button>
      ) : <span />}
      {onNext && (
        <Button onClick={onNext} disabled={nextDisabled}>
          {nextLabel} <ArrowRight className="ml-1.5 h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

function Stepper({ step }: { step: 1 | 2 | 3 }) {
  const labels = ["Upload", "Role", "Analyze"];
  return (
    <div className="mt-6">
      <div className="flex items-center gap-2">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-all duration-300",
              i <= step ? "bg-primary" : "bg-muted",
            )}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {labels.map((l, i) => (
          <span key={l} className={cn(i + 1 === step && "text-foreground")}>{l}</span>
        ))}
      </div>
    </div>
  );
}

function AnalysisLoader({ stage }: { stage: Stage }) {
  const order: Stage[] = ["understanding", "matching", "building", "done"];
  const idx = Math.max(0, order.indexOf(stage));

  const activeKey = stage === "idle" ? "understanding" : stage;
  const stageDuration = stage === "done" ? 600 : STAGE_DURATIONS[activeKey as Exclude<Stage, "idle" | "done">];

  // Per-stage progress 0->100 over its duration
  const [pct, setPct] = useState(0);
  useEffect(() => {
    setPct(0);
    const start = performance.now();
    let raf = 0;
    const loop = (t: number) => {
      const p = Math.min(100, ((t - start) / stageDuration) * 100);
      setPct(p);
      if (p < 100) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [stage, stageDuration]);

  const overall = stage === "done" ? 100 : Math.min(99, Math.round(((idx + pct / 100) / 3) * 100));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 grid place-items-center bg-background/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ y: 16, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        className="w-[min(440px,92vw)] rounded-2xl border border-border bg-card p-7 shadow-[var(--shadow-glow)]"
      >
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary-soft text-primary">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-semibold">Working on it</p>
            <p className="truncate text-xs text-muted-foreground">
              {stage === "done" ? "Almost done" : STAGE_LABELS[activeKey]}
            </p>
          </div>
          <div className="ml-auto text-sm font-semibold tabular-nums">{overall}%</div>
        </div>

        <div className="mt-5 h-2 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-primary to-secondary"
            animate={{ width: `${overall}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        <ul className="mt-5 space-y-2 text-sm">
          {(["understanding", "matching", "building"] as const).map((s, i) => {
            const done = i < idx || stage === "done";
            const active = i === idx && stage !== "done";
            return (
              <li
                key={s}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors",
                  active && "bg-primary-soft/60",
                )}
              >
                {done ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : active ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                ) : (
                  <span className="grid h-4 w-4 place-items-center">
                    <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
                  </span>
                )}
                <span className={cn(
                  "text-sm",
                  done ? "text-foreground" : active ? "font-medium text-foreground" : "text-muted-foreground",
                )}>
                  {STAGE_LABELS[s]}
                </span>
                {active && (
                  <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                    {Math.round(pct)}%
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        <p className="mt-4 text-center text-[11px] text-muted-foreground">Usually 15–25 seconds</p>
      </motion.div>
    </motion.div>
  );
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function ValidationErrorCard({
  error,
  onRetry,
}: {
  error:
    | { kind: "unsupported" }
    | { kind: "not_resume" }
    | { kind: "insufficient" }
    | { kind: "read_failed"; message: string };
  onRetry: () => void;
}) {
  if (error.kind === "unsupported") {
    return (
      <ErrorShell
        icon={<AlertTriangle className="h-5 w-5" />}
        title="Unsupported File"
        message="Please upload a PDF, JPG, or PNG resume."
        onRetry={onRetry}
      />
    );
  }
  if (error.kind === "insufficient") {
    return (
      <ErrorShell
        icon={<AlertTriangle className="h-5 w-5" />}
        title="Insufficient Resume Content"
        message="Insufficient resume content detected. Please upload a clearer resume."
        onRetry={onRetry}
      />
    );
  }
  if (error.kind === "read_failed") {
    return (
      <ErrorShell
        icon={<AlertTriangle className="h-5 w-5" />}
        title="Couldn't read this file"
        message={error.message}
        onRetry={onRetry}
      />
    );
  }
  // not_resume
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4 rounded-2xl border border-warning/40 bg-warning/5 p-5"
    >
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-warning/15 text-warning">
          <FileX2 className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold">Resume Not Detected</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            We couldn&apos;t find a resume in the uploaded file. Please upload a resume PDF, JPG, or PNG
            containing your education, skills, projects, or work experience.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-success/30 bg-success/5 p-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-success">Supported</p>
              <ul className="mt-2 space-y-1 text-xs text-foreground">
                <li>✓ Resume PDF</li>
                <li>✓ Resume Screenshot</li>
                <li>✓ Resume JPG</li>
              </ul>
            </div>
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-destructive">Not Supported</p>
              <ul className="mt-2 space-y-1 text-xs text-foreground">
                <li>✗ Selfies</li>
                <li>✗ People Photos</li>
                <li>✗ Landscapes</li>
                <li>✗ Product Images</li>
                <li>✗ Random Screenshots</li>
                <li>✗ Social Media Posts</li>
              </ul>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button onClick={onRetry}>
              <Upload className="mr-1.5 h-4 w-4" /> Upload Another File
            </Button>
            <Button variant="outline" asChild>
              <a
                href="https://www.canva.com/resumes/templates/"
                target="_blank"
                rel="noopener noreferrer"
              >
                View Example Resume
              </a>
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function ErrorShell({
  icon,
  title,
  message,
  onRetry,
}: {
  icon: React.ReactNode;
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-5"
    >
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-destructive/15 text-destructive">
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{message}</p>
          <Button onClick={onRetry} className="mt-3" size="sm">
            <Upload className="mr-1.5 h-4 w-4" /> Upload Another File
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

