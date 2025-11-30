/*
  # Add eBay Scraper Columns to Loose Stones

  1. New Columns Added
    - `size_length` (numeric) - Stone length in mm
    - `size_width` (numeric) - Stone width in mm
    - `size_depth` (numeric) - Stone depth in mm
    - `treatment` (text) - Treatment type (NONE, HEATED, ENHANCED, etc.)
    - `origin` (text) - Stone origin/source country
    - `certificate` (text) - Certificate lab (GIA, IGI, etc.)
    - `certificate_number` (text) - Certificate number
    - `photo1_url` (text) - First photo URL
    - `photo2_url` (text) - Second photo URL
    - `photo3_url` (text) - Third photo URL
    - `photo4_url` (text) - Fourth photo URL
    - `source_url` (text) - Original listing URL

  2. Notes
    - All columns are nullable to support partial data
    - These columns support eBay scraping functionality
    - Maintains backward compatibility with existing records
*/

-- Add dimension columns
ALTER TABLE loose_stones 
ADD COLUMN IF NOT EXISTS size_length numeric,
ADD COLUMN IF NOT EXISTS size_width numeric,
ADD COLUMN IF NOT EXISTS size_depth numeric;

-- Add treatment and origin
ALTER TABLE loose_stones 
ADD COLUMN IF NOT EXISTS treatment text,
ADD COLUMN IF NOT EXISTS origin text;

-- Add certificate columns
ALTER TABLE loose_stones 
ADD COLUMN IF NOT EXISTS certificate text,
ADD COLUMN IF NOT EXISTS certificate_number text;

-- Add photo URLs (photo_url already exists, adding photo1-4)
ALTER TABLE loose_stones 
ADD COLUMN IF NOT EXISTS photo1_url text,
ADD COLUMN IF NOT EXISTS photo2_url text,
ADD COLUMN IF NOT EXISTS photo3_url text,
ADD COLUMN IF NOT EXISTS photo4_url text;

-- Add source URL
ALTER TABLE loose_stones 
ADD COLUMN IF NOT EXISTS source_url text;