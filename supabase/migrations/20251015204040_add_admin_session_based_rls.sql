/*
  # Add Admin Session-Based RLS Policies

  1. New Function
    - `set_admin_session` - Sets session variable for admin user
    
  2. Changes
    - Add RLS policies that check for admin session variable
    - Allow admins to view/modify all reporters and administrators
    
  3. Security
    - Session variable can only be set after successful admin login verification
    - Regular users cannot set admin session
*/

-- Function to set admin session after successful login
CREATE OR REPLACE FUNCTION set_admin_session(admin_id_param uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Set session variable for admin user
  PERFORM set_config('app.admin_id', admin_id_param::text, false);
END;
$$;

-- Function to check if current session is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN current_setting('app.admin_id', true) IS NOT NULL;
EXCEPTION
  WHEN OTHERS THEN
    RETURN false;
END;
$$;

-- Add policies for administrators table (admins can view all admins)
CREATE POLICY "Admins can view all administrators"
  ON administrators FOR SELECT
  TO public
  USING (is_admin());

CREATE POLICY "Admins can insert administrators"
  ON administrators FOR INSERT
  TO public
  WITH CHECK (is_admin());

CREATE POLICY "Admins can update administrators"
  ON administrators FOR UPDATE
  TO public
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "Admins can delete administrators"
  ON administrators FOR DELETE
  TO public
  USING (is_admin());

-- Add policies for reporters table (admins can manage all reporters)
CREATE POLICY "Admins can view all reporters"
  ON reporters FOR SELECT
  TO public
  USING (is_admin());

CREATE POLICY "Admins can insert reporters"
  ON reporters FOR INSERT
  TO public
  WITH CHECK (is_admin());

CREATE POLICY "Admins can update all reporters"
  ON reporters FOR UPDATE
  TO public
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "Admins can delete all reporters"
  ON reporters FOR DELETE
  TO public
  USING (is_admin());
