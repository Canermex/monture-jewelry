/*
  # Rename fabrication_orders to workshop_orders
  
  1. Changes
    - Rename table from `fabrication_orders` to `workshop_orders`
    - Add new columns for improved order form:
      - `jewelry_type` (ring, earrings, pendant, bracelet, etc)
      - `metal_karat` (10kt, 14kt, 18kt, 925 silver)
      - `metal_color` (yellow, white, rose, etc)
      - `special_instructions` (detailed fabrication notes)
      - `estimated_weight` (calculated metal weight)
    
  2. Security
    - Maintain existing RLS policies with updated table name
    
  3. Notes
    - All foreign key references will be automatically updated
    - Existing data is preserved during rename
    - New columns are nullable for backward compatibility
*/

-- Rename the table
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'fabrication_orders'
  ) THEN
    ALTER TABLE fabrication_orders RENAME TO workshop_orders;
  END IF;
END $$;

-- Add new columns for enhanced order form
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'workshop_orders' 
    AND column_name = 'jewelry_type'
  ) THEN
    ALTER TABLE workshop_orders ADD COLUMN jewelry_type text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'workshop_orders' 
    AND column_name = 'metal_karat'
  ) THEN
    ALTER TABLE workshop_orders ADD COLUMN metal_karat text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'workshop_orders' 
    AND column_name = 'metal_color'
  ) THEN
    ALTER TABLE workshop_orders ADD COLUMN metal_color text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'workshop_orders' 
    AND column_name = 'special_instructions'
  ) THEN
    ALTER TABLE workshop_orders ADD COLUMN special_instructions text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'workshop_orders' 
    AND column_name = 'estimated_weight'
  ) THEN
    ALTER TABLE workshop_orders ADD COLUMN estimated_weight numeric;
  END IF;
END $$;

-- Recreate RLS policies with new table name
DROP POLICY IF EXISTS "Enable read access for all users" ON workshop_orders;
DROP POLICY IF EXISTS "Enable insert for all users" ON workshop_orders;
DROP POLICY IF EXISTS "Enable update for all users" ON workshop_orders;
DROP POLICY IF EXISTS "Enable delete for all users" ON workshop_orders;

CREATE POLICY "Enable read access for all users"
  ON workshop_orders FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Enable insert for all users"
  ON workshop_orders FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Enable update for all users"
  ON workshop_orders FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable delete for all users"
  ON workshop_orders FOR DELETE
  TO public
  USING (true);
