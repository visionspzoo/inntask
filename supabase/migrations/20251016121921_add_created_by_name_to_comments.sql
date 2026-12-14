/*
  # Add created_by_name to issue_comments

  ## Changes
  1. Add `created_by_name` column to `issue_comments` table to store full name of comment author
  2. This allows displaying full names in comments without needing complex JOINs
  
  ## Notes
  - The `created_by` field will continue to store email for reference
  - The `created_by_name` field will store the user's full name for display
*/

-- Add created_by_name column to issue_comments
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'issue_comments' AND column_name = 'created_by_name'
  ) THEN
    ALTER TABLE issue_comments ADD COLUMN created_by_name text;
  END IF;
END $$;
