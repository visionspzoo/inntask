/*
  # Fix issue triggers to get user name from users table

  1. Changes
    - Update log_issue_creation to get full_name from users table based on auth.uid()
    - Update log_issue_status_change to get full_name from users table based on auth.uid()
    - Triggers no longer depend on reported_by field from NEW record
    
  2. Security
    - Functions use SECURITY DEFINER to bypass RLS
    - Maintains audit trail integrity
*/

-- Drop existing triggers
DROP TRIGGER IF EXISTS trigger_log_issue_creation ON issues;
DROP TRIGGER IF EXISTS trigger_log_issue_changes ON issues;

-- Drop existing functions
DROP FUNCTION IF EXISTS log_issue_creation();
DROP FUNCTION IF EXISTS log_issue_status_change();

-- Create function to log issue creation
CREATE FUNCTION log_issue_creation()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_name TEXT;
BEGIN
  -- Get the user's full name from the users table
  SELECT full_name INTO user_name
  FROM users
  WHERE id = auth.uid();
  
  -- Use user_name if found, otherwise use email or 'Unknown'
  IF user_name IS NULL THEN
    user_name := COALESCE(NEW.reported_by, 'Unknown');
  END IF;
  
  INSERT INTO issue_logs (issue_id, log_type, new_value, changed_by)
  VALUES (NEW.id, 'created', NEW.status, user_name);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create function to log status and priority changes
CREATE FUNCTION log_issue_status_change()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_name TEXT;
BEGIN
  -- Get the user's full name from the users table
  SELECT full_name INTO user_name
  FROM users
  WHERE id = auth.uid();
  
  -- Use user_name if found, otherwise use reported_by or 'Unknown'
  IF user_name IS NULL THEN
    user_name := COALESCE(NEW.reported_by, 'Unknown');
  END IF;
  
  -- Log status changes
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'status_changed', OLD.status, NEW.status, user_name);
  END IF;
  
  -- Log priority changes
  IF NEW.priority IS DISTINCT FROM OLD.priority THEN
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'priority_changed', OLD.priority, NEW.priority, user_name);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers
CREATE TRIGGER trigger_log_issue_creation
  AFTER INSERT ON issues
  FOR EACH ROW
  EXECUTE FUNCTION log_issue_creation();

CREATE TRIGGER trigger_log_issue_changes
  AFTER UPDATE ON issues
  FOR EACH ROW
  EXECUTE FUNCTION log_issue_status_change();
