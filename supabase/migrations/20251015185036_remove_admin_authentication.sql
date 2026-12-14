/*
  # Remove Admin Authentication System

  1. Changes
    - Drop admin_users table and all related policies
    - Remove authentication requirements for admin panel
  
  2. Security
    - Admin panel will be accessible without authentication
    - This is a temporary solution for development
*/

-- Drop all policies first
DROP POLICY IF EXISTS "Users can check own admin status" ON admin_users;
DROP POLICY IF EXISTS "Admins can view all admins" ON admin_users;
DROP POLICY IF EXISTS "Allow users to register as admin" ON admin_users;

-- Drop the table
DROP TABLE IF EXISTS admin_users;
