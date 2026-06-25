import { createFileRoute } from "@tanstack/react-router";
import { PageShell, LegalLayout } from "@/components/page-shell";
import { SUPPORT_EMAIL, EFFECTIVE_DATE, LAST_UPDATED, SITE_URL } from "@/lib/constants";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms & Conditions — InternIQ" },
      {
        name: "description",
        content:
          "InternIQ's Terms & Conditions — acceptance, account responsibility, acceptable use, AI disclaimer, subscription plans, refunds, and more.",
      },
      { property: "og:title", content: "Terms & Conditions — InternIQ" },
      { property: "og:description", content: "The terms governing your use of InternIQ." },
      { property: "og:url", content: `${SITE_URL}/terms` },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/terms` }],
  }),
  component: TermsPage,
});

const toc = [
  { id: "acceptance", label: "Acceptance" },
  { id: "eligibility", label: "Eligibility" },
  { id: "account", label: "Account Responsibility" },
  { id: "use", label: "Acceptable Use" },
  { id: "ai", label: "AI Disclaimer" },
  { id: "plans", label: "Subscription Plans" },
  { id: "refunds", label: "Refund Policy" },
  { id: "ip", label: "Intellectual Property" },
  { id: "liability", label: "Limitation of Liability" },
  { id: "suspension", label: "Suspension" },
  { id: "updates", label: "Updates" },
  { id: "law", label: "Governing Law" },
  { id: "contact", label: "Contact" },
];

function TermsPage() {
  return (
    <PageShell>
      <LegalLayout
        title="Terms & Conditions"
        subtitle={`Effective Date: ${EFFECTIVE_DATE} · Last Updated: ${LAST_UPDATED}`}
        toc={toc}
      >
        <h2 id="acceptance">Acceptance</h2>
        <p>
          By accessing or using InternIQ, you agree to be bound by these Terms. If you do
          not agree, please discontinue use.
        </p>

        <h2 id="eligibility">Eligibility</h2>
        <p>
          You must be at least 13 years old (or the age of digital consent in your
          jurisdiction) to use InternIQ. Users under 18 should have a guardian's permission.
        </p>

        <h2 id="account">Account Responsibility</h2>
        <p>
          You are responsible for safeguarding your account credentials and for any
          activity that occurs under your account. Notify us immediately of any
          unauthorized use.
        </p>

        <h2 id="use">Acceptable Use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Abuse, overload, or attack the AI systems</li>
          <li>Upload malware, viruses, or harmful code</li>
          <li>Upload illegal, defamatory, or infringing material</li>
          <li>Bypass usage limits, rate limits, or paywalls</li>
          <li>Reverse engineer, scrape, or replicate the platform</li>
          <li>Share, sell, or transfer your account</li>
        </ul>

        <h2 id="ai">AI Disclaimer</h2>
        <p>
          InternIQ's AI provides guidance only. It is not a recruiter, a hiring manager, or
          a legal advisor. InternIQ does not guarantee:
        </p>
        <ul>
          <li>Jobs or internships</li>
          <li>Interview invitations or offers</li>
          <li>Specific hiring decisions or outcomes</li>
        </ul>

        <h2 id="plans">Subscription Plans</h2>
        <p>InternIQ currently offers the following plan tiers:</p>
        <ul>
          <li><strong>Basic</strong> — free, with generous monthly limits</li>
          <li><strong>Plus</strong> — expanded usage and priority AI access</li>
          <li><strong>Pro</strong> — full access, premium templates, advanced analytics</li>
        </ul>
        <p>See the <a href="/pricing">pricing page</a> for current details.</p>

        <h2 id="refunds">Refund Policy</h2>
        <p>
          A refund policy will apply when paid plans launch. Refund eligibility, timeframes,
          and dispute resolution will be published before billing begins.
        </p>

        <h2 id="ip">Intellectual Property</h2>
        <p>
          InternIQ branding, UI, source code, AI workflows, prompts, and content are owned
          by InternIQ. You retain ownership of resumes, job descriptions, and other content
          you upload — you grant us a limited license to process that content to provide the
          service.
        </p>

        <h2 id="liability">Limitation of Liability</h2>
        <p>
          To the maximum extent permitted by law, InternIQ is provided "as is" without
          warranties. We are not liable for indirect, incidental, or consequential damages
          arising from your use of the platform.
        </p>

        <h2 id="suspension">Suspension</h2>
        <p>
          We may suspend or terminate accounts that violate these Terms, abuse the platform,
          or pose risk to other users or our infrastructure.
        </p>

        <h2 id="updates">Updates</h2>
        <p>
          We may update these Terms periodically. Material changes will be announced via the
          app or email. Continued use after the effective date constitutes acceptance.
        </p>

        <h2 id="law">Governing Law</h2>
        <p>
          These Terms shall be governed by the laws of the jurisdiction in which InternIQ
          is formally established. The specific governing jurisdiction will be specified
          once the business entity is finalized.
        </p>

        <h2 id="contact">Contact</h2>
        <p>
          Questions about these Terms? Email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </LegalLayout>
    </PageShell>
  );
}
