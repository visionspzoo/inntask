/*
  # Update verify_admin_login to Set Session

  1. Changes
    - Update verify_admin_login to call set_admin_session after successful login
    - This enables RLS policies to work correctly
    
  2. Security
    - Session variable is only set after password verification
    - Session is per-connection, not persistent
*/

-- Update verify_admin_login to set session variable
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
    -- Set session variable for this admin
    PERFORM set_config('app.admin_id', admin_record.id::text, false);
    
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
