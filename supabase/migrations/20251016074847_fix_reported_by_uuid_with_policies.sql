/*
  # Change reported_by column to UUID with foreign key

  1. Changes
    - Add new column `reported_by_uuid` as uuid to `issues` table
    - Set existing issues to first available user (migration helper)
    - Drop old `reported_by` text column
    - Rename `reported_by_uuid` to `reported_by`
    - Add foreign key constraint to `users` table
    - Update `uploaded_by` in `issue_photos` and `issue_comments` to uuid
    - Temporarily drop and recreate RLS policies that depend on these columns

  2. Security
    - Maintains existing RLS policies
    - Ensures data integrity with foreign key constraints
*/

-- Step 1: Add new uuid column to issues table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'issues' AND column_name = 'reported_by_uuid'
  ) THEN
    ALTER TABLE issues ADD COLUMN reported_by_uuid uuid;
  END IF;
END $$;

-- Step 2: Set all existing issues to the first user in the system
UPDATE issues 
SET reported_by_uuid = (SELECT id FROM auth.users LIMIT 1)
WHERE reported_by_uuid IS NULL;

-- Step 3: Make the new column NOT NULL
ALTER TABLE issues ALTER COLUMN reported_by_uuid SET NOT NULL;

-- Step 4: Drop old column and rename new one
ALTER TABLE issues DROP COLUMN IF EXISTS reported_by;
ALTER TABLE issues RENAME COLUMN reported_by_uuid TO reported_by;

-- Step 5: Add foreign key constraint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'issues_reported_by_fkey' 
    AND table_name = 'issues'
  ) THEN
    ALTER TABLE issues 
      ADD CONSTRAINT issues_reported_by_fkey 
      FOREIGN KEY (reported_by) 
      REFERENCES auth.users(id) 
      ON DELETE CASCADE;
  END IF;
END $$;

-- Step 6: Update issue_photos table
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'issue_photos' AND column_name = 'uploaded_by'
    AND data_type = 'text'
  ) THEN
    -- Drop RLS policies that depend on uploaded_by
    DROP POLICY IF EXISTS "Users can delete their own issue photos" ON issue_photos;
    DROP POLICY IF EXISTS "Anyone can view issue photos" ON issue_photos;
    DROP POLICY IF EXISTS "Anyone can upload issue photos" ON issue_photos;
    
    -- Add new uuid column
    ALTER TABLE issue_photos ADD COLUMN uploaded_by_uuid uuid;
    
    -- Set to first user for existing records
    UPDATE issue_photos 
    SET uploaded_by_uuid = (SELECT id FROM auth.users LIMIT 1)
    WHERE uploaded_by_uuid IS NULL;
    
    -- Drop old column and rename
    ALTER TABLE issue_photos DROP COLUMN uploaded_by CASCADE;
    ALTER TABLE issue_photos RENAME COLUMN uploaded_by_uuid TO uploaded_by;
    
    -- Add foreign key
    ALTER TABLE issue_photos 
      ADD CONSTRAINT issue_photos_uploaded_by_fkey 
      FOREIGN KEY (uploaded_by) 
      REFERENCES auth.users(id) 
      ON DELETE SET NULL;
    
    -- Recreate RLS policies
    CREATE POLICY "Anyone can view issue photos"
      ON issue_photos FOR SELECT
      TO public
      USING (true);
    
    CREATE POLICY "Anyone can upload issue photos"
      ON issue_photos FOR INSERT
      TO public
      WITH CHECK (true);
    
    CREATE POLICY "Users can delete their own issue photos"
      ON issue_photos FOR DELETE
      TO public
      USING (auth.uid() = uploaded_by);
  END IF;
END $$;

-- Step 7: Update issue_comments table if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'issue_comments' AND column_name = 'created_by'
    AND data_type = 'text'
  ) THEN
    -- Drop RLS policies that might depend on created_by
    DROP POLICY IF EXISTS "Anyone can view issue comments" ON issue_comments;
    DROP POLICY IF EXISTS "Anyone can create issue comments" ON issue_comments;
    
    -- Add new uuid column
    ALTER TABLE issue_comments ADD COLUMN created_by_uuid uuid;
    
    -- Set to first user for existing records
    UPDATE issue_comments 
    SET created_by_uuid = (SELECT id FROM auth.users LIMIT 1)
    WHERE created_by_uuid IS NULL;
    
    -- Drop old column and rename
    ALTER TABLE issue_comments DROP COLUMN created_by CASCADE;
    ALTER TABLE issue_comments RENAME COLUMN created_by_uuid TO created_by;
    
    -- Add foreign key
    ALTER TABLE issue_comments 
      ADD CONSTRAINT issue_comments_created_by_fkey 
      FOREIGN KEY (created_by) 
      REFERENCES auth.users(id) 
      ON DELETE SET NULL;
    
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
