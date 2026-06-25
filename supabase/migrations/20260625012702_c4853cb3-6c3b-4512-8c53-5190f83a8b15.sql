DROP POLICY IF EXISTS "anyone can submit contact" ON public.contact_submissions;
REVOKE INSERT ON public.contact_submissions FROM anon, authenticated;