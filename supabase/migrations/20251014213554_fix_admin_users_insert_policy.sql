/*
  # Fix Admin Users INSERT Policy

  1. Changes
    - Add INSERT policy to allow creating first admin user
    - This policy allows any authenticated user to add themselves as admin
    - In production, this should be restricted or removed after first admin is created

  2. Security
    - Users can only insert their own ID
    - Cannot insert other users as admins
    
  3. Notes
    - This is a bootstrap policy to allow creating the first admin
    - Consider removing or restricting this policy after setup
*/

-- Allow authenticated users to add themselves as admin
-- This is needed for the initial admin creation
CREATE POLICY "Allow users to register as admin"
  ON admin_users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);
