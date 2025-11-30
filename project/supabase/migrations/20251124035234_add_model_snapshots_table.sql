/*
  # Add Model Snapshots Table
  
  1. New Tables
    - `model_snapshots`
      - `id` (uuid, primary key)
      - `stl_file_id` (uuid, foreign key to stl_files)
      - `snapshot_image` (text, base64 or URL)
      - `metal_color` (text)
      - `stone_configuration` (jsonb)
      - `notes` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      
  2. Security
    - Enable RLS on `model_snapshots` table
    - Add policy for authenticated users to manage their snapshots
*/

CREATE TABLE IF NOT EXISTS model_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stl_file_id uuid REFERENCES stl_files(id) ON DELETE CASCADE NOT NULL,
  snapshot_image text NOT NULL,
  metal_color text DEFAULT 'Yellow Gold',
  stone_configuration jsonb DEFAULT '[]'::jsonb,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE model_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all snapshots"
  ON model_snapshots FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create snapshots"
  ON model_snapshots FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update snapshots"
  ON model_snapshots FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete snapshots"
  ON model_snapshots FOR DELETE
  TO authenticated
  USING (true);

CREATE INDEX IF NOT EXISTS idx_model_snapshots_stl_file_id ON model_snapshots(stl_file_id);