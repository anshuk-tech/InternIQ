-- XP award function (SECURITY DEFINER) bypasses the profiles_restrict_sensitive_columns restrictive policy
CREATE OR REPLACE FUNCTION public.award_xp(_user_id uuid, _amount integer)
RETURNS TABLE(xp integer, level text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_xp integer;
  new_level text;
BEGIN
  IF _amount IS NULL OR _amount <= 0 THEN
    RAISE EXCEPTION 'amount must be positive';
  END IF;
  IF _amount > 500 THEN
    RAISE EXCEPTION 'amount too large';
  END IF;

  UPDATE public.profiles
     SET xp = COALESCE(xp, 0) + _amount,
         updated_at = now()
   WHERE id = _user_id
  RETURNING xp INTO new_xp;

  IF new_xp IS NULL THEN
    RAISE EXCEPTION 'profile not found';
  END IF;

  new_level := CASE
    WHEN new_xp >= 700 THEN 'Expert'
    WHEN new_xp >= 300 THEN 'Professional'
    WHEN new_xp >= 100 THEN 'Associate'
    ELSE 'Intern'
  END;

  UPDATE public.profiles SET level = new_level WHERE id = _user_id;

  RETURN QUERY SELECT new_xp, new_level;
END;
$$;

REVOKE ALL ON FUNCTION public.award_xp(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.award_xp(uuid, integer) TO authenticated, service_role;