/*
  # Allow Public Access to Business Settings

  1. Changes
    - Add policies to allow public read and write access to business_settings
    - This enables the application to function without authentication
    - Useful for single-user or internal business management systems

  2. Security Notes
    - This assumes the application is used in a trusted internal environment
    - For multi-tenant applications, authentication should be implemented
    - Settings can be managed by anyone with access to the application
*/

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Users can view own business settings" ON business_settings;
DROP POLICY IF EXISTS "Users can insert own business settings" ON business_settings;
DROP POLICY IF EXISTS "Users can update own business settings" ON business_settings;
DROP POLICY IF EXISTS "Users can delete own business settings" ON business_settings;

-- Allow public read access to business settings
CREATE POLICY "Allow public read access to business settings"
  ON business_settings
  FOR SELECT
  TO public
  USING (true);

-- Allow public insert access to business settings
CREATE POLICY "Allow public insert access to business settings"
  ON business_settings
  FOR INSERT
  TO public
  WITH CHECK (true);

-- Allow public update access to business settings
CREATE POLICY "Allow public update access to business settings"
  ON business_settings
  FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

-- Allow public delete access to business settings
CREATE POLICY "Allow public delete access to business settings"
  ON business_settings
  FOR DELETE
  TO public
  USING (true);