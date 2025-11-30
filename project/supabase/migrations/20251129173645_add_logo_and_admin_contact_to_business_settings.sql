/*
  # Add Logo and Admin Contact to Business Settings

  1. Changes
    - Add `logo_url` column for company logo storage
    - Add `admin_contact_email` column for login page contact
    - Add default values for existing records

  2. Notes
    - Logo will be uploaded to Supabase Storage
    - Admin email shown on login page for access requests
*/

-- Add logo_url column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'logo_url'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN logo_url text;
  END IF;
END $$;

-- Add admin_contact_email column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'admin_contact_email'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN admin_contact_email text DEFAULT 'admin@bycaliskan.com';
  END IF;
END $$;

-- Update existing records with default admin email
UPDATE business_settings 
SET admin_contact_email = 'admin@bycaliskan.com' 
WHERE admin_contact_email IS NULL;

-- Create company-logo storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('company-logo', 'company-logo', true)
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public can view company logo" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload company logo" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update company logo" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete company logo" ON storage.objects;

-- Allow public read access to company logo
CREATE POLICY "Public can view company logo"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'company-logo');

-- Allow authenticated users to upload logo
CREATE POLICY "Authenticated users can upload company logo"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'company-logo');

-- Allow authenticated users to update logo
CREATE POLICY "Authenticated users can update company logo"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'company-logo');

-- Allow authenticated users to delete old logos
CREATE POLICY "Authenticated users can delete company logo"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'company-logo');
