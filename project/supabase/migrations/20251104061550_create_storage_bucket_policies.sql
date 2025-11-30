/*
  # Create Storage Bucket Policies for 3D Models

  1. Storage Policies
    - Allow authenticated users to upload files to 3d-models bucket
    - Allow authenticated users to update their uploaded files
    - Allow public read access to all files
    - Allow authenticated users to delete their files

  2. Security
    - Files in 3d-models bucket are publicly readable
    - Only authenticated users can upload/update/delete
*/

-- Allow authenticated users to insert files
CREATE POLICY "Authenticated users can upload 3D models"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = '3d-models');

-- Allow authenticated users to update their files
CREATE POLICY "Authenticated users can update 3D models"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = '3d-models');

-- Allow public read access
CREATE POLICY "Public can read 3D models"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = '3d-models');

-- Allow authenticated users to delete files
CREATE POLICY "Authenticated users can delete 3D models"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = '3d-models');
