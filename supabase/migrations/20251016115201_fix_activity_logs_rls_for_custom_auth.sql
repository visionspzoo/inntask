/*
  # Fix Activity Logs RLS for Custom Authentication

  ## Changes
  - Drop existing RLS policies that rely on Supabase Auth (auth.uid())
  - Create new public SELECT policy for activity_logs
  - This allows all users (both administrators and regular users) to view activity logs
  
  ## Security Notes
  - Since we use custom authentication (not Supabase Auth), we cannot use auth.uid()
  - Activity logs are read-only for viewing purposes
  - INSERT policy remains unchanged (allows system triggers to write logs)
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Administrators can view all activity logs" ON activity_logs;
DROP POLICY IF EXISTS "Allow system to insert activity logs" ON activity_logs;

-- Allow anyone to view activity logs (for both admin dashboard and user issue details)
CREATE POLICY "Anyone can view activity logs"
  ON activity_logs
  FOR SELECT
  TO public
  USING (true);

-- Allow system to insert activity logs (for triggers)
CREATE POLICY "System can insert activity logs"
  ON activity_logs
  FOR INSERT
  TO public
  WITH CHECK (true);
