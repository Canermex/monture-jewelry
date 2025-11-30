/*
  # Add workshop order stones table

  1. New Table: `workshop_order_stones`
    - Links stones from loose_stones inventory to workshop orders
    - Tracks which stones are assigned to which order items
    - Records quantity used, position/placement, and pricing
    
  2. Columns:
    - `id` (uuid, primary key) - Unique identifier
    - `order_id` (uuid) - References workshop_orders table
    - `order_item_id` (uuid, nullable) - References workshop_order_items table for multi-item orders
    - `stone_id` (uuid, nullable) - References loose_stones table (nullable for manual entries)
    - `stone_type` (text) - Type of stone (Diamond, Sapphire, etc.)
    - `shape` (text) - Shape of stone (Round, Pear, etc.)
    - `size` (text) - Size description
    - `quantity` (integer) - Number of stones to use
    - `position` (text) - Position/placement notes
    - `carat_weight` (numeric, nullable) - Carat weight per stone
    - `price_per_carat` (numeric, nullable) - Price per carat
    - `total_price` (numeric, nullable) - Total price for this stone assignment
    - `dimensions` (text, nullable) - Exact dimensions
    - `color` (text, nullable) - Stone color
    - `clarity` (text, nullable) - Stone clarity
    - `barcode` (text, nullable) - Stone barcode/ID
    - `created_at` (timestamptz) - Creation timestamp
    
  3. Security:
    - Enable RLS
    - Allow authenticated users full access
    - Allow anonymous users full access (for public order viewing)
*/

-- Create workshop_order_stones table
CREATE TABLE IF NOT EXISTS workshop_order_stones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES workshop_orders(id) ON DELETE CASCADE,
  order_item_id uuid REFERENCES workshop_order_items(id) ON DELETE CASCADE,
  stone_id uuid REFERENCES loose_stones(id) ON DELETE SET NULL,
  stone_type text NOT NULL,
  shape text NOT NULL,
  size text NOT NULL DEFAULT 'N/A',
  quantity integer NOT NULL DEFAULT 1,
  position text DEFAULT 'Workshop',
  carat_weight numeric(10,3),
  price_per_carat numeric(12,2),
  total_price numeric(12,2),
  dimensions text,
  color text,
  clarity text,
  barcode text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE workshop_order_stones ENABLE ROW LEVEL SECURITY;

-- Policies for authenticated users
CREATE POLICY "Authenticated users can view order stones"
  ON workshop_order_stones FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert order stones"
  ON workshop_order_stones FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update order stones"
  ON workshop_order_stones FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete order stones"
  ON workshop_order_stones FOR DELETE
  TO authenticated
  USING (true);

-- Policies for anonymous users
CREATE POLICY "Anonymous users can view order stones"
  ON workshop_order_stones FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Anonymous users can insert order stones"
  ON workshop_order_stones FOR INSERT
  TO anon
  WITH CHECK (true);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_workshop_order_stones_order_id ON workshop_order_stones(order_id);
CREATE INDEX IF NOT EXISTS idx_workshop_order_stones_order_item_id ON workshop_order_stones(order_item_id);
CREATE INDEX IF NOT EXISTS idx_workshop_order_stones_stone_id ON workshop_order_stones(stone_id);
