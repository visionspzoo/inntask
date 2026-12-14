/*
  # Fix Issue Creation Log Timestamp

  1. Changes
    - Update trigger function to preserve issue creation timestamp in logs
    - Ensures first log entry shows actual issue creation time, not trigger execution time

  2. Notes
    - Migration is idempotent
    - Replaces existing function
*/

-- Update function to use issue's created_at timestamp
CREATE OR REPLACE FUNCTION log_issue_creation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO issue_logs (issue_id, log_type, new_value, changed_by, created_at)
  VALUES (NEW.id, 'created', NEW.status, NEW.reported_by, NEW.created_at);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
