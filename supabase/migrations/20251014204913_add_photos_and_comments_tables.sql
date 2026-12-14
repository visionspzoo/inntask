/*
  # Add Multiple Photos and Comments Support

  1. New Tables
    - `issue_photos`
      - `id` (uuid, primary key)
      - `issue_id` (uuid, foreign key to issues)
      - `photo_url` (text, URL to photo in storage)
      - `uploaded_by` (text, user who uploaded)
      - `created_at` (timestamptz)
      - Stores multiple photos per issue
    
    - `issue_comments`
      - `id` (uuid, primary key)
      - `issue_id` (uuid, foreign key to issues)
      - `comment` (text, comment content)
      - `photo_url` (text, optional photo with comment)
      - `created_by` (text, user who created comment)
      - `created_at` (timestamptz)
      - Stores conversation thread for each issue

  2. Changes
    - Keep existing `photo_url` in `issues` table for backward compatibility
    - Add indexes for better query performance

  3. Security
    - Enable RLS on both new tables
    - Add policies for authenticated users to:
      - Read all photos and comments
      - Create new photos and comments
    - Users can only delete their own photos and comments

  4. Notes
    - Migration is idempotent with IF NOT EXISTS checks
    - Foreign keys ensure referential integrity
    - Timestamps default to current time
*/

-- Create issue_photos table
CREATE TABLE IF NOT EXISTS issue_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid REFERENCES issues(id) ON DELETE CASCADE NOT NULL,
  photo_url text NOT NULL,
  uploaded_by text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_issue_photos_issue_id ON issue_photos(issue_id);

-- Enable RLS
ALTER TABLE issue_photos ENABLE ROW LEVEL SECURITY;

-- RLS Policies for issue_photos
CREATE POLICY "Authenticated users can view all issue photos"
  ON issue_photos FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can upload issue photos"
  ON issue_photos FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can delete their own issue photos"
  ON issue_photos FOR DELETE
  TO authenticated
  USING (uploaded_by = auth.jwt()->>'email');

-- Create issue_comments table
CREATE TABLE IF NOT EXISTS issue_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid REFERENCES issues(id) ON DELETE CASCADE NOT NULL,
  comment text NOT NULL,
  photo_url text,
  created_by text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_issue_comments_issue_id ON issue_comments(issue_id);

-- Enable RLS
ALTER TABLE issue_comments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for issue_comments
CREATE POLICY "Authenticated users can view all issue comments"
  ON issue_comments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create issue comments"
  ON issue_comments FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can delete their own issue comments"
  ON issue_comments FOR DELETE
  TO authenticated
  USING (created_by = auth.jwt()->>'email');
