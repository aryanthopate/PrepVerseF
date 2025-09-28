
-- Drop dependent trigger first
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Drop all functions to ensure a clean slate
DROP FUNCTION IF EXISTS handle_new_user();
DROP FUNCTION IF EXISTS get_user_progress(uuid);
DROP FUNCTION IF EXISTS setup_user_exam(uuid, text, text[], text[]);
DROP FUNCTION IF EXISTS get_student_dashboard_overview(uuid);
DROP FUNCTION IF EXISTS get_goal_analytics_data(uuid);
DROP FUNCTION IF EXISTS create_student_key_if_not_exists(uuid);
DROP FUNCTION IF EXISTS get_linked_students(uuid);
DROP FUNCTION IF EXISTS link_student_by_key(uuid, text);
DROP FUNCTION IF EXISTS reset_student_key(uuid);
DROP FUNCTION IF EXISTS get_question_analytics_data(uuid);
DROP FUNCTION IF EXISTS get_student_analysis_data(uuid);
DROP FUNCTION IF EXISTS get_test_analytics_data(uuid);
DROP FUNCTION IF EXISTS update_test_result(integer,text,integer,timestamp with time zone,integer,numeric,numeric,integer,integer,integer,public.test_status);

--
-- Create the function to handle new user creation
-- This is the corrected version that saves the email.
--
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, role, email, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'role',
    NEW.email,  -- Correctly captures the email
    NEW.raw_user_meta_data ->> 'avatar_url'
  );
  RETURN NEW;
END;
$$;

--
-- Recreate the trigger to call the new function
--
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();


--
-- Recreate all other functions
--

