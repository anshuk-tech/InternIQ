
-- ============ Roles ============
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'user');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_roles_select_own ON public.user_roles;
CREATE POLICY user_roles_select_own ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;

-- ============ Feedback ============
CREATE TABLE IF NOT EXISTS public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  category text NOT NULL,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  message text NOT NULL,
  email text,
  page_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.feedback TO authenticated;
GRANT INSERT ON public.feedback TO anon;
GRANT ALL ON public.feedback TO service_role;

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Anyone (signed-in or anon) can insert their own feedback row.
DROP POLICY IF EXISTS feedback_insert_any ON public.feedback;
CREATE POLICY feedback_insert_any ON public.feedback
  FOR INSERT TO anon, authenticated
  WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

-- Users can read their own feedback.
DROP POLICY IF EXISTS feedback_select_own ON public.feedback;
CREATE POLICY feedback_select_own ON public.feedback
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- Admins can read all feedback.
DROP POLICY IF EXISTS feedback_select_admin ON public.feedback;
CREATE POLICY feedback_select_admin ON public.feedback
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Validation + rate limit trigger
CREATE OR REPLACE FUNCTION public.feedback_validate()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count int;
  duplicate_count int;
BEGIN
  IF char_length(coalesce(NEW.message, '')) < 10 THEN
    RAISE EXCEPTION 'Message must be at least 10 characters';
  END IF;
  IF char_length(NEW.message) > 2000 THEN
    RAISE EXCEPTION 'Message must be at most 2000 characters';
  END IF;
  IF NEW.category NOT IN (
    'General Feedback','Feature Request','Bug Report','UI/UX Suggestion',
    'Interview Simulator','Resume Analysis','Resources & Roadmap','Other'
  ) THEN
    RAISE EXCEPTION 'Invalid category';
  END IF;

  -- Rate limit: max 5 per 24h per identity (user_id when present, else email)
  IF NEW.user_id IS NOT NULL THEN
    SELECT count(*) INTO recent_count
      FROM public.feedback
      WHERE user_id = NEW.user_id
        AND created_at > now() - interval '24 hours';
  ELSIF NEW.email IS NOT NULL THEN
    SELECT count(*) INTO recent_count
      FROM public.feedback
      WHERE email = NEW.email
        AND created_at > now() - interval '24 hours';
  ELSE
    recent_count := 0;
  END IF;

  IF recent_count >= 5 THEN
    RAISE EXCEPTION 'Daily feedback limit reached (5 per 24 hours). Please try again later.';
  END IF;

  -- Duplicate within 60s
  IF NEW.user_id IS NOT NULL THEN
    SELECT count(*) INTO duplicate_count
      FROM public.feedback
      WHERE user_id = NEW.user_id
        AND message = NEW.message
        AND created_at > now() - interval '60 seconds';
    IF duplicate_count > 0 THEN
      RAISE EXCEPTION 'Duplicate submission detected. Please wait a moment before resubmitting.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS feedback_validate_trg ON public.feedback;
CREATE TRIGGER feedback_validate_trg
BEFORE INSERT ON public.feedback
FOR EACH ROW EXECUTE FUNCTION public.feedback_validate();

CREATE INDEX IF NOT EXISTS feedback_user_created_idx ON public.feedback (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS feedback_created_idx ON public.feedback (created_at DESC);
