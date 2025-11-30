/*
  # Add API Settings to Business Settings

  1. Changes
    - Add API integration fields to business_settings table
      - `ebay_api_key` (text) - eBay API key for jewelry scraping
      - `ebay_affiliate_id` (text) - eBay affiliate/campaign ID
      - `openai_api_key` (text) - OpenAI API key for AI analysis
      - `ijewel_api_key` (text) - iJewel3D API key
      - `ijewel_workspace_id` (text) - iJewel3D workspace ID
      - `stripe_api_key` (text) - Stripe API key for payments
      - `stripe_publishable_key` (text) - Stripe publishable key
      - `custom_api_endpoints` (jsonb) - Custom API endpoints configuration
      
  2. Security
    - These fields are protected by existing RLS policies
    - API keys should be handled securely in the frontend
*/

DO $$
BEGIN
  -- Add eBay API settings
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'ebay_api_key'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN ebay_api_key text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'ebay_affiliate_id'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN ebay_affiliate_id text;
  END IF;

  -- Add OpenAI API settings
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'openai_api_key'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN openai_api_key text;
  END IF;

  -- Add iJewel3D API settings
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'ijewel_api_key'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN ijewel_api_key text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'ijewel_workspace_id'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN ijewel_workspace_id text;
  END IF;

  -- Add Stripe API settings
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'stripe_api_key'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN stripe_api_key text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'stripe_publishable_key'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN stripe_publishable_key text;
  END IF;

  -- Add custom API endpoints
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'business_settings' AND column_name = 'custom_api_endpoints'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN custom_api_endpoints jsonb DEFAULT '{}'::jsonb;
  END IF;
END $$;