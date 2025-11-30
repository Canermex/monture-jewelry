/*
  # Add inventory tracking for loose stones

  1. Changes to `loose_stones` table
    - Add `quantity_available` field - tracks how many are available
    - Add `quantity_reserved` field - tracks how many are reserved in pending orders
    - Add `quantity_used` field - tracks how many have been used in completed orders
    - Add `status` field - tracks if stone is available, reserved, or sold
    
  2. Notes
    - When a stone is added to a pending order, increment `quantity_reserved`
    - When an order is completed, move from `quantity_reserved` to `quantity_used`
    - When an order is cancelled, decrement `quantity_reserved`
    - `quantity_available` = total quantity - quantity_reserved - quantity_used
*/

-- Add inventory tracking fields to loose_stones
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'loose_stones' AND column_name = 'quantity_available'
  ) THEN
    ALTER TABLE loose_stones ADD COLUMN quantity_available integer DEFAULT 1;
    COMMENT ON COLUMN loose_stones.quantity_available IS 'Number of stones available in inventory';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'loose_stones' AND column_name = 'quantity_reserved'
  ) THEN
    ALTER TABLE loose_stones ADD COLUMN quantity_reserved integer DEFAULT 0;
    COMMENT ON COLUMN loose_stones.quantity_reserved IS 'Number of stones reserved in pending orders';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'loose_stones' AND column_name = 'quantity_used'
  ) THEN
    ALTER TABLE loose_stones ADD COLUMN quantity_used integer DEFAULT 0;
    COMMENT ON COLUMN loose_stones.quantity_used IS 'Number of stones used in completed orders';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'loose_stones' AND column_name = 'inventory_status'
  ) THEN
    ALTER TABLE loose_stones ADD COLUMN inventory_status text DEFAULT 'AVAILABLE' 
      CHECK (inventory_status IN ('AVAILABLE', 'RESERVED', 'SOLD', 'OUT_OF_STOCK'));
    COMMENT ON COLUMN loose_stones.inventory_status IS 'Current inventory status of the stone';
  END IF;
END $$;

-- Update existing stones to have quantity_available = 1 if not set
UPDATE loose_stones 
SET quantity_available = 1 
WHERE quantity_available IS NULL OR quantity_available = 0;

-- Create function to auto-update inventory status based on quantities
CREATE OR REPLACE FUNCTION update_stone_inventory_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Calculate available quantity
  NEW.quantity_available := GREATEST(0, 
    COALESCE(NEW.quantity_available, 1) - COALESCE(NEW.quantity_reserved, 0) - COALESCE(NEW.quantity_used, 0)
  );

  -- Update status based on quantities
  IF NEW.quantity_available <= 0 THEN
    IF NEW.quantity_used > 0 THEN
      NEW.inventory_status := 'SOLD';
    ELSE
      NEW.inventory_status := 'OUT_OF_STOCK';
    END IF;
  ELSIF NEW.quantity_reserved > 0 THEN
    NEW.inventory_status := 'RESERVED';
  ELSE
    NEW.inventory_status := 'AVAILABLE';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update status
DROP TRIGGER IF EXISTS trigger_update_stone_inventory_status ON loose_stones;
CREATE TRIGGER trigger_update_stone_inventory_status
  BEFORE INSERT OR UPDATE ON loose_stones
  FOR EACH ROW
  EXECUTE FUNCTION update_stone_inventory_status();

-- Add index for inventory queries
CREATE INDEX IF NOT EXISTS idx_loose_stones_inventory_status ON loose_stones(inventory_status);
CREATE INDEX IF NOT EXISTS idx_loose_stones_quantity_available ON loose_stones(quantity_available);
