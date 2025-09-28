-- Drop functions and triggers in reverse order of dependency
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS get_student_dashboard_overview(uuid);
DROP FUNCTION IF EXISTS get_student_analysis_data(uuid);
DROP FUNCTION IF EXISTS get_goal_analytics_data(uuid);
DROP FUNCTION IF EXISTS get_question_analytics_data(uuid);
DROP FUNCTION IF EXISTS get_test_analytics_data(uuid);
DROP FUNCTION IF EXISTS get_user_progress(uuid);
DROP FUNCTION IF EXISTS handle_new_user();
DROP FUNCTION IF EXISTS create_student_key_if_not_exists(uuid);
DROP FUNCTION IF EXISTS link_student_by_key(uuid, character varying);
DROP FUNCTION IF EXISTS get_linked_students(uuid);
DROP FUNCTION IF EXISTS reset_student_key(uuid);
DROP FUNCTION IF EXISTS update_test_result(integer,character varying,integer,timestamp with time zone,numeric,numeric,numeric,integer,integer,integer,character varying);

-- Create the function to handle new user creation
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, role, email)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'role', new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();


-- Function to get all data for the progress grid
CREATE OR REPLACE FUNCTION get_user_progress(p_user_id UUID)
RETURNS json AS $$
DECLARE
    result json;
BEGIN
    SELECT json_build_object(
        'exam_setting', (SELECT row_to_json(es) FROM exam_settings es WHERE es.user_id = p_user_id),
        'subjects', (SELECT COALESCE(json_agg(s), '[]') FROM subjects s WHERE s.user_id = p_user_id),
        'chapters', (SELECT COALESCE(json_agg(c), '[]') FROM chapters c WHERE c.user_id = p_user_id),
        'modules', (SELECT COALESCE(json_agg(m), '[]') FROM modules m WHERE m.user_id = p_user_id),
        'progress', (SELECT COALESCE(json_agg(p), '[]') FROM progress p WHERE p.user_id = p_user_id)
    ) INTO result;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function for student dashboard overview
CREATE OR REPLACE FUNCTION get_student_dashboard_overview(p_user_id UUID)
RETURNS json AS $$
DECLARE
  result json;
