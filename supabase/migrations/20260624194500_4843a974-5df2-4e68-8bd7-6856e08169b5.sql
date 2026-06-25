-- Revoke EXECUTE on SECURITY DEFINER functions from public/anon/authenticated where unnecessary.
-- Trigger functions (handle_new_user, feedback_validate) only need to be callable by the trigger context.
-- award_xp is invoked server-side via the service_role admin client.
-- has_role must remain executable by authenticated because RLS policies (evaluated as the request role) invoke it.

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.feedback_validate() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.award_xp(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.award_xp(uuid, integer) TO service_role;