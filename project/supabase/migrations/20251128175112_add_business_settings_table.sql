/*
  # Business Settings and Branding

  1. New Tables
    - `business_settings`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `business_name` (text)
      - `business_legal_name` (text)
      - `business_type` (text) - Retailer, Manufacturer, Designer, Workshop
      - `tax_id` (text)
      - `email` (text)
      - `phone` (text)
      - `website` (text)
      - `address_line1` (text)
      - `address_line2` (text)
      - `city` (text)
      - `state` (text)
      - `postal_code` (text)
      - `country` (text)
      - `logo_url` (text)
      - `primary_color` (text) - Brand color hex code
      - `secondary_color` (text)
      - `currency` (text) - USD, EUR, GBP, etc.
      - `weight_unit` (text) - grams, oz, dwt
      - `dimension_unit` (text) - mm, cm, inches
      - `timezone` (text)
      - `date_format` (text)
      - `invoice_prefix` (text) - e.g., INV-
      - `order_prefix` (text) - e.g., ORD-
      - `invoice_notes` (text)
      - `terms_and_conditions` (text)
      - `social_media` (jsonb) - {facebook, instagram, pinterest, etc.}
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `business_settings` table
    - Add policies for authenticated users to manage their own settings
*/

CREATE TABLE IF NOT EXISTS business_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  business_name text,
  business_legal_name text,
  business_type text DEFAULT 'Retailer',
  tax_id text,
  email text,
  phone text,
  website text,
  address_line1 text,
  address_line2 text,
  city text,
  state text,
  postal_code text,
  country text DEFAULT 'United States',
  logo_url text,
  primary_color text DEFAULT '#3B82F6',
  secondary_color text DEFAULT '#10B981',
  currency text DEFAULT 'USD',
  weight_unit text DEFAULT 'grams',
  dimension_unit text DEFAULT 'mm',
  timezone text DEFAULT 'America/New_York',
  date_format text DEFAULT 'MM/DD/YYYY',
  invoice_prefix text DEFAULT 'INV-',
  order_prefix text DEFAULT 'ORD-',
  invoice_notes text,
  terms_and_conditions text,
  social_media jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE business_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own business settings"
  ON business_settings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own business settings"
  ON business_settings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own business settings"
  ON business_settings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own business settings"
  ON business_settings FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_business_settings_user_id ON business_settings(user_id);