/*
  # Fix issues reported_by foreign key - complete solution

  1. Changes
    - Drop the old foreign key constraint
    - Update existing issues to match user IDs from users table (by email)
    - Add new foreign key constraint pointing to users table
  
  2. Notes
    - Uses a two-step process: first drop constraint, then update data, then add constraint
*/

-- Step 1: Drop the old foreign key constraint pointing to auth.users
ALTER TABLE issues 
DROP CONSTRAINT IF EXISTS issues_reported_by_fkey;

-- Step 2: Update existing issues to use correct user IDs from users table
-- Map by email between auth.users and users table
UPDATE issues
SET reported_by = (
  SELECT u.id
  FROM users u
  JOIN auth.users au ON u.email = au.email
  WHERE au.id = issues.reported_by
  LIMIT 1
)
WHERE EXISTS (
  SELECT 1
  FROM auth.users au
  WHERE au.id = issues.reported_by
);

-- Step 3: Add new foreign key constraint pointing to users table
ALTER TABLE issues 
ADD CONSTRAINT issues_reported_by_fkey 
FOREIGN KEY (reported_by) 
REFERENCES users(id) 
ON DELETE CASCADE;
