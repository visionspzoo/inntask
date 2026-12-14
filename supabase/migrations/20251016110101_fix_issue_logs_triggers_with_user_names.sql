/*
  # Fix issue logs triggers to work with text reported_by field

  1. Changes
    - Drop existing triggers and functions
    - Recreate functions that work with text reported_by field
    - Recreate triggers
    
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
BEGIN
  INSERT INTO issue_logs (issue_id, log_type, new_value, changed_by)
  VALUES (NEW.id, 'created', NEW.status, NEW.reported_by);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create function to log status and priority changes
CREATE FUNCTION log_issue_status_change()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Log status changes
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'status_changed', OLD.status, NEW.status, NEW.reported_by);
  END IF;
  
  -- Log priority changes
  IF NEW.priority IS DISTINCT FROM OLD.priority THEN
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'priority_changed', OLD.priority, NEW.priority, NEW.reported_by);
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
