/*
  # Add Contact Information to Facilities

  1. Changes
    - Add contact fields to `facilities` table
      - `manager_name` (text, nullable) - Name of facility manager
      - `manager_phone` (text, nullable) - Phone number
      - `manager_email` (text, nullable) - Email address
      - `manager_notes` (text, nullable) - Additional notes

  2. Notes
    - Migration is idempotent with IF NOT EXISTS checks
    - All fields are nullable to allow gradual data entry
    - No default values to avoid confusion
*/

-- Add manager_name column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'facilities' AND column_name = 'manager_name'
  ) THEN
    ALTER TABLE facilities ADD COLUMN manager_name text;
  END IF;
END $$;

-- Add manager_phone column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'facilities' AND column_name = 'manager_phone'
  ) THEN
    ALTER TABLE facilities ADD COLUMN manager_phone text;
  END IF;
END $$;

-- Add manager_email column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'facilities' AND column_name = 'manager_email'
  ) THEN
    ALTER TABLE facilities ADD COLUMN manager_email text;
  END IF;
END $$;

-- Add manager_notes column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'facilities' AND column_name = 'manager_notes'
  ) THEN
    ALTER TABLE facilities ADD COLUMN manager_notes text;
  END IF;
END $$;
