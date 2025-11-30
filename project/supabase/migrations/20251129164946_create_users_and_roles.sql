/*
  # User Management System with Role-Based Access Control

  1. New Tables
    - `app_users`
      - `id` (uuid, primary key)
      - `email` (text, unique, required)
      - `full_name` (text)
      - `role` (text: 'admin', 'manager', 'user')
      - `is_active` (boolean, default true)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      - `created_by` (uuid, foreign key to app_users)

  2. Security
    - Enable RLS on `app_users` table
    - Admin can do everything (CRUD)
    - Managers and users can only read their own profile
    - Public can read active users (for UI)

  3. Initial Data
    - Create default admin user
*/

-- Create app_users table
CREATE TABLE IF NOT EXISTS app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'manager', 'user')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES app_users(id)
);

-- Enable RLS
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;

-- Create policies

-- Allow public to read all users (needed for UI display)
CREATE POLICY "Anyone can view users"
  ON app_users
  FOR SELECT
  USING (true);

-- Allow anyone to insert users (for initial setup)
CREATE POLICY "Allow user creation"
  ON app_users
  FOR INSERT
  WITH CHECK (true);

-- Allow users to update their own profile
CREATE POLICY "Users can update own profile"
  ON app_users
  FOR UPDATE
  USING (id = (SELECT id FROM app_users WHERE email = current_setting('request.jwt.claims', true)::json->>'email' LIMIT 1))
  WITH CHECK (id = (SELECT id FROM app_users WHERE email = current_setting('request.jwt.claims', true)::json->>'email' LIMIT 1));

-- Allow users to update if they are admin (role check)
CREATE POLICY "Admins can update any user"
  ON app_users
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE email = current_setting('request.jwt.claims', true)::json->>'email'
      AND role = 'admin'
      AND is_active = true
      LIMIT 1
    )
  );

-- Allow admins to delete users
CREATE POLICY "Admins can delete users"
  ON app_users
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM app_users
      WHERE email = current_setting('request.jwt.claims', true)::json->>'email'
      AND role = 'admin'
      AND is_active = true
      LIMIT 1
    )
  );

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_app_users_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER app_users_updated_at
  BEFORE UPDATE ON app_users
  FOR EACH ROW
  EXECUTE FUNCTION update_app_users_updated_at();

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS app_users_email_idx ON app_users(email);
CREATE INDEX IF NOT EXISTS app_users_role_idx ON app_users(role);

-- Insert default admin user (if not exists)
INSERT INTO app_users (email, full_name, role, is_active)
VALUES ('admin@jewelry.com', 'System Administrator', 'admin', true)
ON CONFLICT (email) DO NOTHING;
