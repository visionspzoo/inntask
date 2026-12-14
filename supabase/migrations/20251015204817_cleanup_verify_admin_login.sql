/*
  # Cleanup verify_admin_login Function

  1. Changes
    - Remove session setting from verify_admin_login
    - Function now only verifies credentials and returns admin data
    
  2. Security
    - Password verification still uses secure crypt
    - No password returned in response
*/

CREATE OR REPLACE FUNCTION verify_admin_login(admin_email text, admin_password text)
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
