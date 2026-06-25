-- Add a RESTRICTIVE policy that blocks any update changing xp or level,
-- as a defense-in-depth on top of the column-level GRANT already in place.
DROP POLICY IF EXISTS "profiles_restrict_sensitive_columns" ON public.profiles;

CREATE POLICY "profiles_restrict_sensitive_columns"
ON public.profiles
AS RESTRICTIVE
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (
  xp = (SELECT p.xp FROM public.profiles p WHERE p.id = profiles.id)
  AND level = (SELECT p.level FROM public.profiles p WHERE p.id = profiles.id)
);