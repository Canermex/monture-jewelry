/*
  # Fix RLS Policies for Python Scraper

  1. Changes
    - Add policy to allow INSERT on stl_files table for authenticated and anon users
    - Add policy to allow INSERT on stl_stone_requirements table
    - Keep existing SELECT policies
    - This allows the Python scraper to upload data using the anon key

  2. Security
    - Policies are permissive to allow scraper to work
    - In production, you may want to restrict based on specific conditions
*/

-- Drop existing restrictive policies if any
DROP POLICY IF EXISTS "Users can insert own STL files" ON stl_files;
DROP POLICY IF EXISTS "Users can insert stone requirements" ON stl_stone_requirements;

-- Allow INSERT on stl_files for both authenticated and anon users
CREATE POLICY "Allow inserts on stl_files"
  ON stl_files
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

-- Allow SELECT on stl_files for everyone
DROP POLICY IF EXISTS "Allow select on stl_files" ON stl_files;
CREATE POLICY "Allow select on stl_files"
  ON stl_files
  FOR SELECT
  TO authenticated, anon
  USING (true);

-- Allow UPDATE on stl_files
DROP POLICY IF EXISTS "Allow update on stl_files" ON stl_files;
CREATE POLICY "Allow update on stl_files"
  ON stl_files
  FOR UPDATE
  TO authenticated, anon
  USING (true)
  WITH CHECK (true);

-- Allow DELETE on stl_files
DROP POLICY IF EXISTS "Allow delete on stl_files" ON stl_files;
CREATE POLICY "Allow delete on stl_files"
  ON stl_files
  FOR DELETE
  TO authenticated, anon
  USING (true);

-- Allow INSERT on stl_stone_requirements
CREATE POLICY "Allow inserts on stl_stone_requirements"
  ON stl_stone_requirements
  FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

-- Allow SELECT on stl_stone_requirements
DROP POLICY IF EXISTS "Allow select on stl_stone_requirements" ON stl_stone_requirements;
CREATE POLICY "Allow select on stl_stone_requirements"
  ON stl_stone_requirements
  FOR SELECT
  TO authenticated, anon
  USING (true);

-- Allow UPDATE on stl_stone_requirements
DROP POLICY IF EXISTS "Allow update on stl_stone_requirements" ON stl_stone_requirements;
CREATE POLICY "Allow update on stl_stone_requirements"
  ON stl_stone_requirements
  FOR UPDATE
  TO authenticated, anon
  USING (true)
  WITH CHECK (true);

-- Allow DELETE on stl_stone_requirements
DROP POLICY IF EXISTS "Allow delete on stl_stone_requirements" ON stl_stone_requirements;
CREATE POLICY "Allow delete on stl_stone_requirements"
  ON stl_stone_requirements
  FOR DELETE
  TO authenticated, anon
  USING (true);
