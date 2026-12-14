/*
  # Create Admin User Function

  1. New Function
    - `create_admin_user` - Creates a new administrator with hashed password
    - Uses PostgreSQL's crypt function for secure password hashing

  2. Security
    - Password is hashed using bcrypt before storing
    - Function is SECURITY DEFINER to allow admin creation
*/

-- Create function to create admin users
CREATE OR REPLACE FUNCTION create_admin_user(
  admin_email text,
  admin_password text,
  admin_full_name text DEFAULT ''
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_admin administrators;
BEGIN
  -- Insert new administrator with hashed password
  INSERT INTO administrators (email, password_hash, full_name)
  VALUES (
    admin_email,
    crypt(admin_password, gen_salt('bf')),
    admin_full_name
  )
  RETURNING * INTO new_admin;

  -- Return the created admin info (without password)
  RETURN json_build_object(
    'id', new_admin.id,
    'email', new_admin.email,
    'full_name', new_admin.full_name,
    'created_at', new_admin.created_at
  );
END;
$$;
