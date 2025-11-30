/*
  # Add iJewel.design Integration Fields

  1. Schema Changes
    - Add `ijewel_model_id` to stl_files table (stores iJewel Drive model ID)
    - Add `ijewel_drive_url` to stl_files table (direct viewer URL)
    - Add `ijewel_embed_code` to stl_files table (pre-generated iframe embed code)
    - Add `ijewel_sync_status` to stl_files table (tracks upload status: 'pending', 'synced', 'failed')
    - Add `ijewel_last_synced_at` to stl_files table (timestamp of last sync)
    - Add `ijewel_material_config` to model_snapshots table (stores iJewel-specific material settings)
    - Add `ijewel_viewer_enabled` to model_snapshots table (flag to indicate iJewel rendering)
    
  2. Purpose
    - Enable integration with premium iJewel.design account for high-quality 3D jewelry rendering
    - Store model IDs and URLs for embedded iJewel viewer
    - Track synchronization status between Supabase and iJewel Drive
    - Preserve iJewel material configurations in snapshots
    
  3. Notes
    - All fields are nullable to support gradual migration
    - Existing records will work without iJewel integration
    - New uploads can optionally sync to iJewel Drive
*/

-- Add iJewel integration fields to stl_files table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'ijewel_model_id'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN ijewel_model_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'ijewel_drive_url'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN ijewel_drive_url text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'ijewel_embed_code'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN ijewel_embed_code text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'ijewel_sync_status'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN ijewel_sync_status text DEFAULT 'pending';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'ijewel_last_synced_at'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN ijewel_last_synced_at timestamptz;
  END IF;
END $$;

-- Add iJewel integration fields to model_snapshots table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'model_snapshots' AND column_name = 'ijewel_material_config'
  ) THEN
    ALTER TABLE model_snapshots ADD COLUMN ijewel_material_config jsonb;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'model_snapshots' AND column_name = 'ijewel_viewer_enabled'
  ) THEN
    ALTER TABLE model_snapshots ADD COLUMN ijewel_viewer_enabled boolean DEFAULT false;
  END IF;
END $$;

-- Create index for faster iJewel model lookups
CREATE INDEX IF NOT EXISTS idx_stl_files_ijewel_model_id ON stl_files(ijewel_model_id) WHERE ijewel_model_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_stl_files_ijewel_sync_status ON stl_files(ijewel_sync_status) WHERE ijewel_sync_status IS NOT NULL;