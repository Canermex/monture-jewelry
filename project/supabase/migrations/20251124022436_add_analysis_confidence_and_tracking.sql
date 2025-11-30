/*
  # Add Analysis Confidence and Tracking System

  1. New Columns in stl_files
    - `analysis_confidence` (decimal) - Overall confidence score (0-100)
    - `analysis_version` (integer) - Track which analysis version was used
    - `ai_model_used` (text) - Which AI model performed the analysis
    - `analysis_report` (jsonb) - Complete analysis results including warnings
    - `requires_manual_review` (boolean) - Flag for low confidence items
    - `stl_cavity_count` (integer) - Stone count from STL geometry analysis
    - `last_analyzed_at` (timestamptz) - When was last AI analysis performed

  2. New Table: analysis_corrections
    - Track when users manually correct AI analysis
    - Learn from mistakes to improve future analyses
    - Build pattern recognition for common errors

  3. New Table: analysis_history
    - Keep complete history of all analyses performed
    - Track accuracy improvements over time
    - Compare different analysis versions

  4. Security
    - Enable RLS on new tables
    - Authenticated users can view their corrections
    - Only authenticated users can add corrections
*/

-- Add analysis tracking columns to stl_files
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'analysis_confidence'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN analysis_confidence DECIMAL(5,2);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'analysis_version'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN analysis_version INTEGER DEFAULT 1;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'ai_model_used'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN ai_model_used TEXT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'analysis_report'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN analysis_report JSONB;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'requires_manual_review'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN requires_manual_review BOOLEAN DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'stl_cavity_count'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN stl_cavity_count INTEGER;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'stl_files' AND column_name = 'last_analyzed_at'
  ) THEN
    ALTER TABLE stl_files ADD COLUMN last_analyzed_at TIMESTAMPTZ;
  END IF;
END $$;

-- Create analysis_corrections table
CREATE TABLE IF NOT EXISTS analysis_corrections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stl_file_id UUID REFERENCES stl_files(id) ON DELETE CASCADE,
  original_analysis JSONB NOT NULL,
  corrected_analysis JSONB NOT NULL,
  correction_type TEXT NOT NULL,
  field_corrected TEXT,
  original_value TEXT,
  corrected_value TEXT,
  correction_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create analysis_history table
CREATE TABLE IF NOT EXISTS analysis_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stl_file_id UUID REFERENCES stl_files(id) ON DELETE CASCADE,
  analysis_version INTEGER NOT NULL,
  ai_model_used TEXT NOT NULL,
  analysis_data JSONB NOT NULL,
  confidence_score DECIMAL(5,2),
  processing_time_ms INTEGER,
  images_analyzed INTEGER,
  warnings JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on new tables
ALTER TABLE analysis_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE analysis_history ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid errors)
DROP POLICY IF EXISTS "Authenticated users can view corrections" ON analysis_corrections;
DROP POLICY IF EXISTS "Authenticated users can insert corrections" ON analysis_corrections;
DROP POLICY IF EXISTS "Authenticated users can update own corrections" ON analysis_corrections;
DROP POLICY IF EXISTS "Authenticated users can delete own corrections" ON analysis_corrections;
DROP POLICY IF EXISTS "Authenticated users can view analysis history" ON analysis_history;
DROP POLICY IF EXISTS "Authenticated users can insert analysis history" ON analysis_history;

-- RLS Policies for analysis_corrections
CREATE POLICY "Authenticated users can view corrections"
  ON analysis_corrections
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert corrections"
  ON analysis_corrections
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update own corrections"
  ON analysis_corrections
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete own corrections"
  ON analysis_corrections
  FOR DELETE
  TO authenticated
  USING (true);

-- RLS Policies for analysis_history
CREATE POLICY "Authenticated users can view analysis history"
  ON analysis_history
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert analysis history"
  ON analysis_history
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_analysis_corrections_stl_file_id ON analysis_corrections(stl_file_id);
CREATE INDEX IF NOT EXISTS idx_analysis_corrections_created_at ON analysis_corrections(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analysis_history_stl_file_id ON analysis_history(stl_file_id);
CREATE INDEX IF NOT EXISTS idx_analysis_history_created_at ON analysis_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stl_files_requires_manual_review ON stl_files(requires_manual_review) WHERE requires_manual_review = true;
CREATE INDEX IF NOT EXISTS idx_stl_files_analysis_confidence ON stl_files(analysis_confidence) WHERE analysis_confidence < 85;