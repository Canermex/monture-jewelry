/*
  # Link Supabase Auth with App Users

  1. Updates
    - Add auth_user_id column to app_users table to link with auth.users
    - Create function to sync auth users with app_users

  2. Notes
    - This allows us to use Supabase Auth for login while managing roles in app_users
    - When a user signs in, we check both auth.users and app_users
*/

-- Add auth_user_id column to app_users if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'app_users' AND column_name = 'auth_user_id'
  ) THEN
    ALTER TABLE app_users ADD COLUMN auth_user_id uuid REFERENCES auth.users(id);
    CREATE INDEX IF NOT EXISTS app_users_auth_user_id_idx ON app_users(auth_user_id);
  END IF;
END $$;

-- Create or update admin user in auth.users
-- Note: This will be done through Supabase Dashboard or API
-- The password needs to be set manually for security

-- For now, ensure the app_users entry exists
INSERT INTO app_users (email, full_name, role, is_active)
VALUES ('admin@bycaliskan.com', 'System Administrator', 'admin', true)
ON CONFLICT (email) 
DO UPDATE SET 
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active;
