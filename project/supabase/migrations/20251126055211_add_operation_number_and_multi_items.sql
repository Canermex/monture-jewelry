/*
  # Add operation number and multi-item support to workshop orders

  1. Changes to `workshop_orders` table
    - Add `operation_number` field for tracking workshop operation numbers
    - This allows orders to be filed and organized by operation number
    
  2. Create `workshop_order_items` table
    - Links multiple STL files to a single workshop order
    - Each order can now contain multiple jewelry items
    - Tracks quantity and notes for each item in the order
    
  3. Security
    - Enable RLS on new table
    - Add policies for authenticated and anonymous users to manage order items
*/

-- Add operation_number to workshop_orders table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workshop_orders' AND column_name = 'operation_number'
  ) THEN
    ALTER TABLE workshop_orders ADD COLUMN operation_number text;
    COMMENT ON COLUMN workshop_orders.operation_number IS 'Workshop operation/filing number for organizing orders';
  END IF;
END $$;

-- Create workshop_order_items table for multi-item orders
CREATE TABLE IF NOT EXISTS workshop_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES workshop_orders(id) ON DELETE CASCADE,
  stl_file_id uuid NOT NULL REFERENCES stl_files(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1,
  item_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on workshop_order_items
ALTER TABLE workshop_order_items ENABLE ROW LEVEL SECURITY;

-- Policies for workshop_order_items - authenticated users
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshop_order_items' AND policyname = 'Allow authenticated users to view order items'
  ) THEN
    CREATE POLICY "Allow authenticated users to view order items"
      ON workshop_order_items FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshop_order_items' AND policyname = 'Allow authenticated users to insert order items'
  ) THEN
    CREATE POLICY "Allow authenticated users to insert order items"
      ON workshop_order_items FOR INSERT
      TO authenticated
      WITH CHECK (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshop_order_items' AND policyname = 'Allow authenticated users to update order items'
  ) THEN
    CREATE POLICY "Allow authenticated users to update order items"
      ON workshop_order_items FOR UPDATE
      TO authenticated
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshop_order_items' AND policyname = 'Allow authenticated users to delete order items'
  ) THEN
    CREATE POLICY "Allow authenticated users to delete order items"
      ON workshop_order_items FOR DELETE
      TO authenticated
      USING (true);
  END IF;
END $$;

-- Policies for workshop_order_items - anonymous users
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshop_order_items' AND policyname = 'Allow anonymous to view order items'
  ) THEN
    CREATE POLICY "Allow anonymous to view order items"
      ON workshop_order_items FOR SELECT
      TO anon
      USING (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshop_order_items' AND policyname = 'Allow anonymous to insert order items'
  ) THEN
    CREATE POLICY "Allow anonymous to insert order items"
      ON workshop_order_items FOR INSERT
      TO anon
      WITH CHECK (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshop_order_items' AND policyname = 'Allow anonymous to update order items'
  ) THEN
    CREATE POLICY "Allow anonymous to update order items"
      ON workshop_order_items FOR UPDATE
      TO anon
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshop_order_items' AND policyname = 'Allow anonymous to delete order items'
  ) THEN
    CREATE POLICY "Allow anonymous to delete order items"
      ON workshop_order_items FOR DELETE
      TO anon
      USING (true);
  END IF;
END $$;

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_workshop_order_items_order_id ON workshop_order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_workshop_order_items_stl_file_id ON workshop_order_items(stl_file_id);
CREATE INDEX IF NOT EXISTS idx_workshop_orders_operation_number ON workshop_orders(operation_number);
