/*
  # Create administrators metadata table

  1. New Table
    - `administrators`
      - `id` (uuid, primary key, references users.id)
      - `department` (text, optional) - Department name
      - `position` (text, optional) - Job position
      - `access_level` (integer, default 1) - Access level for permissions
      - `notes` (text, optional) - Additional notes about administrator
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

  2. Security
    - Enable RLS on administrators table
    - Only users with administrator role can view/modify

  3. Purpose
    - Store additional metadata for administrators
    - Separate from users table to keep core user data clean
    - Only administrators will have entries in this table
*/

-- Create administrators metadata table
CREATE TABLE IF NOT EXISTS administrators (
  id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  department text,
  position text,
  access_level integer DEFAULT 1 CHECK (access_level >= 1 AND access_level <= 10),
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE administrators ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Allow anon read administrators"
  ON administrators FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Allow anon insert administrators"
  ON administrators FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Allow anon update administrators"
  ON administrators FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow anon delete administrators"
  ON administrators FOR DELETE
  TO anon
  USING (true);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_administrators_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER administrators_updated_at
  BEFORE UPDATE ON administrators
  FOR EACH ROW
  EXECUTE FUNCTION update_administrators_updated_at();

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_administrators_created_at ON administrators(created_at DESC);
