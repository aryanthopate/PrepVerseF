
-- Drop the existing trigger first
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Use CREATE OR REPLACE to safely update the function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, role, email)
  VALUES (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    (new.raw_user_meta_data ->> 'role')::public.user_role,
    new.email
  );
  return new;
END;
$$;

-- Recreate the trigger to call the updated function
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Keep other functions as they are, but define them to ensure they exist
-- and to avoid previous errors. Using CREATE OR REPLACE is the safest approach.

CREATE OR REPLACE FUNCTION public.create_student_key_if_not_exists(p_student_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    existing_key text;
BEGIN
    SELECT secret_key INTO existing_key FROM student_keys WHERE student_id = p_student_id;
    IF existing_key IS NOT NULL THEN
        RETURN existing_key;
    END IF;
    INSERT INTO student_keys (student_id) VALUES (p_student_id)
    RETURNING secret_key INTO existing_key;
    RETURN existing_key;
END;
$$;


CREATE OR REPLACE FUNCTION public.link_student_by_key(p_parent_id uuid, p_secret_key text)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    l_student_id uuid;
BEGIN
    SELECT student_id INTO l_student_id FROM student_keys WHERE secret_key = p_secret_key;

    IF l_student_id IS NULL THEN
        RAISE EXCEPTION 'Invalid secret key';
    END IF;

    IF EXISTS (SELECT 1 FROM parent_student_link WHERE parent_id = p_parent_id AND student_id = l_student_id) THEN
        RAISE EXCEPTION 'Student is already linked to this parent.';
    END IF;

    INSERT INTO parent_student_link (parent_id, student_id) VALUES (p_parent_id, l_student_id);
END;
$$;


CREATE OR REPLACE FUNCTION public.reset_student_key(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update the secret_key for the specified user
  UPDATE public.student_keys
  SET secret_key = extensions.uuid_generate_v4()::text
  WHERE student_id = p_user_id;
END;
$$;

