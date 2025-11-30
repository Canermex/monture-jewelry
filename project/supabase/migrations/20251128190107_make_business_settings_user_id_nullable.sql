/*
  # Make user_id nullable in business_settings

  1. Changes
    - Make `user_id` column nullable in `business_settings` table
    - This allows system-wide settings to be stored without requiring authentication

  2. Security
    - RLS policies remain unchanged
    - Only authenticated users with proper permissions can modify settings
*/

-- Make user_id nullable
ALTER TABLE business_settings ALTER COLUMN user_id DROP NOT NULL;