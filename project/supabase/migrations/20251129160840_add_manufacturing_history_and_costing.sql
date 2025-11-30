/*
  # Manufacturing History and Cost Tracking System

  ## Overview
  This migration adds comprehensive cost tracking and manufacturing history for workshop orders.

  ## New Tables

  ### `workshop_manufacturing_history`
  Tracks each time a model is manufactured, including:
  - Actual weight measurements
  - Photos of completed product
  - Cost breakdown (metal, stones, labor)
  - Quality metrics and variations

  ## Modified Tables

  ### `workshop_orders`
  Added columns:
  - `metal_type` - Type of metal (925 silver, 10kt, 14kt, 18kt gold)
  - `estimated_metal_weight` - Expected weight in grams
  - `metal_price_per_gram` - Metal price at time of order
  - `estimated_metal_cost` - Calculated metal cost
  - `estimated_stones_cost` - Total cost of stones
  - `workshop_labor_cost` - Workshop fabrication fee
  - `total_estimated_cost` - Sum of all costs
  - `profit_margin_percentage` - Expected profit margin
  - `final_sale_price` - Price to customer

  ## New Features
  1. Cost breakdown tracking
  2. Manufacturing history with variations
  3. Price comparison (estimated vs actual)
  4. Historical data per model
  5. Quality tracking

  ## Security
  - Enable RLS on new table
  - Policies for authenticated users only
*/

-- Add cost tracking columns to workshop_orders
ALTER TABLE workshop_orders
ADD COLUMN IF NOT EXISTS metal_type text,
ADD COLUMN IF NOT EXISTS estimated_metal_weight decimal(10,3),
ADD COLUMN IF NOT EXISTS metal_price_per_gram decimal(10,2),
ADD COLUMN IF NOT EXISTS estimated_metal_cost decimal(10,2),
ADD COLUMN IF NOT EXISTS estimated_stones_cost decimal(10,2),
ADD COLUMN IF NOT EXISTS workshop_labor_cost decimal(10,2),
ADD COLUMN IF NOT EXISTS total_estimated_cost decimal(10,2),
ADD COLUMN IF NOT EXISTS profit_margin_percentage decimal(5,2),
ADD COLUMN IF NOT EXISTS final_sale_price decimal(10,2);

-- Create manufacturing history table
CREATE TABLE IF NOT EXISTS workshop_manufacturing_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workshop_order_id uuid REFERENCES workshop_orders(id) ON DELETE CASCADE,
  stl_file_id uuid REFERENCES stl_files(id) ON DELETE SET NULL,

  -- Completion details
  completed_at timestamptz DEFAULT now(),
  completed_by text,

  -- Actual measurements
  actual_metal_weight decimal(10,3),
  weight_difference decimal(10,3),
  weight_variance_percentage decimal(5,2),

  -- Actual costs
  actual_metal_cost decimal(10,2),
  actual_stones_cost decimal(10,2),
  actual_labor_cost decimal(10,2),
  total_actual_cost decimal(10,2),

  -- Cost variance
  cost_difference decimal(10,2),
  cost_variance_percentage decimal(5,2),

  -- Quality tracking
  quality_rating integer CHECK (quality_rating >= 1 AND quality_rating <= 5),
  has_defects boolean DEFAULT false,
  defect_description text,
  requires_rework boolean DEFAULT false,
  rework_notes text,

  -- Photos and documentation
  completed_photos jsonb,
  inspection_photos jsonb,

  -- Additional metadata
  notes text,
  metadata jsonb,
  created_at timestamptz DEFAULT now(),

  CONSTRAINT valid_rating CHECK (quality_rating IS NULL OR (quality_rating >= 1 AND quality_rating <= 5))
);

-- Create indexes for manufacturing history
CREATE INDEX IF NOT EXISTS idx_manufacturing_history_order
  ON workshop_manufacturing_history(workshop_order_id);
CREATE INDEX IF NOT EXISTS idx_manufacturing_history_model
  ON workshop_manufacturing_history(stl_file_id);
CREATE INDEX IF NOT EXISTS idx_manufacturing_history_completed_at
  ON workshop_manufacturing_history(completed_at DESC);

-- Enable RLS
ALTER TABLE workshop_manufacturing_history ENABLE ROW LEVEL SECURITY;

-- Policies for manufacturing history
CREATE POLICY "Users can view manufacturing history"
  ON workshop_manufacturing_history FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create manufacturing history"
  ON workshop_manufacturing_history FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update manufacturing history"
  ON workshop_manufacturing_history FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete manufacturing history"
  ON workshop_manufacturing_history FOR DELETE
  TO authenticated
  USING (true);

-- Add helpful comments
COMMENT ON TABLE workshop_manufacturing_history IS 'Tracks manufacturing history and variations for each production run';
COMMENT ON COLUMN workshop_manufacturing_history.weight_variance_percentage IS 'Percentage difference between estimated and actual weight';
COMMENT ON COLUMN workshop_manufacturing_history.cost_variance_percentage IS 'Percentage difference between estimated and actual cost';
COMMENT ON COLUMN workshop_manufacturing_history.quality_rating IS 'Quality rating from 1 (poor) to 5 (excellent)';