CREATE OR REPLACE FUNCTION public.get_user_progress(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
    exam_setting_json json;
    subjects_json json;
    chapters_json json;
    modules_json json;
    progress_json json;
BEGIN
    SELECT to_json(es.*) INTO exam_setting_json FROM exam_settings es WHERE es.user_id = p_user_id LIMIT 1;
    SELECT json_agg(s.*) INTO subjects_json FROM subjects s WHERE s.user_id = p_user_id;
    SELECT json_agg(c.*) INTO chapters_json FROM chapters c WHERE c.user_id = p_user_id;
    SELECT json_agg(m.*) INTO modules_json FROM modules m WHERE m.user_id = p_user_id;
    SELECT json_agg(p.*) INTO progress_json FROM progress p WHERE p.user_id = p_user_id;

    RETURN json_build_object(
        'exam_setting', exam_setting_json,
        'subjects', COALESCE(subjects_json, '[]'::json),
        'chapters', COALESCE(chapters_json, '[]'::json),
        'modules', COALESCE(modules_json, '[]'::json),
        'progress', COALESCE(progress_json, '[]'::json)
    );
END;
$$;


CREATE OR REPLACE FUNCTION public.setup_user_exam(p_user_id uuid, p_exam_name text, p_subjects text[], p_modules text[])
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    subject_name text;
    module_name text;
BEGIN
    -- Set up exam setting
    INSERT INTO exam_settings (user_id, exam_name) VALUES (p_user_id, p_exam_name);
    
    -- Set up subjects
    FOREACH subject_name IN ARRAY p_subjects
    LOOP
        INSERT INTO subjects (user_id, name) VALUES (p_user_id, subject_name);
    END LOOP;

    -- Set up modules
    FOREACH module_name IN ARRAY p_modules
    LOOP
        INSERT INTO modules (user_id, name) VALUES (p_user_id, module_name);
    END LOOP;
END;
$$;


CREATE OR REPLACE FUNCTION public.get_student_dashboard_overview(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
    result json;
    progress_analysis_data json;
BEGIN
    -- Calculate progress analysis data first
    WITH subject_progress AS (
        SELECT 
            s.id,
            s.name,
            COUNT(m.id) as total_modules,
            COUNT(p.id) as completed_modules
        FROM subjects s
        JOIN chapters c ON c.subject_id = s.id AND c.user_id = p_user_id
        JOIN modules m ON m.user_id = p_user_id
        LEFT JOIN progress p ON p.chapter_id = c.id AND p.module_id = m.id AND p.completed = true AND p.user_id = p_user_id
        WHERE s.user_id = p_user_id
        GROUP BY s.id
    ),
    chapter_details AS (
        SELECT
            c.id,
            c.subject_id,
            c.name,
            (SELECT json_agg(m.name) 
             FROM modules m
             JOIN progress p ON p.module_id = m.id AND p.chapter_id = c.id AND p.user_id = p_user_id AND p.completed = true
             WHERE m.user_id = p_user_id
            ) as completed_modules
        FROM chapters c
        WHERE c.user_id = p_user_id
    )
    SELECT json_build_object(
        'subjects', (SELECT json_agg(json_build_object(
            'id', sp.id,
            'name', sp.name,
            'total_modules', sp.total_modules,
            'completed_modules', sp.completed_modules,
            'chapters', (SELECT json_agg(cd.*) FROM chapter_details cd WHERE cd.subject_id = sp.id)
        )) FROM subject_progress sp)
    ) INTO progress_analysis_data;

    SELECT json_build_object(
        'progress_percent', (
            SELECT 
                CASE
                    WHEN COUNT(m.id) * COUNT(DISTINCT c.id) > 0 THEN
                        (COUNT(p.id)::decimal / (COUNT(DISTINCT m.id) * COUNT(DISTINCT c.id))) * 100
                    ELSE 0
                END
            FROM chapters c
            CROSS JOIN modules m
            LEFT JOIN progress p ON p.chapter_id = c.id AND p.module_id = m.id AND p.completed = true AND p.user_id = p_user_id
            WHERE c.user_id = p_user_id AND m.user_id = p_user_id
        ),
        'subject_progress', (
            SELECT json_agg(sp)
            FROM (
                SELECT 
                    s.id as subject_id,
                    s.name as subject_name,
                    CASE 
                        WHEN COUNT(m.id) * COUNT(DISTINCT c.id) > 0 THEN
                            (COUNT(p.id)::decimal / (COUNT(DISTINCT m.id) * COUNT(DISTINCT c.id))) * 100
                        ELSE 0
                    END as progress_percent
                FROM subjects s
                JOIN chapters c ON c.subject_id = s.id AND c.user_id = p_user_id
                CROSS JOIN modules m
                LEFT JOIN progress p ON p.chapter_id = c.id AND p.module_id = m.id AND p.completed = true AND p.user_id = p_user_id
                WHERE s.user_id = p_user_id AND m.user_id = p_user_id
                GROUP BY s.id, s.name
            ) sp
        ),
        'today_goals', (SELECT json_agg(g.*) FROM goals g WHERE g.user_id = p_user_id AND g.created_at >= CURRENT_DATE),
        'total_questions_logged', (SELECT COALESCE(SUM(total_questions), 0) FROM question_logs WHERE user_id = p_user_id),
        'total_correct_questions', (SELECT COALESCE(SUM(correct_questions), 0) FROM question_logs WHERE user_id = p_user_id),
        'total_incorrect_questions', (SELECT COALESCE(SUM(incorrect_questions), 0) FROM question_logs WHERE user_id = p_user_id),
        'questions_last_7_days', (
            SELECT json_agg(daily_counts)
            FROM (
                SELECT
                    (CURRENT_DATE - i) as date,
                    COALESCE((
                        SELECT SUM(total_questions)
                        FROM question_logs
                        WHERE user_id = p_user_id AND created_at >= (CURRENT_DATE - i) AND created_at < (CURRENT_DATE - i + 1)
                    ), 0) as count
                FROM generate_series(0, 6) as i
                ORDER BY date ASC
            ) as daily_counts
        ),
        'total_tests_completed', (SELECT COUNT(*) FROM test_results WHERE user_id = p_user_id AND status = 'completed'),
        'avg_test_score', (SELECT AVG((total_marks_obtained / total_marks) * 100) FROM test_results WHERE user_id = p_user_id AND status = 'completed' AND total_marks > 0),
        'highest_test_score', (SELECT MAX((total_marks_obtained / total_marks) * 100) FROM test_results WHERE user_id = p_user_id AND status = 'completed' AND total_marks > 0),
        'upcoming_tests', (SELECT json_agg(t.*) FROM (SELECT id, name, test_date FROM test_results WHERE user_id = p_user_id AND status = 'scheduled' AND test_date >= CURRENT_DATE ORDER BY test_date ASC LIMIT 5) as t),
        'progress_over_time', (
             WITH daily_progress AS (
                SELECT
                    p.created_at::date as date,
                    c.subject_id,
                    COUNT(DISTINCT p.chapter_id, p.module_id) as completed_count
                FROM progress p
                JOIN chapters c ON p.chapter_id = c.id
                WHERE p.user_id = p_user_id AND p.completed = true
                GROUP BY p.created_at::date, c.subject_id
            ),
            total_modules_per_subject AS (
                SELECT
                    c.subject_id,
                    s.name as subject_name,
                    COUNT(DISTINCT c.id, m.id) as total_count
                FROM chapters c
                CROSS JOIN modules m
                WHERE c.user_id = p_user_id AND m.user_id = p_user_id
                GROUP BY c.subject_id, s.name
            ),
            cumulative_progress AS (
                SELECT
                    d.date,
                    tms.subject_id,
                    tms.subject_name,
                    tms.total_count,
                    SUM(dp.completed_count) OVER (PARTITION BY tms.subject_id ORDER BY d.date) as cumulative_completed
                FROM (SELECT DISTINCT date FROM daily_progress) d
                CROSS JOIN total_modules_per_subject tms
                LEFT JOIN daily_progress dp ON dp.date = d.date AND dp.subject_id = tms.subject_id
            )
            SELECT json_build_object(
                'subjectNames', (SELECT json_agg(DISTINCT subject_name) FROM total_modules_per_subject),
                'chartData', (
                    SELECT json_agg(
                        json_build_object(
                            'date', cp.date,
                            'subjects', (
                                SELECT json_object_agg(
                                    cp_inner.subject_name,
                                    CASE WHEN cp_inner.total_count > 0 THEN
                                        (cp_inner.cumulative_completed * 100.0 / cp_inner.total_count)
                                    ELSE 0 END
                                )
                                FROM cumulative_progress cp_inner
                                WHERE cp_inner.date = cp.date
                            )
                        )
                    )
                    FROM (SELECT DISTINCT date FROM cumulative_progress) cp
                )
            )
        ),
        'progress_analysis', progress_analysis_data
    ) INTO result;

    RETURN result;
END;
$$;


CREATE OR REPLACE FUNCTION public.get_goal_analytics_data(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN (
        SELECT json_build_object(
            'all_goals', (SELECT json_agg(g.*) FROM goals g WHERE g.user_id = p_user_id)
        )
    );
END;
$$;


CREATE OR REPLACE FUNCTION public.create_student_key_if_not_exists(p_student_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    existing_key text;
    new_key text;
BEGIN
    -- Check if a key already exists for the student
    SELECT secret_key INTO existing_key FROM student_keys WHERE student_id = p_student_id;

    -- If a key exists, return it
    IF existing_key IS NOT NULL THEN
        RETURN existing_key;
    END IF;

    -- If no key exists, generate a new one
    new_key := 'sk_' || substr(md5(random()::text || clock_timestamp()::text), 1, 24);
    
    -- Insert the new key
    INSERT INTO student_keys (student_id, secret_key)
    VALUES (p_student_id, new_key);

    -- Return the new key
    RETURN new_key;
END;
$$;


CREATE OR REPLACE FUNCTION public.get_linked_students(p_parent_id uuid)
RETURNS TABLE(id uuid, name text)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT p.id, p.name FROM profiles p
    JOIN parent_student_links l ON p.id = l.student_id
    WHERE l.parent_id = p_parent_id;
END;
$$;


CREATE OR REPLACE FUNCTION public.link_student_by_key(p_parent_id uuid, p_secret_key text)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    v_student_id uuid;
BEGIN
    -- Find the student_id associated with the secret key
    SELECT student_id INTO v_student_id FROM student_keys WHERE secret_key = p_secret_key;

    -- If no student is found, raise an error
    IF v_student_id IS NULL THEN
        RAISE EXCEPTION 'Invalid secret key provided.';
    END IF;
    
    -- Check if the link already exists
    IF EXISTS (SELECT 1 FROM parent_student_links WHERE parent_id = p_parent_id AND student_id = v_student_id) THEN
        RAISE EXCEPTION 'Student is already linked to this parent account.';
    END IF;

    -- Insert the new link
    INSERT INTO parent_student_links (parent_id, student_id)
    VALUES (p_parent_id, v_student_id);
END;
$$;


CREATE OR REPLACE FUNCTION public.reset_student_key(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_key text;
BEGIN
    -- Generate a new secret key
    new_key := 'sk_' || substr(md5(random()::text || clock_timestamp()::text), 1, 24);

    -- Update the key in the student_keys table
    UPDATE student_keys
    SET secret_key = new_key
    WHERE student_id = p_user_id;

    -- If no key existed, this will do nothing, which is fine.
    -- If you want to ensure a key is created if it doesn't exist, you could use an UPSERT or check existence first.
    IF NOT FOUND THEN
        INSERT INTO student_keys (student_id, secret_key) VALUES (p_user_id, new_key);
    END IF;
END;
$$;


CREATE OR REPLACE FUNCTION public.get_question_analytics_data(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN json_build_object(
        'subjects', (SELECT json_agg(s.*) FROM subjects s WHERE s.user_id = p_user_id),
        'chapters', (SELECT json_agg(c.*) FROM chapters c WHERE c.user_id = p_user_id),
        'logs', (SELECT json_agg(ql.* ORDER BY ql.created_at DESC) FROM question_logs ql WHERE ql.user_id = p_user_id),
        'categories', (SELECT json_agg(tc.*) FROM test_categories tc WHERE tc.user_id = p_user_id),
        'tests', (SELECT json_agg(tr.*) FROM test_results tr WHERE tr.user_id = p_user_id)
    );
END;
$$;


CREATE OR REPLACE FUNCTION public.get_student_analysis_data(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
  strengths_json json;
  weaknesses_json json;
BEGIN
    WITH ChapterAccuracy AS (
        SELECT
            c.id AS chapter_id,
            c.name AS chapter_name,
            s.name AS subject_name,
            SUM(ql.correct_questions) AS total_correct,
            SUM(ql.total_questions) AS total_attempted
        FROM
            question_logs ql
        JOIN
            chapters c ON ql.chapter_id = c.id
        JOIN
            subjects s ON c.subject_id = s.id
        WHERE
            ql.user_id = p_user_id
            AND ql.total_questions > 0
        GROUP BY
            c.id, s.name
        HAVING SUM(ql.total_questions) >= 10 -- Minimum 10 questions to be considered
    )
    SELECT json_agg(row_to_json(t)) INTO strengths_json
    FROM (
        SELECT
            chapter_name,
            subject_name,
            (total_correct::decimal / total_attempted) * 100 AS accuracy
        FROM
            ChapterAccuracy
        WHERE
            (total_correct::decimal / total_attempted) >= 0.8
        ORDER BY
            accuracy DESC, total_attempted DESC
        LIMIT 5
    ) t;

    SELECT json_agg(row_to_json(t)) INTO weaknesses_json
    FROM (
        SELECT
            chapter_name,
            subject_name,
            (total_correct::decimal / total_attempted) * 100 AS accuracy
        FROM
            ChapterAccuracy
        WHERE
            (total_correct::decimal / total_attempted) < 0.6
        ORDER BY
            accuracy ASC, total_attempted DESC
        LIMIT 5
    ) t;

    RETURN json_build_object(
        'strengths', strengths_json,
        'weaknesses', weaknesses_json
    );
END;
$$;


CREATE OR REPLACE FUNCTION public.get_test_analytics_data(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN json_build_object(
        'subjects', (SELECT json_agg(s.*) FROM subjects s WHERE s.user_id = p_user_id),
        'chapters', (SELECT json_agg(c.*) FROM chapters c WHERE c.user_id = p_user_id),
        'tests', (SELECT json_agg(tr.* ORDER BY tr.test_date DESC) FROM test_results tr WHERE tr.user_id = p_user_id),
        'categories', (SELECT json_agg(tc.* ORDER BY tc.name) FROM test_categories tc WHERE tc.user_id = p_user_id)
    );
END;
$$;


CREATE OR REPLACE FUNCTION public.update_test_result(
    p_test_id integer,
    p_name text,
    p_category_id integer,
    p_test_date timestamp with time zone,
    p_total_marks integer,
    p_marks_for_correct numeric,
    p_negative_marks numeric,
    p_correct_questions integer,
    p_incorrect_questions integer,
    p_unattempted_questions integer,
    p_status public.test_status
)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    v_total_marks_obtained numeric;
BEGIN
    -- Calculate total marks obtained if completing the test
    IF p_status = 'completed' THEN
        v_total_marks_obtained := (p_correct_questions * p_marks_for_correct) - (p_incorrect_questions * p_negative_marks);
    ELSE
        -- Retain existing marks if just updating other details of a completed test
        SELECT total_marks_obtained INTO v_total_marks_obtained
        FROM test_results
        WHERE id = p_test_id;
    END IF;

    UPDATE test_results
    SET
        name = p_name,
        category_id = p_category_id,
        test_date = p_test_date,
        total_marks = p_total_marks,
        marks_for_correct = p_marks_for_correct,
        negative_marks = p_negative_marks,
        correct_questions = p_correct_questions,
        incorrect_questions = p_incorrect_questions,
        unattempted_questions = p_unattempted_questions,
        status = p_status,
        total_marks_obtained = v_total_marks_obtained
    WHERE
        id = p_test_id;
END;
$$;

