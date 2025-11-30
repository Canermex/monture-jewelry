/*
  # Make shape column nullable in loose_stones

  1. Changes
    - Make `shape` column nullable to support incomplete scraper data
    - The scraper may not always be able to extract shape from listings

  2. Notes
    - Maintains data integrity while allowing flexible data entry
    - Shape can be filled in manually later if needed
*/

ALTER TABLE loose_stones 
ALTER COLUMN shape DROP NOT NULL;