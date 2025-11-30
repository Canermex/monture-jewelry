/*
  # Create Market Prices and Currency Exchange System

  1. New Tables
    - `metal_prices_history`
      - Stores historical precious metal prices (Gold, Silver, Platinum, Palladium)
      - Tracks spot prices, high/low values, and timestamps
      - Enables historical analysis and trend tracking

    - `currency_exchange_rates`
      - Stores currency conversion rates
      - Supports multiple currency pairs (USD/MXN, EUR/MXN, CAD/MXN, etc.)
      - Tracks exchange rate history

    - `metal_price_purities`
      - Stores price calculations for different metal purities
      - Gold: 24K, 18K, 14K
      - Silver: .999, .925, .900
      - Platinum: .999, .950, .900
      - Auto-calculates price per gram based on purity

  2. Security
    - Enable RLS on all tables
    - Add public read access policies (market data is public)
    - No write access from client (only backend edge functions)

  3. Important Notes
    - Prices stored in USD by default
    - Timestamps use UTC timezone
    - Automatic cleanup of old data (>30 days)
    - Indexed for fast queries
*/

-- Create metal prices history table
CREATE TABLE IF NOT EXISTS metal_prices_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metal_type text NOT NULL CHECK (metal_type IN ('XAU', 'XAG', 'XPT', 'XPD')),
  spot_price numeric(12, 2) NOT NULL,
  price_per_oz numeric(12, 2) NOT NULL,
  high_24h numeric(12, 2),
  low_24h numeric(12, 2),
  currency text NOT NULL DEFAULT 'USD',
  timestamp timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create index for efficient queries
CREATE INDEX IF NOT EXISTS idx_metal_prices_metal_timestamp
  ON metal_prices_history(metal_type, timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_metal_prices_timestamp
  ON metal_prices_history(timestamp DESC);

-- Enable RLS
ALTER TABLE metal_prices_history ENABLE ROW LEVEL SECURITY;

-- Allow public read access (market data is public)
CREATE POLICY "Anyone can read metal prices"
  ON metal_prices_history
  FOR SELECT
  USING (true);

-- Create currency exchange rates table
CREATE TABLE IF NOT EXISTS currency_exchange_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  base_currency text NOT NULL,
  target_currency text NOT NULL,
  rate numeric(12, 6) NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create index for efficient queries
CREATE INDEX IF NOT EXISTS idx_currency_rates_pair_timestamp
  ON currency_exchange_rates(base_currency, target_currency, timestamp DESC);

-- Enable RLS
ALTER TABLE currency_exchange_rates ENABLE ROW LEVEL SECURITY;

-- Allow public read access
CREATE POLICY "Anyone can read exchange rates"
  ON currency_exchange_rates
  FOR SELECT
  USING (true);

-- Create metal price purities table
CREATE TABLE IF NOT EXISTS metal_price_purities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  metal_type text NOT NULL CHECK (metal_type IN ('XAU', 'XAG', 'XPT', 'XPD')),
  purity_name text NOT NULL,
  purity_multiplier numeric(5, 4) NOT NULL,
  price_per_gram numeric(12, 2),
  base_price_per_oz numeric(12, 2),
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  UNIQUE(metal_type, purity_name)
);

-- Create index
CREATE INDEX IF NOT EXISTS idx_metal_purities_type
  ON metal_price_purities(metal_type);

-- Enable RLS
ALTER TABLE metal_price_purities ENABLE ROW LEVEL SECURITY;

-- Allow public read access
CREATE POLICY "Anyone can read purity prices"
  ON metal_price_purities
  FOR SELECT
  USING (true);

-- Insert default purity configurations for Gold
INSERT INTO metal_price_purities (metal_type, purity_name, purity_multiplier, price_per_gram, base_price_per_oz)
VALUES
  ('XAU', '24K', 1.0000, 0, 0),
  ('XAU', '18K', 0.7500, 0, 0),
  ('XAU', '14K', 0.5850, 0, 0)
ON CONFLICT (metal_type, purity_name) DO NOTHING;

-- Insert default purity configurations for Silver
INSERT INTO metal_price_purities (metal_type, purity_name, purity_multiplier, price_per_gram, base_price_per_oz)
VALUES
  ('XAG', 'Plata Fina (999)', 0.9990, 0, 0),
  ('XAG', 'Plata Esterlina (925)', 0.9250, 0, 0),
  ('XAG', 'Plata de Moneda (900)', 0.9000, 0, 0)
ON CONFLICT (metal_type, purity_name) DO NOTHING;

-- Insert default purity configurations for Platinum
INSERT INTO metal_price_purities (metal_type, purity_name, purity_multiplier, price_per_gram, base_price_per_oz)
VALUES
  ('XPT', 'Platino Puro (999)', 0.9990, 0, 0),
  ('XPT', 'Platino (950)', 0.9500, 0, 0),
  ('XPT', 'Platino (900)', 0.9000, 0, 0)
ON CONFLICT (metal_type, purity_name) DO NOTHING;

-- Insert default purity configurations for Palladium
INSERT INTO metal_price_purities (metal_type, purity_name, purity_multiplier, price_per_gram, base_price_per_oz)
VALUES
  ('XPD', 'Paladio Puro (999)', 0.9990, 0, 0),
  ('XPD', 'Paladio (950)', 0.9500, 0, 0),
  ('XPD', 'Paladio (900)', 0.9000, 0, 0)
ON CONFLICT (metal_type, purity_name) DO NOTHING;

-- Function to clean up old price history (keep last 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_metal_prices()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM metal_prices_history
  WHERE timestamp < now() - INTERVAL '30 days';

  DELETE FROM currency_exchange_rates
  WHERE timestamp < now() - INTERVAL '30 days';
END;
$$;