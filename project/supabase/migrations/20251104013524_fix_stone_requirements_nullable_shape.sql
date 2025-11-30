/*
  # Fix Stone Requirements - Make Shape Nullable

  ## Changes
    - Modify `stl_stone_requirements` table to allow NULL values in `shape` column
    - This allows the scraper to save stone requirements even when shape cannot be determined
    - The scraper will still attempt to extract shape, but won't fail if it's missing

  ## Rationale
    - Some CGTrader models don't have clear shape information in their descriptions
    - It's better to save partial stone data than to fail completely
    - Frontend UI can handle displaying "Unknown" or "Not Specified" for missing shapes

  ## Important Notes
    1. Existing records are not affected (they already have shapes)
    2. The scraper will be updated to provide default values when possible
    3. This maintains data integrity while allowing flexibility
*/

-- Make shape column nullable
ALTER TABLE stl_stone_requirements 
ALTER COLUMN shape DROP NOT NULL;

-- Add a comment to document this change
COMMENT ON COLUMN stl_stone_requirements.shape IS 'Stone shape (ROUND, OVAL, etc). Nullable to allow incomplete data from scrapers.';