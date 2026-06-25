
-- 1) Private schema for internal helpers (not exposed via PostgREST)
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

-- 2) Move is_admin to private schema. Still SECURITY DEFINER so it can read
--    user_roles/profiles inside RLS policies without recursion.
CREATE OR REPLACE FUNCTION private.is_admin(_user_id uuid)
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

REVOKE EXECUTE ON FUNCTION private.is_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_admin(uuid) TO authenticated, service_role;

-- 3) Rewrite policies that referenced public.is_admin to use private.is_admin
DROP POLICY IF EXISTS "Admins can read all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users read own roles" ON public.user_roles;

CREATE POLICY "Admins can read all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (private.is_admin(auth.uid()));

CREATE POLICY "Admins can update all profiles" ON public.profiles
  FOR UPDATE TO authenticated
  USING (private.is_admin(auth.uid()))
  WITH CHECK (private.is_admin(auth.uid()));

CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR private.is_admin(auth.uid()));

-- 4) Drop the public is_admin (callers in DB use private now; app callers go through server fns)
DROP FUNCTION IF EXISTS public.is_admin(uuid);

-- 5) Refactor consume_quota: accept _user_id, callable only by service_role.
--    Server functions invoke it via supabaseAdmin after verifying the user.
DROP FUNCTION IF EXISTS public.consume_quota(text, integer);

CREATE OR REPLACE FUNCTION public.consume_quota(_user_id uuid, _feature text, _limit integer)
RETURNS TABLE(allowed boolean, used integer, "limit" integer, is_admin boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prof record;
  admin_flag boolean;
  new_used integer;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'user id required';
  END IF;

  SELECT * INTO prof FROM public.profiles WHERE id = _user_id FOR UPDATE;
  IF prof IS NULL THEN
    RAISE EXCEPTION 'profile not found';
  END IF;

  admin_flag := private.is_admin(_user_id);

  IF admin_flag THEN
    RETURN QUERY SELECT true, 0, -1, true;
    RETURN;
  END IF;

  IF prof.usage_reset_at < now() - interval '30 days' THEN
    UPDATE public.profiles
       SET resume_usage = 0, interview_usage = 0, usage_reset_at = now()
     WHERE id = _user_id;
    prof.resume_usage := 0;
    prof.interview_usage := 0;
  END IF;

  IF _feature = 'resume' THEN
    new_used := prof.resume_usage;
    IF _limit >= 0 AND new_used >= _limit THEN
      RETURN QUERY SELECT false, new_used, _limit, false;
      RETURN;
    END IF;
    UPDATE public.profiles SET resume_usage = resume_usage + 1 WHERE id = _user_id
      RETURNING resume_usage INTO new_used;
    RETURN QUERY SELECT true, new_used, _limit, false;
    RETURN;
  ELSIF _feature = 'interview' THEN
    new_used := prof.interview_usage;
    IF _limit >= 0 AND new_used >= _limit THEN
      RETURN QUERY SELECT false, new_used, _limit, false;
      RETURN;
    END IF;
    UPDATE public.profiles SET interview_usage = interview_usage + 1 WHERE id = _user_id
      RETURNING interview_usage INTO new_used;
    RETURN QUERY SELECT true, new_used, _limit, false;
    RETURN;
  ELSE
    RAISE EXCEPTION 'unknown feature %', _feature;
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.consume_quota(uuid, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_quota(uuid, text, integer) TO service_role;
