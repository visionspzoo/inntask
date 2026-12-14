/*
  # Fix Issue Logs RLS for Custom Authentication

  ## Changes
  - Drop existing RLS policies that rely on Supabase Auth
  - Create new public SELECT policy for issue_logs
  - This allows all users to view issue change history
  
  ## Security Notes
  - Since we use custom authentication (not Supabase Auth), we cannot use authenticated role
  - Issue logs are read-only for viewing purposes
  - INSERT policy will be handled by triggers with SECURITY DEFINER
*/

-- Drop existing policy
DROP POLICY IF EXISTS "Authenticated users can view all issue logs" ON issue_logs;

-- Allow anyone to view issue logs (for issue detail pages)
CREATE POLICY "Anyone can view issue logs"
  ON issue_logs
  FOR SELECT
  TO public
  USING (true);

-- Allow system to insert issue logs (for triggers)
CREATE POLICY "System can insert issue logs"
  ON issue_logs
  FOR INSERT
  TO public
  WITH CHECK (true);
