REVOKE UPDATE (xp, level) ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, email, target_role, career_goals, updated_at) ON public.profiles TO authenticated;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_update_own;
DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);