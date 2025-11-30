/*
  # Activity Logs System for Monitoring User and System Movements

  1. New Tables
    - `activity_logs`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to app_users) - Who performed the action
      - `action_type` (text) - Type of action (create, update, delete, view, etc.)
      - `entity_type` (text) - What was affected (order, item, stone, workshop, etc.)
      - `entity_id` (uuid) - ID of the affected entity
      - `description` (text) - Human-readable description
      - `metadata` (jsonb) - Additional data (old values, new values, etc.)
      - `ip_address` (text) - User's IP address
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on `activity_logs` table
    - Users can only read logs (for transparency)
    - System automatically creates logs via triggers
    - Admins can view all logs

  3. Indexes
    - Index on user_id for fast user activity lookup
    - Index on entity_type and entity_id for entity history
    - Index on created_at for recent activity queries
    - Index on action_type for filtering by action

  4. Notes
    - This will track all important actions in the system
    - Useful for auditing, monitoring, and dashboard widgets
    - Can be extended with triggers on other tables
*/

-- Create activity_logs table
CREATE TABLE IF NOT EXISTS activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES app_users(id) ON DELETE SET NULL,
  action_type text NOT NULL CHECK (action_type IN (
    'create', 'update', 'delete', 'view', 
    'login', 'logout', 'export', 'import',
    'upload', 'download', 'assign', 'complete',
    'approve', 'reject', 'ship', 'receive'
  )),
  entity_type text NOT NULL CHECK (entity_type IN (
    'order', 'workshop_order', 'stl_file', 'loose_stone', 
    'user', 'supplier', 'workshop', 'model_3d_file',
    'snapshot', 'photo_360', 'report', 'setting'
  )),
  entity_id uuid,
  description text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- Create policies

-- Allow all authenticated users to read activity logs
CREATE POLICY "Authenticated users can view activity logs"
  ON activity_logs
  FOR SELECT
  TO authenticated
  USING (true);

-- Allow system to insert logs (via service role or triggers)
CREATE POLICY "Allow system to insert logs"
  ON activity_logs
  FOR INSERT
  WITH CHECK (true);

-- Admins can delete logs if needed (for cleanup)
CREATE POLICY "Admins can delete old logs"
  ON activity_logs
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

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS activity_logs_user_id_idx ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS activity_logs_entity_type_id_idx ON activity_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS activity_logs_created_at_idx ON activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS activity_logs_action_type_idx ON activity_logs(action_type);

-- Create function to log activity
CREATE OR REPLACE FUNCTION log_activity(
  p_user_id uuid,
  p_action_type text,
  p_entity_type text,
  p_entity_id uuid,
  p_description text,
  p_metadata jsonb DEFAULT '{}'::jsonb
) RETURNS uuid AS $$
DECLARE
  v_log_id uuid;
BEGIN
  INSERT INTO activity_logs (
    user_id,
    action_type,
    entity_type,
    entity_id,
    description,
    metadata
  ) VALUES (
    p_user_id,
    p_action_type,
    p_entity_type,
    p_entity_id,
    p_description,
    p_metadata
  ) RETURNING id INTO v_log_id;
  
  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger function for workshop orders
CREATE OR REPLACE FUNCTION log_workshop_order_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id uuid;
  v_description text;