BEGIN
  SELECT json_build_object(
    'progress_percent', (
      SELECT 
        CASE 
          WHEN COUNT(DISTINCT m.id) * COUNT(DISTINCT c.id) > 0 THEN
            (COUNT(p.id)::decimal / (COUNT(DISTINCT m.id) * COUNT(DISTINCT c.id))) * 100
          ELSE 0 
        END
      FROM modules m
      CROSS JOIN chapters c
      LEFT JOIN progress p ON p.module_id = m.id AND p.chapter_id = c.id AND p.user_id = p_user_id AND p.completed = true
      WHERE m.user_id = p_user_id AND c.user_id = p_user_id
    ),
    'subject_progress', (
      SELECT json_agg(sp)
      FROM (
        SELECT
          s.id as subject_id,
          s.name as subject_name,
          CASE 
            WHEN COUNT(DISTINCT m.id) * COUNT(DISTINCT c.id) > 0 THEN
              (COUNT(p.id)::decimal / (COUNT(DISTINCT m.id) * COUNT(DISTINCT c.id))) * 100
            ELSE 0 
          END as progress_percent
        FROM subjects s
        LEFT JOIN chapters c ON c.subject_id = s.id AND c.user_id = p_user_id
        CROSS JOIN modules m
        LEFT JOIN progress p ON p.chapter_id = c.id AND p.module_id = m.id AND p.user_id = p_user_id AND p.completed = true
        WHERE s.user_id = p_user_id AND m.user_id = p_user_id
        GROUP BY s.id, s.name
      ) sp
    ),
    'today_goals', (
        SELECT json_agg(g)
        FROM goals g
        WHERE g.user_id = p_user_id and g.created_at >= CURRENT_DATE
    ),
    'total_questions_logged', (SELECT COALESCE(SUM(total_questions), 0) FROM question_logs WHERE user_id = p_user_id),
    'total_correct_questions', (SELECT COALESCE(SUM(correct_questions), 0) FROM question_logs WHERE user_id = p_user_id),
    'total_incorrect_questions', (SELECT COALESCE(SUM(incorrect_questions), 0) FROM question_logs WHERE user_id = p_user_id),
    'questions_last_7_days', (
        SELECT json_agg(daily_counts)
        FROM (
            SELECT
                d.date::date,
                COALESCE(SUM(ql.total_questions), 0) as count
            FROM generate_series(
                CURRENT_DATE - interval '6 days',
                CURRENT_DATE,
                '1 day'
            ) as d(date)
            LEFT JOIN question_logs ql ON ql.created_at::date = d.date AND ql.user_id = p_user_id
            GROUP BY d.date
            ORDER BY d.date
        ) daily_counts
    ),
    'total_tests_completed', (SELECT COUNT(*) FROM test_results WHERE user_id = p_user_id AND status = 'completed'),
    'avg_test_score', (
      SELECT COALESCE(AVG(CASE WHEN total_marks > 0 THEN (total_marks_obtained / total_marks) * 100 ELSE 0 END), 0) 
      FROM test_results WHERE user_id = p_user_id AND status = 'completed'
    ),
    'highest_test_score', (
      SELECT COALESCE(MAX(CASE WHEN total_marks > 0 THEN (total_marks_obtained / total_marks) * 100 ELSE 0 END), 0) 
      FROM test_results WHERE user_id = p_user_id AND status = 'completed'
    ),
    'upcoming_tests', (
        SELECT json_agg(ut)
        FROM (
            SELECT id, name, test_date 
            FROM test_results 
            WHERE user_id = p_user_id AND status = 'scheduled' AND test_date >= CURRENT_DATE 
            ORDER BY test_date ASC
        ) ut
    ),
    'progress_over_time', (
        WITH daily_progress AS (
            SELECT
                p.created_at::date as date,
                c.subject_id,
                COUNT(p.id) as completed_count
            FROM progress p
            JOIN chapters c ON p.chapter_id = c.id
            WHERE p.user_id = p_user_id AND p.completed = true
            GROUP BY p.created_at::date, c.subject_id
        ),
        cumulative_progress AS (
            SELECT
                date,
                subject_id,
                SUM(completed_count) OVER (PARTITION BY subject_id ORDER BY date) as cumulative_completed
            FROM daily_progress
        ),
        total_modules_per_subject AS (
             SELECT
                s.id as subject_id,
                s.name as subject_name,
                COUNT(c.id) * (SELECT COUNT(*) FROM modules WHERE user_id = p_user_id) as total_subject_modules
            FROM subjects s
            LEFT JOIN chapters c on s.id = c.subject_id
            WHERE s.user_id = p_user_id
            GROUP BY s.id, s.name
        )
        SELECT json_build_object(
            'subjectNames', (SELECT json_agg(name) FROM subjects WHERE user_id = p_user_id),
            'chartData', (
                SELECT json_agg(chart_data)
                FROM (
                    SELECT
                        cp.date,
                        json_object_agg(
                            tm.subject_name,
                            CASE WHEN tm.total_subject_modules > 0 
                                THEN (cp.cumulative_completed::decimal / tm.total_subject_modules) * 100
                                ELSE 0
                            END
                        ) as subjects
                    FROM cumulative_progress cp
                    JOIN total_modules_per_subject tm ON cp.subject_id = tm.subject_id
                    GROUP BY cp.date
                    ORDER BY cp.date
                ) chart_data
            )
        )
    ),
    'progress_analysis', (
        SELECT json_build_object(
            'subjects', (
                SELECT json_agg(sa)
                FROM (
                    SELECT
                        s.id,
                        s.name,
                        COUNT(c.id) * (SELECT COUNT(*) FROM modules WHERE user_id = p_user_id) as total_modules,
                        COUNT(p.id) as completed_modules,
                        json_agg(
                            json_build_object(
                                'id', c.id,
                                'name', c.name,
                                'completed_modules', (
                                    SELECT json_agg(m.name)
                                    FROM progress p_inner
                                    JOIN modules m ON p_inner.module_id = m.id
                                    WHERE p_inner.chapter_id = c.id AND p_inner.user_id = p_user_id AND p_inner.completed = true
                                )
                            )
                        ) FILTER (WHERE c.id IS NOT NULL) as chapters
                    FROM subjects s
                    LEFT JOIN chapters c ON c.subject_id = s.id AND c.user_id = p_user_id
                    LEFT JOIN progress p ON p.chapter_id = c.id AND p.user_id = p_user_id AND p.completed = true
                    LEFT JOIN modules m ON m.id = p.module_id
                    WHERE s.user_id = p_user_id
                    GROUP BY s.id, s.name
                ) sa
            )
        )
    )
  ) INTO result;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;


CREATE OR REPLACE FUNCTION get_student_analysis_data(p_user_id UUID)
RETURNS json AS $$
DECLARE
  result json;
BEGIN
  WITH ChapterAccuracy AS (
    SELECT
      ql.chapter_id,
      c.name as chapter_name,
      s.name as subject_name,
      SUM(ql.correct_questions) as total_correct,
      SUM(ql.total_questions) as total_attempted
    FROM question_logs ql
    JOIN chapters c ON ql.chapter_id = c.id
    JOIN subjects s ON c.subject_id = s.id
    WHERE ql.user_id = p_user_id
    GROUP BY ql.chapter_id, c.name, s.name
    HAVING SUM(ql.total_questions) > 0
  )
  SELECT json_build_object(
    'strengths', (
      SELECT json_agg(strengths)
      FROM (
        SELECT chapter_name, subject_name, (total_correct::decimal / total_attempted) * 100 as accuracy
        FROM ChapterAccuracy
        WHERE (total_correct::decimal / total_attempted) >= 0.8
        ORDER BY accuracy DESC, total_attempted DESC
        LIMIT 5
      ) strengths
    ),
    'weaknesses', (
      SELECT json_agg(weaknesses)
      FROM (
        SELECT chapter_name, subject_name, (total_correct::decimal / total_attempted) * 100 as accuracy
        FROM ChapterAccuracy
        WHERE (total_correct::decimal / total_attempted) < 0.6
        ORDER BY accuracy ASC, total_attempted DESC
        LIMIT 5
      ) weaknesses
    )
  ) INTO result;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;


