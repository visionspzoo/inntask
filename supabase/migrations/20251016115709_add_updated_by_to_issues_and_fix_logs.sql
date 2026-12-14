/*
  # Add updated_by field to issues table and fix logging

  ## Changes
  1. Add `updated_by` column to issues table to track who made the last change
  2. Update trigger functions to use `updated_by` instead of `reported_by` for change logs
  3. This ensures correct attribution of changes in activity logs
  
  ## Security Notes
  - The `updated_by` field will be set by the application when updates are made
  - Triggers will now correctly log who made changes, not who created the issue
*/

-- Add updated_by column to issues table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'issues' AND column_name = 'updated_by'
  ) THEN
    ALTER TABLE issues ADD COLUMN updated_by text;
  END IF;
END $$;

-- Update the log_issue_status_change function to use updated_by
CREATE OR REPLACE FUNCTION log_issue_status_change()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  user_name text;
BEGIN
  -- Get the user name from updated_by or fall back to reported_by
  user_name := COALESCE(NEW.updated_by, NEW.reported_by, 'System');

  -- Log status changes
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    -- Insert into issue_logs
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'status_changed', OLD.status, NEW.status, user_name);
    
    -- Insert into activity_logs
    INSERT INTO activity_logs (
      entity_type,
      entity_id,
      action_type,
      description,
      new_value,
      performed_by_email
    )
    VALUES (
      'issue',
      NEW.id,
      'status_changed',
      'Zmieniono status z "' || OLD.status || '" na "' || NEW.status || '"',
      jsonb_build_object('log_type', 'status_changed', 'old_value', OLD.status, 'new_value', NEW.status),
      user_name
    );
  END IF;

  -- Log priority changes
  IF NEW.priority IS DISTINCT FROM OLD.priority THEN
    -- Insert into issue_logs
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'priority_changed', OLD.priority, NEW.priority, user_name);
    
    -- Insert into activity_logs
    INSERT INTO activity_logs (
      entity_type,
      entity_id,
      action_type,
      description,
      new_value,
      performed_by_email
    )
    VALUES (
      'issue',
      NEW.id,
      'priority_changed',
      'Zmieniono priorytet z "' || OLD.priority || '" na "' || NEW.priority || '"',
      jsonb_build_object('log_type', 'priority_changed', 'old_value', OLD.priority, 'new_value', NEW.priority),
      user_name
    );
  END IF;

  RETURN NEW;
END;
$$;

-- Update the log_issue_creation function to use reported_by
CREATE OR REPLACE FUNCTION log_issue_creation()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  user_name text;
BEGIN
  user_name := COALESCE(NEW.reported_by, 'System');

  -- Insert into issue_logs
  INSERT INTO issue_logs (issue_id, log_type, new_value, changed_by)
  VALUES (NEW.id, 'created', NEW.status, user_name);
  
  -- Insert into activity_logs
  INSERT INTO activity_logs (
    entity_type,
    entity_id,
    action_type,
    description,
    new_value,
    performed_by_email
  )
  VALUES (
    'issue',
    NEW.id,
    'created',
    'Utworzono zgłoszenie: ' || NEW.description,
    jsonb_build_object('log_type', 'created', 'old_value', null, 'new_value', NEW.status),
    user_name
  );

  RETURN NEW;
END;
$$;
