/*
  # Add 360° Photo Sequences Support

  1. New Tables
    - `photo_sequences`
      - `id` (uuid, primary key)
      - `loose_stone_id` (uuid, foreign key to loose_stones)
      - `stl_file_id` (uuid, foreign key to stl_files)
      - `title` (text)
      - `sequence_type` (text) - '360', 'multi_angle', 'detail'
      - `total_photos` (integer)
      - `rotation_degrees` (numeric) - degrees per photo
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `sequence_photos`
      - `id` (uuid, primary key)
      - `sequence_id` (uuid, foreign key to photo_sequences)
      - `photo_url` (text)
      - `sequence_order` (integer)
      - `angle_degrees` (numeric)
      - `metadata` (jsonb) - crop info, focus point, etc
      - `created_at` (timestamp)

  2. Security
    - Enable RLS on both tables
    - Add policies for authenticated users
*/

-- Create photo_sequences table
CREATE TABLE IF NOT EXISTS photo_sequences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loose_stone_id uuid REFERENCES loose_stones(id) ON DELETE CASCADE,
  stl_file_id uuid REFERENCES stl_files(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  sequence_type text NOT NULL DEFAULT '360',
  total_photos integer NOT NULL DEFAULT 0,
  rotation_degrees numeric(5,2),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT valid_sequence_type CHECK (sequence_type IN ('360', 'multi_angle', 'detail', 'process'))
);

-- Create sequence_photos table
CREATE TABLE IF NOT EXISTS sequence_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sequence_id uuid NOT NULL REFERENCES photo_sequences(id) ON DELETE CASCADE,
  photo_url text NOT NULL,
  sequence_order integer NOT NULL,
  angle_degrees numeric(6,2),
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_photo_sequences_loose_stone ON photo_sequences(loose_stone_id);
CREATE INDEX IF NOT EXISTS idx_photo_sequences_stl_file ON photo_sequences(stl_file_id);
CREATE INDEX IF NOT EXISTS idx_sequence_photos_sequence ON sequence_photos(sequence_id);
CREATE INDEX IF NOT EXISTS idx_sequence_photos_order ON sequence_photos(sequence_id, sequence_order);

-- Enable RLS
ALTER TABLE photo_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE sequence_photos ENABLE ROW LEVEL SECURITY;

-- RLS Policies for photo_sequences
CREATE POLICY "Users can view all photo sequences"
  ON photo_sequences
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert photo sequences"
  ON photo_sequences
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update photo sequences"
  ON photo_sequences
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete photo sequences"
  ON photo_sequences
  FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for sequence_photos
CREATE POLICY "Users can view all sequence photos"
  ON sequence_photos
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert sequence photos"
  ON sequence_photos
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update sequence photos"
  ON sequence_photos
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete sequence photos"
  ON sequence_photos
  FOR DELETE
  TO authenticated
  USING (true);
