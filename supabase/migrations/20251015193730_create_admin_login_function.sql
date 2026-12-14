/*
  # Create Admin Login Verification Function

  1. New Function
    - `verify_admin_login` - Securely verifies admin credentials using PostgreSQL's crypt function
    - Returns admin info if credentials are valid, null otherwise

  2. Security
    - Uses PostgreSQL's built-in crypt function for password verification
    - Only returns basic user info, never the password hash
    - Function is marked as SECURITY DEFINER to run with elevated privileges
*/

-- Create function to verify admin login
CREATE OR REPLACE FUNCTION verify_admin_login(
  admin_email text,
  admin_password text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  admin_record administrators;
BEGIN
  -- Get admin record
  SELECT * INTO admin_record
  FROM administrators
  WHERE email = admin_email;

  -- If admin not found, return null
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Verify password using crypt
  IF admin_record.password_hash = crypt(admin_password, admin_record.password_hash) THEN
    -- Return admin info (without password)
    RETURN json_build_object(
      'id', admin_record.id,
      'email', admin_record.email,
      'full_name', admin_record.full_name
    );
  ELSE
    -- Invalid password
    RETURN NULL;
  END IF;
END;
$$;
