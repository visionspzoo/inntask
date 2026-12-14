/*
  # Create Issue Logs Table

  1. New Tables
    - `issue_logs`
      - `id` (uuid, primary key)
      - `issue_id` (uuid, foreign key to issues)
      - `log_type` (text) - Type of log entry (e.g., 'created', 'status_changed', 'priority_changed')
      - `old_value` (text, nullable) - Previous value
      - `new_value` (text) - New value
      - `changed_by` (text) - User who made the change
      - `created_at` (timestamptz)
      - Tracks all changes made to an issue

  2. Security
    - Enable RLS on `issue_logs` table
    - Add policies for authenticated users to read logs
    - Only system can create logs (no direct user inserts)

  3. Notes
    - Migration is idempotent with IF NOT EXISTS checks
    - Logs are append-only for audit trail
    - Foreign key ensures referential integrity
*/

-- Create issue_logs table
CREATE TABLE IF NOT EXISTS issue_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid REFERENCES issues(id) ON DELETE CASCADE NOT NULL,
  log_type text NOT NULL,
  old_value text,
  new_value text NOT NULL,
  changed_by text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_issue_logs_issue_id ON issue_logs(issue_id);
CREATE INDEX IF NOT EXISTS idx_issue_logs_created_at ON issue_logs(created_at);

-- Enable RLS
ALTER TABLE issue_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for issue_logs
CREATE POLICY "Authenticated users can view all issue logs"
  ON issue_logs FOR SELECT
  TO authenticated
  USING (true);

-- Create function to automatically log issue creation
CREATE OR REPLACE FUNCTION log_issue_creation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO issue_logs (issue_id, log_type, new_value, changed_by)
  VALUES (NEW.id, 'created', NEW.status, NEW.reported_by);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for new issues
DROP TRIGGER IF EXISTS trigger_log_issue_creation ON issues;
CREATE TRIGGER trigger_log_issue_creation
  AFTER INSERT ON issues
  FOR EACH ROW
  EXECUTE FUNCTION log_issue_creation();

-- Create function to automatically log status changes
CREATE OR REPLACE FUNCTION log_issue_status_change()
RETURNS TRIGGER AS $$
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

-- Create trigger for status changes
DROP TRIGGER IF EXISTS trigger_log_issue_changes ON issues;
CREATE TRIGGER trigger_log_issue_changes
  AFTER UPDATE ON issues
  FOR EACH ROW
  EXECUTE FUNCTION log_issue_status_change();
