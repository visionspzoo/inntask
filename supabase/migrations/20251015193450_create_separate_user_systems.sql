/*
  # Create Separate User Systems

  1. Changes
    - Drop old user_profiles table
    - Create reporters table for regular users who report issues
    - Create administrators table for admin panel access
    - Both tables are completely separate with their own authentication

  2. Reporters Table
    - `id` (uuid, primary key) - matches auth.users.id
    - `email` (text, unique)
    - `full_name` (text)
    - `phone` (text)
    - `created_at` (timestamp)
    - `updated_at` (timestamp)

  3. Administrators Table
    - `id` (uuid, primary key) - NOT linked to auth.users
    - `email` (text, unique)
    - `password_hash` (text) - stored securely
    - `full_name` (text)
    - `created_at` (timestamp)
    - `updated_at` (timestamp)

  4. Security
    - Reporters can only access their own data
    - Administrators have full access to all data
    - Separate RLS policies for each table
*/

-- Drop old user_profiles table and its policies
DROP TABLE IF EXISTS user_profiles CASCADE;

-- Create reporters table for issue reporters
CREATE TABLE IF NOT EXISTS reporters (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text DEFAULT '',
  phone text DEFAULT '',
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Enable RLS on reporters
ALTER TABLE reporters ENABLE ROW LEVEL SECURITY;

-- RLS Policies for reporters
CREATE POLICY "Reporters can view own profile"
  ON reporters FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Reporters can update own profile"
  ON reporters FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Reporters can insert own profile on signup"
  ON reporters FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create administrators table (separate from auth.users)
CREATE TABLE IF NOT EXISTS administrators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  full_name text DEFAULT '',
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Enable RLS on administrators
ALTER TABLE administrators ENABLE ROW LEVEL SECURITY;

-- RLS Policies for administrators (all admins can see all admins)
CREATE POLICY "Administrators can view all administrators"
  ON administrators FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM administrators WHERE email = current_user
    )
  );

CREATE POLICY "Administrators can insert new administrators"
  ON administrators FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM administrators WHERE email = current_user
    )
  );

CREATE POLICY "Administrators can update administrators"
  ON administrators FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM administrators WHERE email = current_user
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM administrators WHERE email = current_user
    )
  );

CREATE POLICY "Administrators can delete administrators"
  ON administrators FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM administrators WHERE email = current_user
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_reporters_email ON reporters(email);
CREATE INDEX IF NOT EXISTS idx_administrators_email ON administrators(email);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at
DROP TRIGGER IF EXISTS update_reporters_updated_at ON reporters;
CREATE TRIGGER update_reporters_updated_at
  BEFORE UPDATE ON reporters
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_administrators_updated_at ON administrators;
CREATE TRIGGER update_administrators_updated_at
  BEFORE UPDATE ON administrators
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
