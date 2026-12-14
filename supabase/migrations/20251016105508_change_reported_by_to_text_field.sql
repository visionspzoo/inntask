/*
  # Change reported_by to text field for user names

  1. Changes
    - Drop foreign key constraint on reported_by
    - Change reported_by column from uuid to text
    - Update existing records to show user names instead of UUIDs
    - Update triggers to work with text field directly

  2. Notes
    - Migration preserves existing data by converting UUIDs to user names
    - reported_by will now store user's full name directly
*/

-- Drop foreign key constraint
ALTER TABLE issues 
DROP CONSTRAINT IF EXISTS issues_reported_by_fkey;

-- Add new text column
ALTER TABLE issues 
ADD COLUMN IF NOT EXISTS reported_by_text text;

-- Copy user names to new column
UPDATE issues 
SET reported_by_text = COALESCE(
  (SELECT full_name FROM public.users WHERE id = issues.reported_by),
  'Unknown User'
);

-- Make it NOT NULL after data is populated
ALTER TABLE issues 
ALTER COLUMN reported_by_text SET NOT NULL;

-- Drop old UUID column
ALTER TABLE issues 
DROP COLUMN reported_by;

-- Rename new column to reported_by
ALTER TABLE issues 
RENAME COLUMN reported_by_text TO reported_by;

-- Update log_issue_creation function to use text field directly
CREATE OR REPLACE FUNCTION log_issue_creation()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO issue_logs (issue_id, log_type, new_value, changed_by)
  VALUES (NEW.id, 'created', NEW.status, NEW.reported_by);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update log_issue_status_change function to use text field directly
CREATE OR REPLACE FUNCTION log_issue_status_change()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Log status changes
  IF NEW.status != OLD.status THEN
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'status_changed', OLD.status, NEW.status, NEW.reported_by);
  END IF;
  
  -- Log priority changes
  IF NEW.priority != OLD.priority THEN
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'priority_changed', OLD.priority, NEW.priority, NEW.reported_by);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
