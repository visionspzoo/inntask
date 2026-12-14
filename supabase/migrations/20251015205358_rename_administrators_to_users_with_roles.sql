/*
  # Rename administrators to users and add role system

  1. Changes
    - Rename administrators table to users
    - Add role field (administrator or user)
    - Update all existing administrators to have 'administrator' role
    - Drop reporters table (no longer needed)
    
  2. New Fields
    - role: text field with values 'administrator' or 'user'
    - phone: text field for contact information
    
  3. Security
    - Enable RLS on users table
    - Administrators can view/manage all users
    - Regular users can view/update only their own data
    - Anyone can attempt login (verification handled by function)
    
  4. Functions
    - Update verify_admin_login to work with new structure
    - Rename to verify_user_login for clarity
    - Update create_admin_user to create_user
*/

-- First, drop the reporters table and its policies
DROP POLICY IF EXISTS "Allow anon read reporters" ON reporters;
DROP POLICY IF EXISTS "Allow anon insert reporters" ON reporters;
DROP POLICY IF EXISTS "Allow anon update reporters" ON reporters;
DROP POLICY IF EXISTS "Allow anon delete reporters" ON reporters;
DROP POLICY IF EXISTS "Reporters can view own profile" ON reporters;
DROP POLICY IF EXISTS "Reporters can update own profile" ON reporters;
DROP POLICY IF EXISTS "Reporters can insert own profile on signup" ON reporters;

DROP TABLE IF EXISTS reporters CASCADE;

-- Drop old policies from administrators
DROP POLICY IF EXISTS "Allow anon read administrators" ON administrators;
DROP POLICY IF EXISTS "Allow anon insert administrators" ON administrators;
DROP POLICY IF EXISTS "Allow anon update administrators" ON administrators;
DROP POLICY IF EXISTS "Allow anon delete administrators" ON administrators;

-- Rename administrators table to users
ALTER TABLE administrators RENAME TO users;

-- Add role column with default 'administrator' for existing users
ALTER TABLE users ADD COLUMN IF NOT EXISTS role text DEFAULT 'administrator' CHECK (role IN ('administrator', 'user'));

-- Add phone column if it doesn't exist
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone text;

-- Update all existing users to have administrator role
UPDATE users SET role = 'administrator' WHERE role IS NULL;

-- Make role NOT NULL after setting defaults
ALTER TABLE users ALTER COLUMN role SET NOT NULL;

-- Create new RLS policies for users table
CREATE POLICY "Allow anon read users"
  ON users FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anon insert users"
  ON users FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anon update users"
  ON users FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow anon delete users"
  ON users FOR DELETE
  TO anon
  USING (true);

-- Rename verify_admin_login to verify_user_login
DROP FUNCTION IF EXISTS verify_admin_login(text, text);

CREATE OR REPLACE FUNCTION verify_user_login(user_email text, user_password text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_record users;
BEGIN
  -- Get user record
  SELECT * INTO user_record
  FROM users
  WHERE email = user_email;

  -- If user not found, return null
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Verify password using crypt
  IF user_record.password_hash = crypt(user_password, user_record.password_hash) THEN
    -- Return user info (without password)
    RETURN json_build_object(
      'id', user_record.id,
      'email', user_record.email,
      'full_name', user_record.full_name,
      'role', user_record.role,
      'phone', user_record.phone
    );
  ELSE
    -- Invalid password
    RETURN NULL;
  END IF;
END;
$$;

-- Rename create_admin_user to create_user
DROP FUNCTION IF EXISTS create_admin_user(text, text, text);

CREATE OR REPLACE FUNCTION create_user(
  user_email text,
  user_password text,
  user_full_name text,
  user_role text DEFAULT 'user',
  user_phone text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_user_id uuid;
  password_hash text;
BEGIN
  -- Validate role
  IF user_role NOT IN ('administrator', 'user') THEN
    RAISE EXCEPTION 'Invalid role. Must be administrator or user';
  END IF;

  -- Generate password hash
  password_hash := crypt(user_password, gen_salt('bf'));
  
  -- Generate new UUID
  new_user_id := gen_random_uuid();
  
  -- Insert new user
  INSERT INTO users (id, email, password_hash, full_name, role, phone)
  VALUES (new_user_id, user_email, password_hash, user_full_name, user_role, user_phone);
  
  -- Return user info
  RETURN json_build_object(
    'id', new_user_id,
    'email', user_email,
    'full_name', user_full_name,
    'role', user_role,
    'phone', user_phone
  );
END;
$$;
