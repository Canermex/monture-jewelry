/*
  # Add Email Fields to Workshops

  1. Changes
    - Add `email` column to workshops table for workshop email address
    - Add `admin_email` column for admin notification email
    - Add `send_email_notifications` boolean flag (default true)

  2. Notes
    - Email fields are nullable to maintain backward compatibility
    - Notifications can be disabled per workshop
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workshops' AND column_name = 'email'
  ) THEN
    ALTER TABLE workshops ADD COLUMN email text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workshops' AND column_name = 'admin_email'
  ) THEN
    ALTER TABLE workshops ADD COLUMN admin_email text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'workshops' AND column_name = 'send_email_notifications'
  ) THEN
    ALTER TABLE workshops ADD COLUMN send_email_notifications boolean DEFAULT true;
  END IF;
END $$;
