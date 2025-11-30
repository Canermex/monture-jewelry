/*
  # Add Stone Groups and Analysis Confirmation Fields

  1. Changes to stl_files table
    - Add `stone_groups` (jsonb) - Stores detailed stone analysis data from AI
    - Add `ai_analysis_confirmed` (boolean) - Tracks if user confirmed the AI analysis
    - Add `images_filtered` (boolean) - Tracks if user has filtered/finalized images
  
  2. Purpose
    - Store structured stone data (type, shape, count, size, position, etc.)
    - Track workflow state to hide buttons after confirmation
    - Improve UX by not showing completed actions
*/

-- Add stone groups field to store AI analysis results
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'stone_groups'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN stone_groups jsonb DEFAULT '[]'::jsonb;
  END IF;
END $$;

-- Add AI analysis confirmation flag
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'ai_analysis_confirmed'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN ai_analysis_confirmed boolean DEFAULT false;
  END IF;
END $$;

-- Add images filtered flag
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'images_filtered'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN images_filtered boolean DEFAULT false;
  END IF;
END $$;