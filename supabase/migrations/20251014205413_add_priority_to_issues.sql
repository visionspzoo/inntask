/*
  # Add Priority Field to Issues

  1. Changes
    - Add `priority` column to `issues` table
      - Type: text with check constraint
      - Values: 'low', 'medium', 'high', 'critical'
      - Default: 'medium'
      - Not null
    
  2. Notes
    - Migration is idempotent with IF NOT EXISTS checks
    - Default priority is 'medium' for existing and new issues
    - Check constraint ensures only valid priority values
*/

-- Add priority column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'issues' AND column_name = 'priority'
  ) THEN
    ALTER TABLE issues ADD COLUMN priority text DEFAULT 'medium' NOT NULL;
  END IF;
END $$;

-- Add check constraint for priority values
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.constraint_column_usage
    WHERE table_name = 'issues' AND constraint_name = 'issues_priority_check'
  ) THEN
    ALTER TABLE issues ADD CONSTRAINT issues_priority_check 
      CHECK (priority IN ('low', 'medium', 'high', 'critical'));
  END IF;
END $$;

-- Create index for faster filtering by priority
CREATE INDEX IF NOT EXISTS idx_issues_priority ON issues(priority);
