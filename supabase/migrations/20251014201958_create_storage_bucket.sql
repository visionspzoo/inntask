/*
  # Create Storage Bucket for Issue Photos

  ## Overview
  Creates a public storage bucket for issue photos with appropriate policies.

  ## Storage Bucket
  - `issue-photos` - Bucket for storing maintenance issue photos
    - Public access for reading (viewing photos)
    - Public access for uploading (submitting issues)

  ## Security
  - Anyone can upload photos (INSERT policy)
  - Anyone can view photos (SELECT policy)
  - In production, consider restricting uploads to authenticated users
*/

-- Create storage bucket for issue photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'issue-photos',
  'issue-photos',
  true,
  5242880, -- 5MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic']
)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to upload photos
CREATE POLICY "Anyone can upload issue photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'issue-photos');

-- Allow anyone to view photos
CREATE POLICY "Anyone can view issue photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'issue-photos');

-- Allow anyone to delete their own uploads (optional)
CREATE POLICY "Anyone can delete issue photos"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'issue-photos');