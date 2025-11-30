/*
  # Multi-File 3D Model and Stone Mapping System

  ## Overview
  This migration creates a comprehensive system for managing multiple 3D files per jewelry model
  and storing stone position mappings detected through various methods.

  ## 1. New Tables

  ### `model_3d_files`
  Stores multiple 3D files for each jewelry model with support for various formats.
  - `id` (uuid, primary key)
  - `stl_file_id` (uuid, foreign key) - Links to parent jewelry model
  - `file_url` (text) - Supabase storage URL for the 3D file
  - `file_type` (text) - File extension: stl, obj, 3dm, fbx, etc.
  - `file_purpose` (text) - Purpose: main, component, shank, head, prongs, alternative
  - `component_name` (text) - Name for multi-part models (e.g., "ring_head", "ring_shank")
  - `file_size_bytes` (bigint) - File size for storage tracking
  - `is_primary` (boolean) - Marks the primary/default file to load
  - `load_order` (integer) - Order for multi-part assembly
  - `notes` (text) - Additional information
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### `stone_mappings`
  Stores detected stone positions and properties for 3D visualization.
  - `id` (uuid, primary key)
  - `stl_file_id` (uuid, foreign key) - Links to parent jewelry model
  - `detection_method` (text) - AI_GEOMETRY, MANUAL, PHOTO_ANALYSIS
  - `stone_index` (integer) - Index within the model
  - `position_x` (numeric) - 3D X coordinate
  - `position_y` (numeric) - 3D Y coordinate
  - `position_z` (numeric) - 3D Z coordinate
  - `stone_shape` (text) - round, oval, emerald, pear, etc.
  - `stone_size_mm` (numeric) - Diameter or length in millimeters
  - `stone_depth_mm` (numeric) - Depth/height in millimeters
  - `rotation_x` (numeric) - Rotation angles for orientation
  - `rotation_y` (numeric)
  - `rotation_z` (numeric)
  - `confidence_score` (numeric) - AI detection confidence (0-1)
  - `is_verified` (boolean) - User verified position
  - `stone_group_id` (integer) - Links to stone_groups in parent model
  - `notes` (text)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ## 2. Table Updates

  ### `stl_files` updates
  - `has_multiple_files` (boolean) - Indicates if model uses multiple 3D files
  - `primary_file_format` (text) - Primary format: stl, obj, 3dm, etc.
  - `stone_mapping_status` (text) - NONE, AI_DETECTED, MANUALLY_MAPPED, PHOTO_BASED, VERIFIED

  ## 3. Security
  - Enable RLS on all new tables
  - Policies allow authenticated users full access (admin interface)
  - Policies ensure data integrity through foreign key relationships

  ## 4. Indexes
  - Index on `stl_file_id` for fast lookups
  - Index on `is_primary` and `load_order` for efficient file loading
  - Index on `detection_method` for filtering stone mappings
*/

-- Create model_3d_files table
CREATE TABLE IF NOT EXISTS model_3d_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stl_file_id uuid NOT NULL REFERENCES stl_files(id) ON DELETE CASCADE,
  file_url text NOT NULL,
  file_type text NOT NULL,
  file_purpose text DEFAULT 'main',
  component_name text,
  file_size_bytes bigint,
  is_primary boolean DEFAULT false,
  load_order integer DEFAULT 0,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create stone_mappings table
CREATE TABLE IF NOT EXISTS stone_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stl_file_id uuid NOT NULL REFERENCES stl_files(id) ON DELETE CASCADE,
  detection_method text NOT NULL,
  stone_index integer NOT NULL,
  position_x numeric NOT NULL,
  position_y numeric NOT NULL,
  position_z numeric NOT NULL,
  stone_shape text,
  stone_size_mm numeric,
  stone_depth_mm numeric,
  rotation_x numeric DEFAULT 0,
  rotation_y numeric DEFAULT 0,
  rotation_z numeric DEFAULT 0,
  confidence_score numeric,
  is_verified boolean DEFAULT false,
  stone_group_id integer,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add new columns to stl_files
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'has_multiple_files'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN has_multiple_files boolean DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'primary_file_format'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN primary_file_format text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'stone_mapping_status'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN stone_mapping_status text DEFAULT 'NONE';
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_model_3d_files_stl_file_id ON model_3d_files(stl_file_id);
CREATE INDEX IF NOT EXISTS idx_model_3d_files_primary ON model_3d_files(stl_file_id, is_primary);
CREATE INDEX IF NOT EXISTS idx_model_3d_files_load_order ON model_3d_files(stl_file_id, load_order);
CREATE INDEX IF NOT EXISTS idx_stone_mappings_stl_file_id ON stone_mappings(stl_file_id);
CREATE INDEX IF NOT EXISTS idx_stone_mappings_method ON stone_mappings(stl_file_id, detection_method);

-- Enable RLS
ALTER TABLE model_3d_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE stone_mappings ENABLE ROW LEVEL SECURITY;

-- Policies for model_3d_files
CREATE POLICY "Authenticated users can view 3D files"
  ON model_3d_files FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert 3D files"
  ON model_3d_files FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update 3D files"
  ON model_3d_files FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete 3D files"
  ON model_3d_files FOR DELETE
  TO authenticated
  USING (true);

-- Policies for stone_mappings
CREATE POLICY "Authenticated users can view stone mappings"
  ON stone_mappings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert stone mappings"
  ON stone_mappings FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update stone mappings"
  ON stone_mappings FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete stone mappings"
  ON stone_mappings FOR DELETE
  TO authenticated
  USING (true);