BEGIN
  -- Get current user from app_users if available
  SELECT id INTO v_user_id 
  FROM app_users 
  WHERE email = current_setting('request.jwt.claims', true)::json->>'email'
  LIMIT 1;

  IF TG_OP = 'INSERT' THEN
    v_description := 'Created workshop order #' || NEW.operation_number;
    PERFORM log_activity(
      v_user_id,
      'create',
      'workshop_order',
      NEW.id,
      v_description,
      jsonb_build_object('status', NEW.status, 'workshop_id', NEW.workshop_id)
    );
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != NEW.status THEN
      v_description := 'Updated workshop order #' || NEW.operation_number || ' status to ' || NEW.status;
      PERFORM log_activity(
        v_user_id,
        'update',
        'workshop_order',
        NEW.id,
        v_description,
        jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status)
      );
    END IF;
    
    IF OLD.workshop_id != NEW.workshop_id OR (OLD.workshop_id IS NULL AND NEW.workshop_id IS NOT NULL) THEN
      v_description := 'Assigned workshop order #' || NEW.operation_number || ' to workshop';
      PERFORM log_activity(
        v_user_id,
        'assign',
        'workshop_order',
        NEW.id,
        v_description,
        jsonb_build_object('workshop_id', NEW.workshop_id)
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for workshop orders
DROP TRIGGER IF EXISTS workshop_orders_activity_trigger ON workshop_orders;
CREATE TRIGGER workshop_orders_activity_trigger
  AFTER INSERT OR UPDATE ON workshop_orders
  FOR EACH ROW
  EXECUTE FUNCTION log_workshop_order_changes();

-- Create trigger function for loose stones inventory
CREATE OR REPLACE FUNCTION log_loose_stone_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id uuid;
  v_description text;
BEGIN
  SELECT id INTO v_user_id 
  FROM app_users 
  WHERE email = current_setting('request.jwt.claims', true)::json->>'email'
  LIMIT 1;

  IF TG_OP = 'INSERT' THEN
    v_description := 'Added new stone to inventory: ' || COALESCE(NEW.shape, 'stone') || ' ' || NEW.size_mm || 'mm';
    PERFORM log_activity(
      v_user_id,
      'create',
      'loose_stone',
      NEW.id,
      v_description,
      jsonb_build_object('stone_type', NEW.stone_type, 'size_mm', NEW.size_mm)
    );
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.quantity != NEW.quantity THEN
      v_description := 'Updated stone quantity: ' || OLD.quantity || ' → ' || NEW.quantity;
      PERFORM log_activity(
        v_user_id,
        'update',
        'loose_stone',
        NEW.id,
        v_description,
        jsonb_build_object('old_quantity', OLD.quantity, 'new_quantity', NEW.quantity)
      );
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    v_description := 'Removed stone from inventory: ' || COALESCE(OLD.shape, 'stone');
    PERFORM log_activity(
      v_user_id,
      'delete',
      'loose_stone',
      OLD.id,
      v_description,
      jsonb_build_object('stone_type', OLD.stone_type, 'quantity', OLD.quantity)
    );
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for loose stones
DROP TRIGGER IF EXISTS loose_stones_activity_trigger ON loose_stones;
CREATE TRIGGER loose_stones_activity_trigger
  AFTER INSERT OR UPDATE OR DELETE ON loose_stones
  FOR EACH ROW
  EXECUTE FUNCTION log_loose_stone_changes();

-- Create trigger function for STL files
CREATE OR REPLACE FUNCTION log_stl_file_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id uuid;
  v_description text;
BEGIN
  SELECT id INTO v_user_id 
  FROM app_users 
  WHERE email = current_setting('request.jwt.claims', true)::json->>'email'
  LIMIT 1;

  IF TG_OP = 'INSERT' THEN
    v_description := 'Added new item: ' || NEW.title;
    PERFORM log_activity(
      v_user_id,
      'create',
      'stl_file',
      NEW.id,
      v_description,
      jsonb_build_object('piece_type', NEW.piece_type, 'sku', NEW.sku)
    );
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.title != NEW.title THEN
      v_description := 'Updated item: ' || OLD.title || ' → ' || NEW.title;
      PERFORM log_activity(
        v_user_id,
        'update',
        'stl_file',
        NEW.id,
        v_description,
        jsonb_build_object('old_title', OLD.title, 'new_title', NEW.title)
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for STL files
DROP TRIGGER IF EXISTS stl_files_activity_trigger ON stl_files;
CREATE TRIGGER stl_files_activity_trigger
  AFTER INSERT OR UPDATE ON stl_files
  FOR EACH ROW
  EXECUTE FUNCTION log_stl_file_changes();
