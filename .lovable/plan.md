
# InternIQ v1 Plan

Premium AI Career OS — built on TanStack Start + Lovable Cloud (auth/DB/storage) + Lovable AI Gateway (Gemini). Payments, interview simulator, and PWA deferred to v2.

## Scope

**In v1:**
1. Branding & design system
2. Auth (email + Google)
3. Landing page
4. Dashboard
5. Resume analysis flow (upload → JD → analyze → results)
6. Results tabs: Overview, Improvement Areas, Resources
7. AI Resume Builder (rewrite + export)
8. Profile

**Deferred to v2:** Interview Simulator (TTS, AI Q&A), Payments (Razorpay/Stripe), PWA installability, Dark mode.

## Design System

- Premium SaaS, light-mode first, inspired by Linear/Stripe/Teal
- Primary `#2563EB`, Secondary `#3B82F6`, Success `#22C55E`, Warning `#F59E0B`, Danger `#EF4444`, Background `#F8FAFC`
- Type: Inter Display (headings, tight tracking) + Inter (body) — loaded via `<link>` in `__root.tsx`
- Soft shadows, rounded-xl cards, micro-interactions via Framer Motion, skeleton loaders
- Tokens defined in `src/styles.css` via `@theme inline`; never hardcoded colors in components
- Favicon: blue circle with white "IQ" (SVG + apple-touch-icon)
- Fully responsive (mobile-first → ultrawide), grid + min-w-0 patterns for headers

## Backend (Lovable Cloud)

Tables (with RLS + grants):
- `profiles` (id → auth.users, full_name, target_role, career_goals, xp, level)
- `analyses` (id, user_id, resume_file_path, jd_text, scores jsonb, summary, strengths, weaknesses, recommendations, roadmap jsonb, resources jsonb, ats_resume jsonb, created_at)
- `roadmaps` (user_id, weekly_plan jsonb, current_readiness, expected_readiness)
- `user_roles` (separate, with `has_role` security-definer fn)

Storage bucket: `resumes` (private, user-scoped policy).

## AI Pipeline (server functions)

`src/lib/analysis.functions.ts`:
1. `uploadResume` — signed upload to `resumes/{userId}/...`
2. `analyzeResume` — extracts text (pdf-parse for PDFs; for images, sends bytes to Gemini vision), validates resume + JD, calls `google/gemini-3-flash-preview` via Lovable AI Gateway with structured output (Zod schema) producing: ATS score, resume score, hiring probability, readiness, missing skills/keywords/projects, roadmap (4-week plan), resources (curated by role), ATS-optimized resume JSON
3. `rewriteResumeBullets` — improved bullets w/ reasoning

Loader UI streams pipeline stages (Uploading → Extracting → Understanding → Matching → Scoring → Roadmap → Resources → Saving) with estimated time. Never freezes; stages driven by server-fn progress events.

## Routes

```
src/routes/
  __root.tsx                       # head, fonts, favicon, auth listener
  index.tsx                        # Landing
  auth.tsx                         # Login/Signup/Forgot tabs (Google + email)
  reset-password.tsx               # Public — required for recovery flow
  _authenticated/
    route.tsx                      # integration-managed gate
    dashboard.tsx                  # Stats + recent activity
    analyze.tsx                    # 3-step flow (Upload → JD → Analyze)
    results.$id.tsx                # Tabs: Overview / Improvements / Resources / Resume Builder
    builder.tsx                    # Standalone Resume Builder entry (templates)
    profile.tsx                    # Target role, goals, XP, achievements
```

## Resume Builder

- Templates: Classic, Modern, Corporate, Minimal, Student (CSS-rendered cards)
- Side-by-side: Original bullet → Improved bullet → Reason
- Export: PDF (jsPDF + html2canvas) and DOCX (`docx` package)
- Copy / Print actions

## Results Dashboard

- 4 animated metric cards (Resume Score, ATS Match, Internship Readiness, Hiring Probability) — count-up + progress rings
- Tabs (Overview / Improvement Areas / Resources / Resume Builder)
- Improvement Areas: weekly plan, XP examples, level (Intern → Expert)
- Resources: sub-tabs (All/Courses/Videos/Blogs/GitHub/Practice); curated catalog filtered by detected role; trusted providers only; no pricing shown

## Error & UX Polish

- Friendly errors (never raw stack traces)
- Skeleton loaders on dashboard/results
- Suspense + lazy chunks for builder & results
- Empty states with CTAs

## Technical Notes (for devs)

- `createServerFn` for all AI calls; `LOVABLE_API_KEY` read inside handlers only
- Gemini via `@ai-sdk/openai-compatible` + `ai` SDK with `Output.object` Zod schemas for structured results
- PDF text extraction inside server fn (pdf-parse); image resumes sent to Gemini multimodal
- All Supabase writes via `requireSupabaseAuth` middleware; admin client only for storage-policy-bypass operations
- Bearer attacher already wired; auth state listener in `__root.tsx`
- Use `useSuspenseQuery` + loader `ensureQueryData` for results page

## Out of Scope (will offer after v1 ships)

- Interview Simulator (Q&A flow + TTS + scoring)
- Razorpay/Stripe payments + Premium tier
- PWA installability + offline
- Dark mode
- Razorpay specifically (Lovable supports Stripe/Paddle natively; Razorpay requires custom integration with your own keys)

Approve to begin building.
