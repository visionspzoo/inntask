/*
  # Create Activity Logs System

  1. Overview
    - Creates a comprehensive activity logging system for users and issues
    - Tracks user authentication, profile changes, and administrative actions
    - Extends existing issue_logs table functionality
    - Provides centralized audit trail for the entire system

  2. New Tables
    - `activity_logs`
      - `id` (uuid, primary key) - Unique log entry identifier
      - `entity_type` (text) - Type of entity: 'user', 'issue', 'facility', 'floor', 'room'
      - `entity_id` (uuid) - ID of the entity being logged
      - `action_type` (text) - Type of action: 'created', 'updated', 'deleted', 'login', 'logout', 'status_changed', etc.
      - `description` (text) - Human-readable description of the action
      - `old_value` (jsonb, nullable) - Previous state (for updates)
      - `new_value` (jsonb, nullable) - New state
      - `performed_by` (uuid, nullable) - User who performed the action
      - `performed_by_email` (text) - Email of user who performed the action
      - `ip_address` (text, nullable) - IP address of the request
      - `user_agent` (text, nullable) - Browser/client information
      - `created_at` (timestamptz) - When the action occurred

  3. Security
    - Enable RLS on `activity_logs` table
    - Administrators can view all logs
    - Regular users cannot access logs
    - System can insert logs without restrictions (via triggers)

  4. Indexes
    - Fast queries by entity_type and entity_id
    - Fast queries by performed_by
    - Fast queries by created_at (for time-based filtering)

  5. Notes
    - Migration is idempotent with IF NOT EXISTS checks
    - Logs are append-only for audit trail integrity
    - JSONB format allows flexible data storage for different entity types
    - Extends existing issue_logs functionality with more comprehensive tracking
*/

-- Create activity_logs table
CREATE TABLE IF NOT EXISTS activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (entity_type IN ('user', 'issue', 'facility', 'floor', 'room')),
  entity_id uuid NOT NULL,
  action_type text NOT NULL,
  description text NOT NULL,
  old_value jsonb,
  new_value jsonb,
  performed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  performed_by_email text,
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON activity_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_performed_by ON activity_logs(performed_by);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_action_type ON activity_logs(action_type);

-- Enable RLS
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Only administrators can view all logs
CREATE POLICY "Administrators can view all activity logs"
  ON activity_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'administrator'
    )
  );

-- RLS Policy: System can insert logs (no restrictions for triggers)
CREATE POLICY "Allow system to insert activity logs"
  ON activity_logs FOR INSERT
  WITH CHECK (true);

-- Function to log user creation
CREATE OR REPLACE FUNCTION log_user_creation()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO activity_logs (
    entity_type,
    entity_id,
    action_type,
    description,
    new_value,
    performed_by_email,
    created_at
  ) VALUES (
    'user',
    NEW.id,
    'created',
    'Nowy użytkownik: ' || COALESCE(NEW.full_name, NEW.email),
    jsonb_build_object(
      'email', NEW.email,
      'full_name', NEW.full_name,
      'role', NEW.role
    ),
    NEW.email,
    NEW.created_at
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for user creation
DROP TRIGGER IF EXISTS trigger_log_user_creation ON users;
CREATE TRIGGER trigger_log_user_creation
  AFTER INSERT ON users
  FOR EACH ROW
  EXECUTE FUNCTION log_user_creation();

-- Function to log user updates
CREATE OR REPLACE FUNCTION log_user_update()
RETURNS TRIGGER AS $$
DECLARE
  changes text[];
  change_description text;
BEGIN
  changes := ARRAY[]::text[];
  
  IF OLD.email != NEW.email THEN
    changes := array_append(changes, 'email');
  END IF;
  
  IF COALESCE(OLD.full_name, '') != COALESCE(NEW.full_name, '') THEN
    changes := array_append(changes, 'imię i nazwisko');
  END IF;
  
  IF OLD.role != NEW.role THEN
    changes := array_append(changes, 'rola');
  END IF;
  
  IF COALESCE(OLD.phone, '') != COALESCE(NEW.phone, '') THEN
    changes := array_append(changes, 'telefon');
  END IF;
  
  IF array_length(changes, 1) > 0 THEN
    change_description := 'Zaktualizowano użytkownika: ' || array_to_string(changes, ', ');
    
    INSERT INTO activity_logs (
      entity_type,
      entity_id,
      action_type,
      description,
      old_value,
      new_value,
      performed_by,
      performed_by_email
    ) VALUES (
      'user',
      NEW.id,
      'updated',
      change_description,
      jsonb_build_object(
        'email', OLD.email,
        'full_name', OLD.full_name,
        'role', OLD.role,
        'phone', OLD.phone
      ),
      jsonb_build_object(
        'email', NEW.email,
        'full_name', NEW.full_name,
        'role', NEW.role,
        'phone', NEW.phone
      ),
      NEW.id,
      NEW.email
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for user updates
DROP TRIGGER IF EXISTS trigger_log_user_update ON users;
CREATE TRIGGER trigger_log_user_update
  AFTER UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION log_user_update();

-- Function to log user deletion
CREATE OR REPLACE FUNCTION log_user_deletion()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO activity_logs (
    entity_type,
    entity_id,
    action_type,
    description,
    old_value,
    performed_by_email
  ) VALUES (
    'user',
    OLD.id,
    'deleted',
    'Usunięto użytkownika: ' || COALESCE(OLD.full_name, OLD.email),
    jsonb_build_object(
      'email', OLD.email,
      'full_name', OLD.full_name,
      'role', OLD.role
    ),
    OLD.email
  );
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for user deletion
DROP TRIGGER IF EXISTS trigger_log_user_deletion ON users;
CREATE TRIGGER trigger_log_user_deletion
  BEFORE DELETE ON users
  FOR EACH ROW
  EXECUTE FUNCTION log_user_deletion();

-- Function to log issue changes to activity_logs
CREATE OR REPLACE FUNCTION log_issue_to_activity()
RETURNS TRIGGER AS $$
DECLARE
  user_email text;
  user_name text;
  issue_description text;
BEGIN
  -- Get user details
  SELECT email, full_name INTO user_email, user_name
  FROM users WHERE id = NEW.reported_by;
  
  -- Get issue description
  SELECT description INTO issue_description FROM issues WHERE id = NEW.issue_id LIMIT 50;
  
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to sync issue_logs to activity_logs
DROP TRIGGER IF EXISTS trigger_sync_issue_logs_to_activity ON issue_logs;
CREATE TRIGGER trigger_sync_issue_logs_to_activity
  AFTER INSERT ON issue_logs
  FOR EACH ROW
  EXECUTE FUNCTION log_issue_to_activity();
