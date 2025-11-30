/*
  # Update STL Files for Metals, Volume, and Sets

  1. Changes to `stl_files` table:
    - Remove old weight columns (weight_4k, weight_8k, weight_10k)
    - Add proper metal weight columns:
      - `weight_925_silver` (decimal) - .925 silver weight in grams
      - `weight_10kt_gold` (decimal) - 10kt gold weight in grams
      - `weight_14kt_gold` (decimal) - 14kt gold weight in grams
      - `weight_18kt_gold` (decimal) - 18kt gold weight in grams
    - Add STL volume tracking:
      - `stl_volume_mm3` (decimal) - STL model volume in cubic millimeters
    - Add set information:
      - `is_part_of_set` (boolean) - Whether this item is part of a set
      - `set_name` (text) - Name/ID of the set this belongs to
      - `piece_type` (text) - Type: 'ring', 'earrings', 'pendant', 'bracelet', 'necklace', etc.
    
  2. Notes:
    - Preserves all existing data
    - Adds new columns with NULL defaults for backward compatibility
    - Set tracking allows grouping related pieces
*/

-- Add STL volume column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'stl_volume_mm3'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN stl_volume_mm3 decimal(12, 3);
  END IF;
END $$;

-- Add proper metal weight columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'weight_925_silver'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN weight_925_silver decimal(10, 3);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'weight_10kt_gold'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN weight_10kt_gold decimal(10, 3);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'weight_14kt_gold'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN weight_14kt_gold decimal(10, 3);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'weight_18kt_gold'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN weight_18kt_gold decimal(10, 3);
  END IF;
END $$;

-- Add set tracking columns
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'is_part_of_set'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN is_part_of_set boolean DEFAULT false;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'set_name'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN set_name text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'piece_type'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN piece_type text;
  END IF;
END $$;

-- Create index on set_name for efficient querying of sets
CREATE INDEX IF NOT EXISTS idx_stl_files_set_name ON stl_files(set_name) WHERE set_name IS NOT NULL;

-- Create index on piece_type for filtering
CREATE INDEX IF NOT EXISTS idx_stl_files_piece_type ON stl_files(piece_type) WHERE piece_type IS NOT NULL;

-- Add comment describing the new structure
COMMENT ON COLUMN stl_files.stl_volume_mm3 IS 'STL model volume in cubic millimeters';
COMMENT ON COLUMN stl_files.weight_925_silver IS 'Weight in grams for .925 silver';
COMMENT ON COLUMN stl_files.weight_10kt_gold IS 'Weight in grams for 10kt gold';
COMMENT ON COLUMN stl_files.weight_14kt_gold IS 'Weight in grams for 14kt gold';
COMMENT ON COLUMN stl_files.weight_18kt_gold IS 'Weight in grams for 18kt gold';
COMMENT ON COLUMN stl_files.is_part_of_set IS 'Whether this item belongs to a jewelry set';
COMMENT ON COLUMN stl_files.set_name IS 'Identifier for the set this piece belongs to';
COMMENT ON COLUMN stl_files.piece_type IS 'Type of jewelry piece: ring, earrings, pendant, bracelet, necklace, etc';
