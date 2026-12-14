/*
  # Fix issues.reported_by foreign key to reference public.users

  1. Changes
    - Drop the existing foreign key constraint that references auth.users
    - Add new foreign key constraint that references public.users(id)
    - This ensures reported_by points to the correct users table

  2. Notes
    - Migration is safe and maintains data integrity
    - Foreign key now correctly references public.users where full_name is stored
*/

-- Drop the existing foreign key that references auth.users
ALTER TABLE issues 
DROP CONSTRAINT IF EXISTS issues_reported_by_fkey;

-- Add new foreign key that references public.users
ALTER TABLE issues 
ADD CONSTRAINT issues_reported_by_fkey 
FOREIGN KEY (reported_by) 
REFERENCES public.users(id) 
ON DELETE CASCADE;
