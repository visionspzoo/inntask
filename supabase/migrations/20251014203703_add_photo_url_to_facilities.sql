/*
  # Add photo_url to facilities table

  1. Changes
    - Add `photo_url` column to facilities table
    - This will store URLs to facility images displayed as cards
  
  2. Important Notes
    - Uses IF NOT EXISTS pattern to prevent errors
    - Column is nullable as existing facilities may not have photos yet
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'facilities' AND column_name = 'photo_url'
  ) THEN
    ALTER TABLE facilities ADD COLUMN photo_url text;
  END IF;
END $$;

-- Update existing facilities with example photos from Pexels
UPDATE facilities 
SET photo_url = CASE name
  WHEN 'Budynek A' THEN 'https://images.pexels.com/photos/323705/pexels-photo-323705.jpeg?auto=compress&cs=tinysrgb&w=800'
  WHEN 'Budynek B' THEN 'https://images.pexels.com/photos/1098982/pexels-photo-1098982.jpeg?auto=compress&cs=tinysrgb&w=800'
  ELSE photo_url
END
WHERE photo_url IS NULL;
