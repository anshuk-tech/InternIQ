REVOKE EXECUTE ON FUNCTION public.award_xp(uuid, integer) FROM authenticated;
-- Only service_role (trusted server code) may call award_xp.