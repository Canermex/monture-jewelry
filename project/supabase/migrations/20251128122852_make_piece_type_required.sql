/*
  # Make piece_type required and add default

  This migration ensures all jewelry items have a defined type.

  1. Changes
    - Make piece_type NOT NULL with default 'Ring'
    - This ensures all items are properly categorized
    
  2. Notes
    - All existing NULL values were already updated to 'Ring'
    - New items will default to 'Ring' if not specified
*/

-- Make piece_type NOT NULL with default
ALTER TABLE stl_files 
ALTER COLUMN piece_type SET DEFAULT 'Ring',
ALTER COLUMN piece_type SET NOT NULL;