CREATE OR REPLACE FUNCTION get_goal_analytics_data(p_user_id UUID)
RETURNS json AS $$
BEGIN
    RETURN (
        SELECT json_build_object(
            'all_goals', (SELECT json_agg(g) FROM goals g WHERE g.user_id = p_user_id)
        )
    );
END;
$$ LANGUAGE plpgsql;


CREATE OR REPLACE FUNCTION get_question_analytics_data(p_user_id UUID)
RETURNS json AS $$
BEGIN
    RETURN (
        SELECT json_build_object(
            'subjects', (SELECT json_agg(s) FROM subjects s WHERE s.user_id = p_user_id),
            'chapters', (SELECT json_agg(c) FROM chapters c WHERE c.user_id = p_user_id),
            'logs', (SELECT json_agg(ql) FROM question_logs ql WHERE ql.user_id = p_user_id),
            'categories', (SELECT json_agg(tc) FROM test_categories tc WHERE tc.user_id = p_user_id),
            'tests', (SELECT json_agg(tr) FROM test_results tr WHERE tr.user_id = p_user_id)
        )
    );
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_test_analytics_data(p_user_id UUID)
RETURNS json AS $$
BEGIN
    RETURN (
        SELECT json_build_object(
            'subjects', (SELECT json_agg(s) FROM subjects s WHERE s.user_id = p_user_id),
            'chapters', (SELECT json_agg(c) FROM chapters c WHERE c.user_id = p_user_id),
            'tests', (SELECT json_agg(tr) FROM test_results tr WHERE tr.user_id = p_user_id),
            'categories', (SELECT json_agg(tc) FROM test_categories tc WHERE tc.user_id = p_user_id)
        )
    );
END;
$$ LANGUAGE plpgsql;


CREATE OR REPLACE FUNCTION create_student_key_if_not_exists(p_student_id UUID)
RETURNS VARCHAR AS $$
DECLARE
    existing_key VARCHAR;
    new_key VARCHAR;
BEGIN
    SELECT secret_key INTO existing_key FROM student_keys WHERE student_id = p_student_id;
    IF existing_key IS NOT NULL THEN
        RETURN existing_key;
    ELSE
        new_key := 'sk_' || substr(md5(random()::text || clock_timestamp()::text), 1, 24);
        INSERT INTO student_keys (student_id, secret_key) VALUES (p_student_id, new_key);
        RETURN new_key;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_linked_students(p_parent_id UUID)
RETURNS TABLE(id UUID, name TEXT) AS $$
BEGIN
    RETURN QUERY
    SELECT p.id, p.name FROM profiles p
    JOIN parent_student_links l ON p.id = l.student_id
    WHERE l.parent_id = p_parent_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION link_student_by_key(p_parent_id UUID, p_secret_key VARCHAR)
RETURNS void AS $$
DECLARE
    student_id_to_link UUID;
BEGIN
    SELECT student_id INTO student_id_to_link FROM student_keys WHERE secret_key = p_secret_key;
    
    IF student_id_to_link IS NULL THEN
        RAISE EXCEPTION 'Invalid secret key';
    END IF;
    
    INSERT INTO parent_student_links (parent_id, student_id)
    VALUES (p_parent_id, student_id_to_link)
    ON CONFLICT (parent_id, student_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION reset_student_key(p_user_id UUID)
RETURNS void AS $$
DECLARE
    new_key VARCHAR;
BEGIN
    new_key := 'sk_' || substr(md5(random()::text || clock_timestamp()::text), 1, 24);
    UPDATE student_keys SET secret_key = new_key WHERE student_id = p_user_id;
    IF NOT FOUND THEN
        INSERT INTO student_keys (student_id, secret_key) VALUES (p_user_id, new_key);
    END IF;
END;
$$ LANGUAGE plpgsql;


CREATE OR REPLACE FUNCTION update_test_result(
    p_test_id integer,
    p_name character varying,
    p_category_id integer,
    p_test_date timestamp with time zone,
    p_total_marks numeric,
    p_marks_for_correct numeric,
    p_negative_marks numeric,
    p_correct_questions integer,
    p_incorrect_questions integer,
    p_unattempted_questions integer,
    p_status character varying
)
RETURNS void AS $$
DECLARE
    v_total_marks_obtained numeric;
BEGIN
    IF p_status = 'completed' THEN
        v_total_marks_obtained := (p_correct_questions * p_marks_for_correct) - (p_incorrect_questions * p_negative_marks);
    ELSE
        v_total_marks_obtained := 0; -- Or keep existing if that's the logic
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
        total_marks_obtained = v_total_marks_obtained,
        status = p_status::test_status
    WHERE id = p_test_id;
END;
$$ LANGUAGE plpgsql;
