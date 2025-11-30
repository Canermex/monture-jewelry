/*
  # Update STL Files Structure to Match Excel Data

  ## Changes
  1. Add missing columns to stl_files table:
    - `foto1_url` - First photo URL
    - `foto2_url` - Second photo URL  
    - `foto3_url` - Third photo URL
    - `main_stone_shape` - Primary stone shape for the design
    - `main_stone_count` - Number of main stones
    - `main_stone_size` - Size specification for main stones
    - `main_stone_approx_ct` - Approximate total carat weight
    - `ceba` - Dimensions/measurements
    - `weight_4k` - Weight in 4k gold
    - `weight_8k` - Weight in 8k gold
    - `weight_10k` - Weight in 10k gold
    - `stl_file_url` - URL to the actual STL file
    
  2. Remove old photos jsonb field (replaced with individual foto fields)

  ## Notes
  - All existing data preserved
  - Photos field kept for backward compatibility but deprecated
*/

-- Add new columns for complete STL file information
DO $$ 
BEGIN
  -- Photo URLs (matching Excel FOTO1, FOTO2, FOTO3)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'foto1_url'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN foto1_url text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'foto2_url'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN foto2_url text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'foto3_url'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN foto3_url text;
  END IF;

  -- Main stone information
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'main_stone_shape'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN main_stone_shape text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'main_stone_count'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN main_stone_count integer;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'main_stone_size'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN main_stone_size text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'main_stone_approx_ct'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN main_stone_approx_ct numeric;
  END IF;

  -- Dimensions
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'ceba'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN ceba text;
  END IF;

  -- Weights for different gold types
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'weight_4k'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN weight_4k numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'weight_8k'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN weight_8k numeric;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'weight_10k'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN weight_10k numeric;
  END IF;

  -- STL file storage
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'stl_files' AND column_name = 'stl_file_url'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN stl_file_url text;
  END IF;
END $$;

-- Create indexes for better search performance
CREATE INDEX IF NOT EXISTS idx_stl_files_main_stone_shape ON stl_files(main_stone_shape);
CREATE INDEX IF NOT EXISTS idx_stl_files_ring_size ON stl_files(ring_size);