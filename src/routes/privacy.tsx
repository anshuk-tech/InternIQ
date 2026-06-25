import { createFileRoute } from "@tanstack/react-router";
import { PageShell, LegalLayout } from "@/components/page-shell";
import { SUPPORT_EMAIL, EFFECTIVE_DATE, LAST_UPDATED, SITE_URL } from "@/lib/constants";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — InternIQ" },
      {
        name: "description",
        content:
          "How InternIQ collects, uses, and protects your data — including resumes, AI processing, cookies, third-party services, and your rights.",
      },
      { property: "og:title", content: "Privacy Policy — InternIQ" },
      { property: "og:description", content: "How InternIQ protects your data and respects your privacy." },
      { property: "og:url", content: `${SITE_URL}/privacy` },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/privacy` }],
  }),
  component: PrivacyPage,
});

const toc = [
  { id: "info", label: "Information We Collect" },
  { id: "use", label: "How We Use Data" },
  { id: "ai", label: "AI Processing" },
  { id: "security", label: "Data Security" },
  { id: "cookies", label: "Cookies" },
  { id: "third-party", label: "Third-Party Services" },
  { id: "retention", label: "Data Retention" },
  { id: "rights", label: "Your Rights" },
  { id: "contact", label: "Contact" },
];

function PrivacyPage() {
  return (
    <PageShell>
      <LegalLayout
        title="Privacy Policy"
        subtitle={`Effective Date: ${EFFECTIVE_DATE} · Last Updated: ${LAST_UPDATED}`}
        toc={toc}
      >
        <p>
          InternIQ ("we", "us", "our") is committed to protecting your privacy. This Privacy
          Policy explains what information we collect, how we use it, and the choices you
          have.
        </p>

        <h2 id="info">Information We Collect</h2>
        <ul>
          <li>Name</li>
          <li>Email address</li>
          <li>Authentication provider (e.g., Google)</li>
          <li>Resume uploads and parsed resume data</li>
          <li>Job descriptions you submit</li>
          <li>AI-generated reports, analyses, and interview transcripts</li>
          <li>Usage analytics (feature usage, session events)</li>
          <li>Device information (browser, OS, screen size)</li>
          <li>Cookies (planned — see Cookies section)</li>
        </ul>

        <h2 id="use">How We Use Data</h2>
        <p>We use your information to:</p>
        <ul>
          <li>Provide and improve InternIQ's features</li>
          <li>Generate personalized resume, ATS, and interview insights</li>
          <li>Maintain account security and prevent abuse</li>
          <li>Respond to support requests</li>
          <li>Send important service updates (we do not sell your data, ever)</li>
        </ul>

        <h2 id="ai">AI Processing</h2>
        <p>
          Gemini AI (Google) processes your resume content and prompts strictly to provide
          the analysis and career insights you request. Your resume is not used to train
          third-party foundation models. AI outputs are guidance — see our Terms for the
          full disclaimer.
        </p>

        <h2 id="security">Data Security</h2>
        <p>
          Data is transmitted over TLS and stored encrypted at rest with our cloud
          infrastructure provider. Access is restricted with row-level security so only you
          can read your records. We follow industry-standard practices including least-
          privilege access, audit logging, and routine reviews.
        </p>

        <h2 id="cookies">Cookies</h2>
        <p>
          We use a small number of cookies and local storage entries required for
          authentication and preferences. We do not use third-party advertising cookies. A
          cookie banner will be added when non-essential analytics cookies are introduced.
        </p>

        <h2 id="third-party">Third-Party Services</h2>
        <ul>
          <li>Google Authentication — sign-in</li>
          <li>Gemini API (Google) — AI analyses</li>
          <li>Firebase / cloud database — secure storage</li>
          <li>Razorpay (future) — payments for Pro plans</li>
        </ul>
        <p>These providers process limited data on our behalf under their own policies.</p>

        <h2 id="retention">Data Retention</h2>
        <p>
          We retain your account and analyses for as long as your account is active. When
          you delete your account, your personal data and uploads are removed within 30
          days, except where retention is required by law.
        </p>

        <h2 id="rights">Your Rights</h2>
        <p>You can at any time:</p>
        <ul>
          <li>Download a copy of your data</li>
          <li>Delete individual resumes, analyses, or reports</li>
          <li>Delete your account</li>
          <li>Request removal of any personal information</li>
        </ul>

        <h2 id="contact">Contact</h2>
        <p>
          Questions, requests, or privacy concerns? Email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </LegalLayout>
    </PageShell>
  );
}
