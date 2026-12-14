/*
  # Fix Issue Logs RLS with Security Definer

  1. Changes
    - Update trigger functions to use SECURITY DEFINER
    - This allows triggers to bypass RLS and insert into issue_logs
    - Functions run with privileges of the function owner (postgres)

  2. Security
    - Functions are still secure because they're only called by triggers
    - Users cannot call these functions directly
    - Maintains audit trail integrity
*/

-- Update function to log issue creation with SECURITY DEFINER
CREATE OR REPLACE FUNCTION log_issue_creation()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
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

-- Update function to log status and priority changes with SECURITY DEFINER
CREATE OR REPLACE FUNCTION log_issue_status_change()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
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
