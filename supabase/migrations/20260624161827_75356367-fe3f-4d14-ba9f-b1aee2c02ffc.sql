-- Restrict column-level UPDATE on profiles so users cannot tamper with xp/level via the API
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, email, target_role, career_goals, updated_at) ON public.profiles TO authenticated;

-- Add explicit UPDATE policy on resumes storage bucket mirroring INSERT/DELETE
DROP POLICY IF EXISTS "Users can update their own resumes" ON storage.objects;
CREATE POLICY "Users can update their own resumes"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'resumes' AND (storage.foldername(name))[1] = auth.uid()::text);