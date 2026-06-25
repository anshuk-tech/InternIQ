import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mail, Clock, Calendar, CheckCircle2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/page-shell";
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
import { submitContact } from "@/lib/contact.functions";
import { SUPPORT_EMAIL, SITE_URL } from "@/lib/constants";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — InternIQ" },
      {
        name: "description",
        content: `Get in touch with the InternIQ team — support, partnerships, feedback. Email ${SUPPORT_EMAIL}.`,
      },
      { property: "og:title", content: "Contact InternIQ" },
      { property: "og:description", content: "We typically respond within 24–48 business hours." },
      { property: "og:url", content: `${SITE_URL}/contact` },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/contact` }],
  }),
  component: ContactPage,
});

const CATEGORIES = [
  "General Inquiry",
  "Technical Support",
  "Bug Report",
  "Feature Request",
  "Billing",
  "Partnership",
  "Other",
] as const;

function ContactPage() {
  const submit = useServerFn(submitContact);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    category: "General Inquiry" as (typeof CATEGORIES)[number],
    message: "",
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await submit({
        data: {
          ...form,
          page_url: typeof window !== "undefined" ? window.location.href : undefined,
        },
      });
      setDone(true);
      toast.success("Message sent — we'll reply soon.");
    } catch (err) {
      const m = err instanceof Error ? err.message : "Couldn't send your message.";
      toast.error(m);
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell>
      <section className="border-b border-border/60 bg-gradient-to-b from-primary-soft/40 to-background">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-20">
          <MessageSquare className="mx-auto h-7 w-7 text-primary" />
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">
            Contact us
          </h1>
          <p className="mt-4 text-muted-foreground">
            Questions, feedback, partnerships — we'd love to hear from you.
          </p>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary-soft px-4 py-2 text-sm font-medium text-primary hover:bg-primary-soft/80"
          >
            <Mail className="h-4 w-4" /> {SUPPORT_EMAIL}
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] sm:p-8">
            {done ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
                <h2 className="mt-4 font-display text-xl font-semibold">
                  Thank you for contacting InternIQ
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  We've received your message and will respond as soon as possible at{" "}
                  <a className="font-medium text-primary" href={`mailto:${SUPPORT_EMAIL}`}>
                    {SUPPORT_EMAIL}
                  </a>
                  .
                </p>
                <Button
                  className="mt-6"
                  variant="outline"
                  onClick={() => {
                    setDone(false);
                    setForm({
                      name: "",
                      email: "",
                      subject: "",
                      category: "General Inquiry",
                      message: "",
                    });
                  }}
                >
                  Send another message
                </Button>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your name"
                      maxLength={100}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                      maxLength={255}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="subject">Subject</Label>
                    <Input
                      id="subject"
                      required
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      placeholder="How can we help?"
                      maxLength={200}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Select
                      value={form.category}
                      onValueChange={(v) =>
                        setForm({ ...form, category: v as (typeof CATEGORIES)[number] })
                      }
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((c) => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    required
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Tell us a bit more…"
                    rows={6}
                    maxLength={4000}
                  />
                  <p className="text-right text-xs text-muted-foreground">
                    {form.message.length}/4000
                  </p>
                </div>

                <Button type="submit" disabled={loading} className="w-full sm:w-auto">
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Send message
                </Button>
              </form>
            )}
          </div>

          <aside className="space-y-4">
            <InfoCard icon={Mail} title="Support email">
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-primary hover:underline">
                {SUPPORT_EMAIL}
              </a>
            </InfoCard>
            <InfoCard icon={Calendar} title="Business hours">
              Monday – Saturday<br />9:00 AM – 6:00 PM (IST)
            </InfoCard>
            <InfoCard icon={Clock} title="Response time">
              Typically within 24–48 business hours.
            </InfoCard>
            <InfoCard icon={MessageSquare} title="Social links">
              <span className="text-muted-foreground">Coming soon</span>
            </InfoCard>
          </aside>
        </div>
      </section>
    </PageShell>
  );
}

function InfoCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="h-4 w-4 text-primary" /> {title}
      </div>
      <div className="mt-2 text-sm text-foreground/80">{children}</div>
    </div>
  );
}
