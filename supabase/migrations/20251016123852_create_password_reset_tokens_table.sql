/*
  # Create password reset tokens table

  1. New Tables
    - `password_reset_tokens`
      - `id` (uuid, primary key) - Unique token identifier
      - `user_id` (uuid) - Reference to users table
      - `token` (text, unique) - Reset token
      - `expires_at` (timestamptz) - Token expiration time
      - `used` (boolean) - Whether token has been used
      - `created_at` (timestamptz) - Token creation time

  2. Security
    - Enable RLS on `password_reset_tokens` table
    - Add policies for secure access
    - Tokens expire after 1 hour
    - Add automatic cleanup of expired tokens

  3. Functions
    - Function to generate reset tokens
    - Function to verify and use reset tokens
    - Function to update password with valid token
*/

-- Create password reset tokens table
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '1 hour'),
  used boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;

-- Policies (very restrictive - only backend functions should access this)
CREATE POLICY "Service role can manage reset tokens"
  ON password_reset_tokens
  FOR ALL
  USING (false);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);

-- Function to generate a password reset token
CREATE OR REPLACE FUNCTION generate_password_reset_token(user_email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id uuid;
  v_token text;
  v_expires_at timestamptz;
BEGIN
  -- Find user by email
  SELECT id INTO v_user_id
  FROM users
  WHERE email = user_email;

  -- Return error if user not found
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'User not found'
    );
  END IF;

  -- Invalidate any existing tokens for this user
  UPDATE password_reset_tokens
  SET used = true
  WHERE user_id = v_user_id AND used = false;

  -- Generate a random token (32 characters)
  v_token := encode(gen_random_bytes(24), 'base64');
  v_token := replace(replace(replace(v_token, '/', '_'), '+', '-'), '=', '');
  
  v_expires_at := now() + interval '1 hour';

  -- Insert new token
  INSERT INTO password_reset_tokens (user_id, token, expires_at)
  VALUES (v_user_id, v_token, v_expires_at);

  -- Return success with token
  RETURN jsonb_build_object(
    'success', true,
    'token', v_token,
    'user_email', user_email,
    'expires_at', v_expires_at
  );
END;
$$;

-- Function to verify reset token
CREATE OR REPLACE FUNCTION verify_reset_token(reset_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id uuid;
  v_user_email text;
  v_expires_at timestamptz;
  v_used boolean;
BEGIN
  -- Find token
  SELECT 
    prt.user_id,
    u.email,
    prt.expires_at,
    prt.used
  INTO 
    v_user_id,
    v_user_email,
    v_expires_at,
    v_used
  FROM password_reset_tokens prt
  JOIN users u ON u.id = prt.user_id
  WHERE prt.token = reset_token;

  -- Check if token exists
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Invalid token'
    );
  END IF;

  -- Check if token is already used
  IF v_used THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Token already used'
    );
  END IF;

  -- Check if token is expired
  IF v_expires_at < now() THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', 'Token expired'
    );
  END IF;

  -- Token is valid
  RETURN jsonb_build_object(
    'valid', true,
    'user_id', v_user_id,
    'user_email', v_user_email
  );
END;
$$;

-- Function to reset password with token
CREATE OR REPLACE FUNCTION reset_password_with_token(
  reset_token text,
  new_password text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id uuid;
  v_password_hash text;
  v_token_valid jsonb;
BEGIN
  -- Verify token
  v_token_valid := verify_reset_token(reset_token);

  IF NOT (v_token_valid->>'valid')::boolean THEN
    RETURN v_token_valid;
  END IF;

  v_user_id := (v_token_valid->>'user_id')::uuid;

  -- Hash the new password
  v_password_hash := crypt(new_password, gen_salt('bf'));

  -- Update user password
  UPDATE users
  SET password_hash = v_password_hash
  WHERE id = v_user_id;

  -- Mark token as used
  UPDATE password_reset_tokens
  SET used = true
  WHERE token = reset_token;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Password updated successfully'
  );
END;
$$;

-- Function to cleanup expired tokens (can be called periodically)
CREATE OR REPLACE FUNCTION cleanup_expired_reset_tokens()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM password_reset_tokens
  WHERE expires_at < now() - interval '24 hours';
END;
$$;