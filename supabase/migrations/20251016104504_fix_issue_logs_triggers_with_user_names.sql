/*
  # Fix Issue Logs Triggers to Use User Names

  1. Changes
    - Update `log_issue_creation()` function to fetch user's full name from `users` table
    - Update `log_issue_status_change()` function to fetch user's full name from `users` table
    - Handles cases where user might not be found (falls back to 'System')

  2. Notes
    - Triggers now properly log user names instead of trying to use UUID directly
    - Migration is safe and updates existing functions
*/

-- Update function to log issue creation with user name
CREATE OR REPLACE FUNCTION log_issue_creation()
RETURNS TRIGGER AS $$
DECLARE
  user_name text;
BEGIN
  -- Get the user's full name from the users table
  SELECT full_name INTO user_name
  FROM users
  WHERE id = NEW.reported_by;
  
  -- Fallback to 'System' if user not found
  IF user_name IS NULL THEN
    user_name := 'System';
  END IF;
  
  INSERT INTO issue_logs (issue_id, log_type, new_value, changed_by)
  VALUES (NEW.id, 'created', NEW.status, user_name);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update function to log status and priority changes with user name
CREATE OR REPLACE FUNCTION log_issue_status_change()
RETURNS TRIGGER AS $$
DECLARE
  user_name text;
BEGIN
  -- Get the user's full name from the users table
  SELECT full_name INTO user_name
  FROM users
  WHERE id = NEW.reported_by;
  
  -- Fallback to 'System' if user not found
  IF user_name IS NULL THEN
    user_name := 'System';
  END IF;
  
  -- Log status changes
  IF NEW.status != OLD.status THEN
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'status_changed', OLD.status, NEW.status, user_name);
  END IF;
  
  -- Log priority changes
  IF NEW.priority != OLD.priority THEN
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'priority_changed', OLD.priority, NEW.priority, user_name);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
