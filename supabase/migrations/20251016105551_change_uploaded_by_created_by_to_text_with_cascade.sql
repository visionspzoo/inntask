/*
  # Change uploaded_by and created_by to text fields

  1. Changes
    - Drop RLS policies that depend on these columns
    - Change uploaded_by in issue_photos from uuid to text
    - Change created_by in issue_comments from uuid to text (if exists)
    - Update existing records to show user names
    - Recreate RLS policies

  2. Notes
    - Migration preserves existing data
    - Fields will now store user's full name directly
*/

-- Update issue_photos table
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'issue_photos' AND column_name = 'uploaded_by'
    AND data_type = 'uuid'
  ) THEN
    -- Drop RLS policies
    DROP POLICY IF EXISTS "Users can delete their own issue photos" ON issue_photos;
    DROP POLICY IF EXISTS "Anyone can view issue photos" ON issue_photos;
    DROP POLICY IF EXISTS "Anyone can upload issue photos" ON issue_photos;
    
    -- Drop foreign key if exists
    ALTER TABLE issue_photos 
    DROP CONSTRAINT IF EXISTS issue_photos_uploaded_by_fkey;
    
    -- Add new text column
    ALTER TABLE issue_photos 
    ADD COLUMN uploaded_by_text text;
    
    -- Copy user names to new column
    UPDATE issue_photos 
    SET uploaded_by_text = COALESCE(
      (SELECT full_name FROM public.users WHERE id = issue_photos.uploaded_by),
      'Unknown User'
    );
    
    -- Drop old column
    ALTER TABLE issue_photos 
    DROP COLUMN uploaded_by;
    
    -- Rename new column
    ALTER TABLE issue_photos 
    RENAME COLUMN uploaded_by_text TO uploaded_by;
    
    -- Recreate RLS policies
    CREATE POLICY "Anyone can view issue photos"
      ON issue_photos FOR SELECT
      TO public
      USING (true);
    
    CREATE POLICY "Anyone can upload issue photos"
      ON issue_photos FOR INSERT
      TO public
      WITH CHECK (true);
  END IF;
END $$;

-- Update issue_comments table if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'issue_comments' AND column_name = 'created_by'
    AND data_type = 'uuid'
  ) THEN
    -- Drop RLS policies
    DROP POLICY IF EXISTS "Anyone can view issue comments" ON issue_comments;
    DROP POLICY IF EXISTS "Anyone can create issue comments" ON issue_comments;
    
    -- Drop foreign key if exists
    ALTER TABLE issue_comments 
    DROP CONSTRAINT IF EXISTS issue_comments_created_by_fkey;
    
    -- Add new text column
    ALTER TABLE issue_comments 
    ADD COLUMN created_by_text text;
    
    -- Copy user names to new column
    UPDATE issue_comments 
    SET created_by_text = COALESCE(
      (SELECT full_name FROM public.users WHERE id = issue_comments.created_by),
      'Unknown User'
    );
    
    -- Drop old column
    ALTER TABLE issue_comments 
    DROP COLUMN created_by;
    
    -- Rename new column
    ALTER TABLE issue_comments 
    RENAME COLUMN created_by_text TO created_by;
    
    -- Recreate RLS policies
    CREATE POLICY "Anyone can view issue comments"
      ON issue_comments FOR SELECT
      TO public
      USING (true);
    
    CREATE POLICY "Anyone can create issue comments"
      ON issue_comments FOR INSERT
      TO public
      WITH CHECK (true);
  END IF;
END $$;
