
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.feedback_validate() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.feedback_validate() TO service_role;
