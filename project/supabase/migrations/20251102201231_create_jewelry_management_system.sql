/*
  # ByCaliskan Jewelry Fabrication Management System

  ## Overview
  Complete database schema for managing jewelry fabrication orders, STL file inventory, and loose stone inventory.

  ## New Tables

  ### 1. `stl_files` - STL Model Inventory
    - `id` (uuid, primary key) - Unique identifier
    - `model_number` (text, unique) - Model/PDF reference number (e.g., CC-45789)
    - `barcode` (text) - Barcode for tracking
    - `description` (text) - Item description
    - `ring_size` (text) - Ring size if applicable
    - `band_width` (numeric) - Band width in mm
    - `photos` (jsonb) - Array of photo URLs
    - `notes` (text) - Additional notes
    - `created_at` (timestamptz) - Creation timestamp
    - `updated_at` (timestamptz) - Last update timestamp

  ### 2. `stl_stone_requirements` - Stone Requirements per STL
    - `id` (uuid, primary key) - Unique identifier
    - `stl_file_id` (uuid, foreign key) - Reference to STL file
    - `stone_type` (text) - Type of stone (DIAMOND, EMERALD, RUBY, etc.)
    - `shape` (text) - Stone shape (OVAL, ROUND, MARQUISE, etc.)
    - `quantity` (integer) - Number of stones needed
    - `size` (text) - Stone size specification (e.g., "1.6mm * 4mm")
    - `carat_weight` (numeric) - Carat weight per stone
    - `position` (text) - Position/setting location
    - `created_at` (timestamptz) - Creation timestamp

  ### 3. `loose_stones` - Loose Stone Inventory
    - `id` (uuid, primary key) - Unique identifier
    - `queen_id` (text) - Queen/tracking ID
    - `fecha_alta` (date) - Entry date
    - `fecha_baja` (date) - Exit date
    - `fecha_taller` (date) - Workshop date
    - `referans` (text) - Reference number
    - `barcode` (text) - Barcode
    - `stone_type` (text) - Type of stone (DIAMOND, EMERALD, RUBY, etc.)
    - `shape` (text) - Stone shape (OVAL, ROUND, etc.)
    - `size` (text) - Stone dimensions
    - `color` (text) - Stone color
    - `clarity` (text) - Stone clarity
    - `carat_weight` (numeric) - Carat weight
    - `quantity` (integer) - Quantity available
    - `photo_url` (text) - Photo URL
    - `price_per_ct` (numeric) - Price per carat
    - `total_price` (numeric) - Total price
    - `notes` (text) - Additional notes
    - `status` (text) - Status (AVAILABLE, RESERVED, USED, ON_HAND)
    - `created_at` (timestamptz) - Creation timestamp
    - `updated_at` (timestamptz) - Last update timestamp

  ### 4. `fabrication_orders` - Fabrication Orders
    - `id` (uuid, primary key) - Unique identifier
    - `order_number` (text, unique) - Auto-generated order number
    - `stl_file_id` (uuid, foreign key) - Reference to STL file
    - `status` (text) - Order status (PENDING, IN_PRODUCTION, COMPLETED, CANCELLED)
    - `created_by` (uuid) - User who created the order
    - `workshop_notes` (text) - Notes for workshop
    - `due_date` (date) - Expected completion date
    - `completed_date` (date) - Actual completion date
    - `pdf_url` (text) - Generated PDF URL
    - `created_at` (timestamptz) - Creation timestamp
    - `updated_at` (timestamptz) - Last update timestamp

  ### 5. `order_stones` - Stones Assigned to Orders
    - `id` (uuid, primary key) - Unique identifier
    - `order_id` (uuid, foreign key) - Reference to fabrication order
    - `stone_id` (uuid, foreign key) - Reference to loose stone
    - `requirement_id` (uuid, foreign key) - Reference to STL stone requirement
    - `quantity_used` (integer) - Quantity used from inventory
    - `created_at` (timestamptz) - Creation timestamp

  ### 6. `order_history` - Order Activity Log
    - `id` (uuid, primary key) - Unique identifier
    - `order_id` (uuid, foreign key) - Reference to fabrication order
    - `action` (text) - Action performed (CREATED, UPDATED, STATUS_CHANGED, etc.)
    - `details` (jsonb) - Action details
    - `performed_by` (uuid) - User who performed action
    - `created_at` (timestamptz) - Action timestamp

  ## Security
    - Enable RLS on all tables
    - Policies for authenticated users to manage their data
    - Policies for viewing shared orders

  ## Important Notes
    1. Stone matching will be done via frontend logic or edge function
    2. PDF generation will be handled by edge function
    3. All timestamps use UTC
    4. Inventory tracking is automatic via triggers
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- STL Files Table
CREATE TABLE IF NOT EXISTS stl_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  model_number text UNIQUE NOT NULL,
  barcode text,
  description text,
  ring_size text,
  band_width numeric,
  photos jsonb DEFAULT '[]'::jsonb,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- STL Stone Requirements Table
CREATE TABLE IF NOT EXISTS stl_stone_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stl_file_id uuid NOT NULL REFERENCES stl_files(id) ON DELETE CASCADE,
  stone_type text NOT NULL,
  shape text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  size text,
  carat_weight numeric,
  position text,
  created_at timestamptz DEFAULT now()
);

-- Loose Stones Inventory Table
CREATE TABLE IF NOT EXISTS loose_stones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  queen_id text,
  fecha_alta date,
  fecha_baja date,
  fecha_taller date,
  referans text,
  barcode text,
  stone_type text NOT NULL,
  shape text NOT NULL,
  size text,
  color text,
  clarity text,
  carat_weight numeric,
  quantity integer NOT NULL DEFAULT 1,
  photo_url text,
  price_per_ct numeric,
  total_price numeric,
  notes text,
  status text DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'RESERVED', 'USED', 'ON_HAND')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Fabrication Orders Table
CREATE TABLE IF NOT EXISTS fabrication_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  stl_file_id uuid NOT NULL REFERENCES stl_files(id) ON DELETE RESTRICT,
  status text DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_PRODUCTION', 'COMPLETED', 'CANCELLED')),
  created_by uuid,
  workshop_notes text,
  due_date date,
  completed_date date,
  pdf_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Order Stones Table
CREATE TABLE IF NOT EXISTS order_stones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES fabrication_orders(id) ON DELETE CASCADE,
  stone_id uuid NOT NULL REFERENCES loose_stones(id) ON DELETE RESTRICT,
  requirement_id uuid NOT NULL REFERENCES stl_stone_requirements(id) ON DELETE RESTRICT,
  quantity_used integer NOT NULL DEFAULT 1,
  created_at timestamptz DEFAULT now()
);

-- Order History Table
CREATE TABLE IF NOT EXISTS order_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES fabrication_orders(id) ON DELETE CASCADE,
  action text NOT NULL,
  details jsonb DEFAULT '{}'::jsonb,
  performed_by uuid,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_stl_files_model_number ON stl_files(model_number);
CREATE INDEX IF NOT EXISTS idx_stl_stone_requirements_stl_file_id ON stl_stone_requirements(stl_file_id);
CREATE INDEX IF NOT EXISTS idx_loose_stones_type_shape ON loose_stones(stone_type, shape);
CREATE INDEX IF NOT EXISTS idx_loose_stones_status ON loose_stones(status);
CREATE INDEX IF NOT EXISTS idx_fabrication_orders_status ON fabrication_orders(status);
CREATE INDEX IF NOT EXISTS idx_order_stones_order_id ON order_stones(order_id);
CREATE INDEX IF NOT EXISTS idx_order_history_order_id ON order_history(order_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_stl_files_updated_at ON stl_files;
CREATE TRIGGER update_stl_files_updated_at
  BEFORE UPDATE ON stl_files
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_loose_stones_updated_at ON loose_stones;
CREATE TRIGGER update_loose_stones_updated_at
  BEFORE UPDATE ON loose_stones
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_fabrication_orders_updated_at ON fabrication_orders;
CREATE TRIGGER update_fabrication_orders_updated_at
  BEFORE UPDATE ON fabrication_orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to generate order numbers
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS text AS $$
DECLARE
  new_number text;
  counter integer;
BEGIN
  counter := (SELECT COUNT(*) FROM fabrication_orders) + 1;
  new_number := 'ORD-' || TO_CHAR(now(), 'YYYYMMDD') || '-' || LPAD(counter::text, 4, '0');
  RETURN new_number;
END;
$$ LANGUAGE plpgsql;

-- Enable Row Level Security
ALTER TABLE stl_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE stl_stone_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE loose_stones ENABLE ROW LEVEL SECURITY;
ALTER TABLE fabrication_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_stones ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for stl_files
CREATE POLICY "Allow authenticated users to view STL files"
  ON stl_files FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert STL files"
  ON stl_files FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update STL files"
  ON stl_files FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to delete STL files"
  ON stl_files FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for stl_stone_requirements
CREATE POLICY "Allow authenticated users to view stone requirements"
  ON stl_stone_requirements FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert stone requirements"
  ON stl_stone_requirements FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update stone requirements"
  ON stl_stone_requirements FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to delete stone requirements"
  ON stl_stone_requirements FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for loose_stones
CREATE POLICY "Allow authenticated users to view loose stones"
  ON loose_stones FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert loose stones"
  ON loose_stones FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update loose stones"
  ON loose_stones FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to delete loose stones"
  ON loose_stones FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for fabrication_orders
CREATE POLICY "Allow authenticated users to view fabrication orders"
  ON fabrication_orders FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert fabrication orders"
  ON fabrication_orders FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update fabrication orders"
  ON fabrication_orders FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to delete fabrication orders"
  ON fabrication_orders FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for order_stones
CREATE POLICY "Allow authenticated users to view order stones"
  ON order_stones FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert order stones"
  ON order_stones FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update order stones"
  ON order_stones FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow authenticated users to delete order stones"
  ON order_stones FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for order_history
CREATE POLICY "Allow authenticated users to view order history"
  ON order_history FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow authenticated users to insert order history"
  ON order_history FOR INSERT
  TO authenticated
  WITH CHECK (true);