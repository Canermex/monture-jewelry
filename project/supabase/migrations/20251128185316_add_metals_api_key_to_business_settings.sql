/*
  # Add Metals API Key to Business Settings

  1. Changes
    - Add `metals_api_key` column to `business_settings` table
    - This will store the Metals-API.com API key for fetching real-time precious metal prices

  2. Security
    - Column is optional (nullable)
    - Protected by existing RLS policies on business_settings table
*/

-- Add metals_api_key column to business_settings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'metals_api_key'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN metals_api_key text;
  END IF;
END $$;