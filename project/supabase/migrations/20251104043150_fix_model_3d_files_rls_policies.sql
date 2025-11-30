/*
  # Fix RLS Policies for model_3d_files
  
  1. Changes
    - Drop existing restrictive policies
    - Create new policies that allow both authenticated and anon users
    - This is an admin system, so we allow full access
  
  2. Security
    - Allow SELECT for authenticated and anon
    - Allow INSERT for authenticated and anon
    - Allow UPDATE for authenticated and anon
    - Allow DELETE for authenticated and anon
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Authenticated users can view 3D files" ON model_3d_files;
DROP POLICY IF EXISTS "Authenticated users can insert 3D files" ON model_3d_files;
DROP POLICY IF EXISTS "Authenticated users can update 3D files" ON model_3d_files;
DROP POLICY IF EXISTS "Authenticated users can delete 3D files" ON model_3d_files;

-- Create new permissive policies
CREATE POLICY "Allow all to view 3D files"
  ON model_3d_files FOR SELECT
  USING (true);

CREATE POLICY "Allow all to insert 3D files"
  ON model_3d_files FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow all to update 3D files"
  ON model_3d_files FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all to delete 3D files"
  ON model_3d_files FOR DELETE
  USING (true);
