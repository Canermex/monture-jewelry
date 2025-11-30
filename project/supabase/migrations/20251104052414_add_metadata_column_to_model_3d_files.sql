/*
  # Add metadata column to model_3d_files table

  1. Changes
    - Add `metadata` JSONB column to `model_3d_files` table
    - This column stores chunked upload information including:
      - chunked: boolean indicating if file was uploaded in chunks
      - chunks: number of chunks used
      - chunk_paths: array of storage paths for each chunk
    - Default value is empty JSONB object

  2. Purpose
    - Track chunked upload details for large files (>45MB)
    - Enable potential file reconstruction or cleanup operations
    - Provide debugging information for upload issues
*/

-- Add metadata column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'model_3d_files' AND column_name = 'metadata'
  ) THEN
    ALTER TABLE model_3d_files ADD COLUMN metadata JSONB DEFAULT '{}'::jsonb;
  END IF;
END $$;
