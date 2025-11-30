/*
  # Add source URL field to stl_files table

  1. Changes
    - Add `source_url` column to `stl_files` table
      - Stores the original product page URL (CGTrader, Thingiverse, etc.)
      - Separate from `stl_file_url` which should only contain actual 3D file URLs
      - Nullable text field for optional reference
  
  2. Purpose
    - Preserve the original product page URL for reference
    - Keep it separate from the actual 3D file URL to avoid confusion
    - Allows users to revisit the original source if needed
*/

-- Add source_url column to stl_files table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'source_url'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN source_url text;
    
    COMMENT ON COLUMN stl_files.source_url IS 'Original product page URL (e.g., CGTrader, Thingiverse)';
  END IF;
END $$;