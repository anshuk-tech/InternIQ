import { useState } from "react";
import { Loader2, MessageSquare, Star } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  "General Feedback",
  "Feature Request",
  "Bug Report",
  "UI/UX Suggestion",
  "Interview Simulator",
  "Resume Analysis",
  "Resources & Roadmap",
  "Other",
] as const;
type Category = (typeof CATEGORIES)[number];

const FeedbackSchema = z.object({
  category: z.enum(CATEGORIES),
  rating: z.number().int().min(1).max(5),
  message: z.string().trim().min(10, "Please write at least 10 characters.").max(2000, "Max 2000 characters."),
  email: z
    .string()
    .trim()
    .max(255)
    .email("Enter a valid email.")
    .optional()
    .or(z.literal("")),
});

export function FeedbackDialog({
  trigger,
}: {
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<Category>("General Feedback");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function reset() {
    setCategory("General Feedback");
    setRating(5);
    setMessage("");
    setEmail("");
    setSubmitted(false);
  }

  async function submit() {
    const parsed = FeedbackSchema.safeParse({
      category,
      rating,
      message,
      email: email.trim() || undefined,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }
    setSubmitting(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id ?? null;
      const pageUrl = typeof window !== "undefined" ? window.location.href.slice(0, 1000) : null;

      const { data: inserted, error } = await supabase
        .from("feedback")
        .insert({
          user_id: uid,
          category: parsed.data.category,
          rating: parsed.data.rating,
          message: parsed.data.message,
          email: parsed.data.email || null,
          page_url: pageUrl,
        })
        .select("id")
        .maybeSingle();
      if (error) {
        const msg = /limit|duplicate|character/i.test(error.message)
          ? error.message
          : "Couldn't submit feedback. Please try again.";
        toast.error(msg);
        return;
      }

      // Fire-and-forget email notification to the InternIQ team.
      void fetch("/api/public/feedback-notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feedbackId: inserted?.id ?? null,
          category: parsed.data.category,
          rating: parsed.data.rating,
          message: parsed.data.message,
          email: parsed.data.email || null,
          userEmail: u.user?.email ?? null,
          pageUrl,
        }),
      }).catch(() => {
        // Don't surface notification errors to the user — feedback is already saved.
      });

      setSubmitted(true);
      toast.success("Thanks for your feedback!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setTimeout(reset, 200);
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <button
            type="button"
            className="text-xs text-muted-foreground transition hover:text-foreground"
          >
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            Help Us Improve InternIQ
          </DialogTitle>
          <DialogDescription>
            Share your feedback, report issues, or suggest new features.
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="space-y-4 py-6 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success/10 text-success">
              ✓
            </div>
            <div>
              <p className="font-display text-lg font-semibold">Thank you for your feedback.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Your input helps improve InternIQ.
              </p>
            </div>
            <Button onClick={() => setOpen(false)} className="w-full">
              Close
            </Button>
          </div>
        ) : (
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as Category)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Rating</Label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    onClick={() => setRating(n)}
                    className="p-1 transition hover:scale-110"
                  >
                    <Star
                      className={cn(
                        "h-7 w-7",
                        n <= rating
                          ? "fill-warning text-warning"
                          : "text-muted-foreground/40",
                      )}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs text-muted-foreground">{rating}/5</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fb-message">Feedback message</Label>
              <Textarea
                id="fb-message"
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
                placeholder="Tell us what's working, what's broken, or what you'd love to see…"
                className="min-h-32 resize-y"
                maxLength={2000}
              />
              <p className="flex justify-between text-[11px] text-muted-foreground">
                <span>Min 10 characters</span>
                <span>{message.length}/2000</span>
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="fb-email">
                Email <span className="text-muted-foreground">(optional)</span>
              </Label>
              <Input
                id="fb-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                maxLength={255}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void submit()}
                disabled={submitting || message.trim().length < 10}
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting…
                  </>
                ) : (
                  "Submit Feedback"
                )}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
