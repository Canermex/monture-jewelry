/*
  # Fix loose_stones trigger function

  Update the log_loose_stone_changes() function to use the correct field names
  that actually exist in the loose_stones table:
  - Replace size_mm with size (text field)
  - Make the function more robust by handling missing fields gracefully
*/

CREATE OR REPLACE FUNCTION public.log_loose_stone_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  v_user_id uuid;
  v_description text;
BEGIN
  SELECT id INTO v_user_id 
  FROM app_users 
  WHERE email = current_setting('request.jwt.claims', true)::json->>'email'
  LIMIT 1;

  IF TG_OP = 'INSERT' THEN
    v_description := 'Added new stone to inventory: ' || 
                     COALESCE(NEW.stone_type, 'stone') || 
                     COALESCE(' ' || NEW.shape, '') || 
                     COALESCE(' ' || NEW.size, '');
    PERFORM log_activity(
      v_user_id,
      'create',
      'loose_stone',
      NEW.id,
      v_description,
      jsonb_build_object(
        'stone_type', NEW.stone_type, 
        'shape', NEW.shape,
        'size', NEW.size,
        'quantity', NEW.quantity
      )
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
    v_description := 'Removed stone from inventory: ' || 
                     COALESCE(OLD.stone_type, 'stone') ||
                     COALESCE(' ' || OLD.shape, '');
    PERFORM log_activity(
      v_user_id,
      'delete',
      'loose_stone',
      OLD.id,
      v_description,
      jsonb_build_object(
        'stone_type', OLD.stone_type, 
        'shape', OLD.shape,
        'quantity', OLD.quantity
      )
    );
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$function$;
