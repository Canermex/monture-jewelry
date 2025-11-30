/*
  # Add Resend API Key to Business Settings

  1. Changes
    - Add `resend_api_key` column to `business_settings` table for email notifications
    - This enables automatic welcome emails for new users and other system notifications

  2. Security
    - Column is encrypted at rest by Supabase
    - Only accessible through authenticated API calls with proper RLS
*/

-- Add resend_api_key column to business_settings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'resend_api_key'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN resend_api_key text;
  END IF;
END $$;