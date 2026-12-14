/*
  # Fix Issue Logs RLS for Triggers

  1. Changes
    - Make trigger functions run with SECURITY DEFINER to bypass RLS
    - This allows automatic logging to work properly
    - Users still cannot manually insert/update/delete logs directly

  2. Security
    - Triggers run as function owner (superuser) not as invoking user
    - RLS still prevents direct user manipulation of logs
    - Only SELECT policy exists for users

  3. Notes
    - This is the standard pattern for audit/log tables
    - Maintains data integrity while allowing automatic logging
*/

-- Update log_issue_creation function with SECURITY DEFINER
CREATE OR REPLACE FUNCTION log_issue_creation()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO issue_logs (issue_id, log_type, new_value, changed_by, created_at)
  VALUES (NEW.id, 'created', NEW.status, NEW.reported_by, NEW.created_at);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update log_issue_status_change function with SECURITY DEFINER
CREATE OR REPLACE FUNCTION log_issue_status_change()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status != OLD.status THEN
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'status_changed', OLD.status, NEW.status, NEW.reported_by);
  END IF;
  
  IF NEW.priority != OLD.priority THEN
    INSERT INTO issue_logs (issue_id, log_type, old_value, new_value, changed_by)
    VALUES (NEW.id, 'priority_changed', OLD.priority, NEW.priority, NEW.reported_by);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
