/*
  # Fix Admin Users RLS Policies

  1. Changes
    - Drop existing restrictive RLS policies
    - Add new policy allowing admins to check their own admin status
    - Ensure authenticated users can query if they are admins
  
  2. Security
    - Users can only check if they themselves are admins
    - No user can see other admins unless they are also an admin
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Admins can read own data" ON admin_users;
DROP POLICY IF EXISTS "Admins can view all admin users" ON admin_users;

-- Create new policy that allows users to check if THEY are an admin
CREATE POLICY "Users can check own admin status"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Create policy for admins to see all admins
CREATE POLICY "Admins can view all admins"
  ON admin_users
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );