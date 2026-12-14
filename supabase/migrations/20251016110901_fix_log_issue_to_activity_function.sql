/*
  # Fix log_issue_to_activity function to work with text reported_by

  1. Changes
    - Update log_issue_to_activity to correctly get reported_by as TEXT from issues table
    - Remove incorrect NEW.reported_by reference (NEW is from issue_logs, not issues)
    - Get reported_by by joining with issues table
    
  2. Security
    - Functions use SECURITY DEFINER to bypass RLS
    - Maintains audit trail integrity
*/

-- Drop and recreate the function
DROP FUNCTION IF EXISTS log_issue_to_activity() CASCADE;

CREATE FUNCTION log_issue_to_activity()
RETURNS TRIGGER
SECURITY DEFINER
AS $$
DECLARE
  user_email TEXT;
  user_name TEXT;
  issue_description TEXT;
  reported_by_name TEXT;
BEGIN
  -- Get issue details including reported_by
  SELECT description, reported_by 
  INTO issue_description, reported_by_name
  FROM issues 
  WHERE id = NEW.issue_id;
  
  -- Try to get user email from users table using the reported_by name or changed_by name
  SELECT email, full_name 
  INTO user_email, user_name
  FROM users 
  WHERE full_name = NEW.changed_by OR email = NEW.changed_by
  LIMIT 1;
  
  IF TG_OP = 'INSERT' THEN
    -- Log to activity_logs
    INSERT INTO activity_logs (
      entity_type,
      entity_id,
      action_type,
      description,
      new_value,
      performed_by,
      performed_by_email
    ) VALUES (
      'issue',
      NEW.issue_id,
      NEW.log_type,
      CASE NEW.log_type
        WHEN 'created' THEN 'Utworzono zgłoszenie: ' || COALESCE(LEFT(issue_description, 50), 'Brak opisu')
        WHEN 'status_changed' THEN 'Zmieniono status z "' || COALESCE(NEW.old_value, '') || '" na "' || NEW.new_value || '"'
        WHEN 'priority_changed' THEN 'Zmieniono priorytet z "' || COALESCE(NEW.old_value, '') || '" na "' || NEW.new_value || '"'
        ELSE 'Zmiana w zgłoszeniu'
      END,
      jsonb_build_object(
        'log_type', NEW.log_type,
        'old_value', NEW.old_value,
        'new_value', NEW.new_value
      ),
      (SELECT id FROM users WHERE email = NEW.changed_by OR full_name = NEW.changed_by LIMIT 1),
      user_email
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate the trigger
CREATE TRIGGER trigger_sync_issue_logs_to_activity
  AFTER INSERT ON issue_logs
  FOR EACH ROW
  EXECUTE FUNCTION log_issue_to_activity();
