
-- 1. Enum: subscription_plan
DO $$ BEGIN
  CREATE TYPE public.subscription_plan AS ENUM ('basic', 'plus', 'pro');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Add moderator role for future use
DO $$ BEGIN
  ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'moderator';
EXCEPTION WHEN others THEN NULL; END $$;

-- 2. Extend profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS plan public.subscription_plan NOT NULL DEFAULT 'basic',
  ADD COLUMN IF NOT EXISTS admin_override boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS subscription_status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS resume_usage integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS interview_usage integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS usage_reset_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS suspended_at timestamptz;

-- 3. is_admin helper (security definer, uses existing has_role)
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.profiles
       WHERE id = _user_id AND admin_override = true
    );
$$;

-- 4. Quota helper. Returns allowed/limit/used.
CREATE OR REPLACE FUNCTION public.consume_quota(_feature text, _limit integer)
RETURNS TABLE(allowed boolean, used integer, "limit" integer, is_admin boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  prof record;
  admin_flag boolean;
  new_used integer;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  SELECT * INTO prof FROM public.profiles WHERE id = uid FOR UPDATE;
  IF prof IS NULL THEN
    RAISE EXCEPTION 'profile not found';
  END IF;

  admin_flag := public.is_admin(uid);

  -- Admin: always allowed, no counter increment
  IF admin_flag THEN
    RETURN QUERY SELECT true, 0, -1, true;
    RETURN;
  END IF;

  -- Monthly reset
  IF prof.usage_reset_at < now() - interval '30 days' THEN
    UPDATE public.profiles
       SET resume_usage = 0, interview_usage = 0, usage_reset_at = now()
     WHERE id = uid;
    prof.resume_usage := 0;
    prof.interview_usage := 0;
  END IF;

  IF _feature = 'resume' THEN
    new_used := prof.resume_usage;
    IF _limit >= 0 AND new_used >= _limit THEN
      RETURN QUERY SELECT false, new_used, _limit, false;
      RETURN;
    END IF;
    UPDATE public.profiles SET resume_usage = resume_usage + 1 WHERE id = uid
      RETURNING resume_usage INTO new_used;
    RETURN QUERY SELECT true, new_used, _limit, false;
    RETURN;
  ELSIF _feature = 'interview' THEN
    new_used := prof.interview_usage;
    IF _limit >= 0 AND new_used >= _limit THEN
      RETURN QUERY SELECT false, new_used, _limit, false;
      RETURN;
    END IF;
    UPDATE public.profiles SET interview_usage = interview_usage + 1 WHERE id = uid
      RETURNING interview_usage INTO new_used;
    RETURN QUERY SELECT true, new_used, _limit, false;
    RETURN;
  ELSE
    RAISE EXCEPTION 'unknown feature %', _feature;
  END IF;
END;
$$;

-- 5. Update new-user trigger: auto-promote primary admin
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_primary_admin boolean := lower(NEW.email) = 'anshuk05777@gmail.com';
BEGIN
  INSERT INTO public.profiles (id, email, full_name, plan, admin_override, subscription_status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    CASE WHEN is_primary_admin THEN 'pro'::public.subscription_plan ELSE 'basic'::public.subscription_plan END,
    is_primary_admin,
    'active'
  )
  ON CONFLICT (id) DO UPDATE
     SET email = EXCLUDED.email;

  IF is_primary_admin THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- 6. Backfill: if the primary admin already exists, promote them
DO $$
DECLARE
  admin_uid uuid;
BEGIN
  SELECT id INTO admin_uid FROM auth.users WHERE lower(email) = 'anshuk05777@gmail.com' LIMIT 1;
  IF admin_uid IS NOT NULL THEN
    UPDATE public.profiles
       SET plan = 'pro', admin_override = true, subscription_status = 'active'
     WHERE id = admin_uid;
    INSERT INTO public.user_roles (user_id, role)
    VALUES (admin_uid, 'admin'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END $$;

-- 7. RLS: allow admins to read all profiles (for the admin dashboard)
DROP POLICY IF EXISTS "Admins can read all profiles" ON public.profiles;
CREATE POLICY "Admins can read all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));

-- Admins can update any profile (for plan changes / resets from dashboard)
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
CREATE POLICY "Admins can update all profiles"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Make user_roles readable by admins (for dashboard) and the user themselves
DROP POLICY IF EXISTS "Users read own roles" ON public.user_roles;
CREATE POLICY "Users read own roles"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin(auth.uid()));

-- 8. Grant execute on quota helper
GRANT EXECUTE ON FUNCTION public.consume_quota(text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, anon;
