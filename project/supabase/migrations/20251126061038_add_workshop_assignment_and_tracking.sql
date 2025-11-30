/*
  # Add workshop assignment and tracking to orders

  1. Create `workshops` table
    - Stores workshop information for order assignments
    - Name, contact details, location
    
  2. Changes to `workshop_orders` table
    - Add `workshop_id` foreign key to assign orders to workshops
    - Add `sent_to_workshop_date` for when order was sent
    - Add `expected_return_date` for tracking
    - Add `actual_return_date` for when item returned
    - Remove need for manual operation_number (will be auto-generated)
    
  3. Security
    - Enable RLS on workshops table
    - Add policies for managing workshops
*/

-- Create workshops table
CREATE TABLE IF NOT EXISTS workshops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_person text,
  phone text,
  email text,
  address text,
  notes text,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on workshops
ALTER TABLE workshops ENABLE ROW LEVEL SECURITY;

-- Policies for workshops
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshops' AND policyname = 'Allow authenticated users to view workshops'
  ) THEN
    CREATE POLICY "Allow authenticated users to view workshops"
      ON workshops FOR SELECT
      TO authenticated
      USING (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshops' AND policyname = 'Allow authenticated users to manage workshops'
  ) THEN
    CREATE POLICY "Allow authenticated users to manage workshops"
      ON workshops FOR ALL
      TO authenticated
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshops' AND policyname = 'Allow anonymous to view workshops'
  ) THEN
    CREATE POLICY "Allow anonymous to view workshops"
      ON workshops FOR SELECT
      TO anon
      USING (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'workshops' AND policyname = 'Allow anonymous to manage workshops'
  ) THEN
    CREATE POLICY "Allow anonymous to manage workshops"
      ON workshops FOR ALL
      TO anon
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

-- Add workshop_id to workshop_orders
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workshop_orders' AND column_name = 'workshop_id'
  ) THEN
    ALTER TABLE workshop_orders ADD COLUMN workshop_id uuid REFERENCES workshops(id);
    COMMENT ON COLUMN workshop_orders.workshop_id IS 'Workshop assigned to this order';
  END IF;
END $$;

-- Add tracking dates
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workshop_orders' AND column_name = 'sent_to_workshop_date'
  ) THEN
    ALTER TABLE workshop_orders ADD COLUMN sent_to_workshop_date date;
    COMMENT ON COLUMN workshop_orders.sent_to_workshop_date IS 'Date order was sent to workshop';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workshop_orders' AND column_name = 'expected_return_date'
  ) THEN
    ALTER TABLE workshop_orders ADD COLUMN expected_return_date date;
    COMMENT ON COLUMN workshop_orders.expected_return_date IS 'Expected date for order to return from workshop';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workshop_orders' AND column_name = 'actual_return_date'
  ) THEN
    ALTER TABLE workshop_orders ADD COLUMN actual_return_date date;
    COMMENT ON COLUMN workshop_orders.actual_return_date IS 'Actual date order returned from workshop';
  END IF;
END $$;

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_workshop_orders_workshop_id ON workshop_orders(workshop_id);
CREATE INDEX IF NOT EXISTS idx_workshop_orders_sent_date ON workshop_orders(sent_to_workshop_date);
CREATE INDEX IF NOT EXISTS idx_workshop_orders_expected_return ON workshop_orders(expected_return_date);

-- Insert some default workshops
INSERT INTO workshops (name, contact_person, phone, active) 
VALUES 
  ('Main Workshop', 'John Smith', '+1-555-0100', true),
  ('Premium Workshop', 'Sarah Johnson', '+1-555-0101', true),
  ('Express Workshop', 'Mike Brown', '+1-555-0102', true)
ON CONFLICT DO NOTHING;
