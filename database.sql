
-- Drop existing functions to avoid conflicts
DROP FUNCTION IF EXISTS handle_new_user();
DROP FUNCTION IF EXISTS get_user_progress(uuid);
DROP FUNCTION IF EXISTS get_student_dashboard_overview(uuid);
DROP FUNCTION IF EXISTS get_student_analysis_data(uuid);
DROP FUNCTION IF EXISTS get_goal_analytics_data(uuid);
DROP FUNCTION IF EXISTS get_question_analytics_data(uuid);
DROP FUNCTION IF EXISTS get_test_analytics_data(uuid);
DROP FUNCTION IF EXISTS setup_user_exam(uuid, text, text[], text[]);
DROP FUNCTION IF EXISTS update_test_result(integer,text,integer,timestamp with time zone,numeric,numeric,numeric,integer,integer,integer,text);
DROP FUNCTION IF EXISTS create_student_key_if_not_exists(uuid);
DROP FUNCTION IF EXISTS reset_student_key(uuid);
DROP FUNCTION IF EXISTS link_student_by_key(uuid, text);
DROP FUNCTION IF EXISTS get_linked_students(uuid);


-- Enable HTTP extension
CREATE EXTENSION IF NOT EXISTS http;

-- Create a table for public profiles
CREATE TABLE IF NOT EXISTS profiles (
  id uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  role TEXT,
  email TEXT,
  avatar_url TEXT
);

-- Set up Row Level Security (RLS)
-- See https://supabase.com/docs/guides/auth/row-level-security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone." ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile." ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile." ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- This trigger automatically creates a profile for new users.
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, role, email)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'role', new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();


-- Table for exam settings
CREATE TABLE IF NOT EXISTS exam_settings (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid() REFERENCES profiles(id) ON DELETE CASCADE,
    exam_name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE exam_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own exam settings." ON exam_settings FOR ALL USING (auth.uid() = id);

-- Table for subjects
CREATE TABLE IF NOT EXISTS subjects (
    id SERIAL PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, name)
);
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own subjects." ON subjects FOR ALL USING (auth.uid() = user_id);


-- Table for chapters
CREATE TABLE IF NOT EXISTS chapters (
    id SERIAL PRIMARY KEY,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, subject_id, name)
);
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own chapters." ON chapters FOR ALL USING (auth.uid() = user_id);

-- Table for modules
CREATE TABLE IF NOT EXISTS modules (
    id SERIAL PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, name)
);
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own modules." ON modules FOR ALL USING (auth.uid() = user_id);


-- Table for progress tracking
CREATE TABLE IF NOT EXISTS progress (
    id SERIAL PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    chapter_id INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    completed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, chapter_id, module_id)
);
ALTER TABLE progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own progress." ON progress FOR ALL USING (auth.uid() = user_id);

-- Table for question logs
CREATE TABLE IF NOT EXISTS question_logs (
    id SERIAL PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    chapter_id INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    total_questions INTEGER NOT NULL,
    correct_questions INTEGER NOT NULL,
    incorrect_questions INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE question_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own question logs." ON question_logs FOR ALL USING (auth.uid() = user_id);


-- Table for goals
CREATE TABLE IF NOT EXISTS goals (
    id SERIAL PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    goal_text TEXT NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own goals." ON goals FOR ALL USING (auth.uid() = user_id);

-- Table for test categories
CREATE TABLE IF NOT EXISTS test_categories (
    id SERIAL PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, name)
);
ALTER TABLE test_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own test categories." ON test_categories FOR ALL USING (auth.uid() = user_id);


-- Table for test results
CREATE TABLE IF NOT EXISTS test_results (
    id SERIAL PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES test_categories(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    test_date TIMESTAMPTZ NOT NULL,
    test_type TEXT NOT NULL,
    subjects INTEGER[],
    chapters INTEGER[],
    total_marks NUMERIC NOT NULL,
    marks_for_correct NUMERIC NOT NULL,
    negative_marks NUMERIC NOT NULL,
    correct_questions INTEGER,
    incorrect_questions INTEGER,
    unattempted_questions INTEGER,
    total_marks_obtained NUMERIC,
    status TEXT NOT NULL DEFAULT 'completed', -- 'completed' or 'scheduled'
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own test results." ON test_results FOR ALL USING (auth.uid() = user_id);


-- Table for parent-student relationships
CREATE TABLE IF NOT EXISTS parent_student_links (
    id SERIAL PRIMARY KEY,
    parent_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    student_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(parent_id, student_id)
);
ALTER TABLE parent_student_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parents can manage their own links." ON parent_student_links FOR ALL USING (auth.uid() = parent_id);
CREATE POLICY "Students can view who is linked to them." ON parent_student_links FOR SELECT USING (auth.uid() = student_id);


-- Table for student secret keys
CREATE TABLE IF NOT EXISTS student_secret_keys (
    id uuid PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
    secret_key TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE student_secret_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own secret key." ON student_secret_keys FOR SELECT USING (auth.uid() = id);


-- RPC function to get all data for progress grid
CREATE OR REPLACE FUNCTION get_user_progress(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    exam_setting_data json;
    subjects_data json;
    chapters_data json;
    modules_data json;
    progress_data json;
BEGIN
    SELECT to_json(e) INTO exam_setting_data FROM exam_settings e WHERE e.id = p_user_id;
    SELECT json_agg(to_json(s)) INTO subjects_data FROM subjects s WHERE s.user_id = p_user_id;
    SELECT json_agg(to_json(c)) INTO chapters_data FROM chapters c WHERE c.user_id = p_user_id;
    SELECT json_agg(to_json(m)) INTO modules_data FROM modules m WHERE m.user_id = p_user_id;
    SELECT json_agg(to_json(p)) INTO progress_data FROM progress p WHERE p.user_id = p_user_id;

    RETURN json_build_object(
        'exam_setting', exam_setting_data,
        'subjects', COALESCE(subjects_data, '[]'::json),
        'chapters', COALESCE(chapters_data, '[]'::json),
        'modules', COALESCE(modules_data, '[]'::json),
        'progress', COALESCE(progress_data, '[]'::json)
    );
END;
$$;


-- RPC to get dashboard overview data
CREATE OR REPLACE FUNCTION get_student_dashboard_overview(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
    total_modules_count INTEGER;
    completed_modules_count INTEGER;
    progress_percent NUMERIC;
    subject_progress_data json;
    today_goals_data json;
    total_questions INTEGER;
    total_correct INTEGER;
    total_incorrect INTEGER;
    last_7_days_data json;
    total_tests INTEGER;
    avg_score NUMERIC;
    highest_score NUMERIC;
    upcoming_tests_data json;
    progress_over_time_data json;
    progress_analysis_data json;
BEGIN
    -- Syllabus Progress
    SELECT COUNT(*) INTO total_modules_count FROM chapters c CROSS JOIN modules m WHERE c.user_id = p_user_id AND m.user_id = p_user_id;
    SELECT COUNT(*) INTO completed_modules_count FROM progress WHERE user_id = p_user_id AND completed = true;
    progress_percent := CASE WHEN total_modules_count > 0 THEN (completed_modules_count::NUMERIC / total_modules_count) * 100 ELSE 0 END;

    -- Subject-wise Progress
    SELECT json_agg(sp) INTO subject_progress_data FROM (
        SELECT 
            s.id as subject_id,
            s.name as subject_name,
            (COUNT(p.id)::NUMERIC / GREATEST(COUNT(DISTINCT c.id) * (SELECT COUNT(*) FROM modules WHERE user_id = p_user_id), 1)) * 100 as progress_percent
        FROM subjects s
        LEFT JOIN chapters c ON s.id = c.subject_id
        LEFT JOIN progress p ON c.id = p.chapter_id AND p.completed = true
        WHERE s.user_id = p_user_id
        GROUP BY s.id
    ) sp;

    -- Today's Goals
    SELECT json_agg(g) INTO today_goals_data FROM goals g WHERE g.user_id = p_user_id AND g.created_at >= date_trunc('day', NOW());

    -- Question Log Stats
    SELECT 
        COALESCE(SUM(total_questions), 0),
        COALESCE(SUM(correct_questions), 0),
        COALESCE(SUM(incorrect_questions), 0)
    INTO total_questions, total_correct, total_incorrect
    FROM question_logs
    WHERE user_id = p_user_id;

    -- Questions last 7 days
    SELECT json_agg(d) INTO last_7_days_data FROM (
        SELECT to_char(date_series, 'YYYY-MM-DD') as date, COALESCE(q.count, 0) as count
        FROM generate_series(NOW() - interval '6 days', NOW(), '1 day') as date_series
        LEFT JOIN (
            SELECT date_trunc('day', created_at) as day, SUM(total_questions) as count
            FROM question_logs
            WHERE user_id = p_user_id AND created_at >= NOW() - interval '6 days'
            GROUP BY day
        ) q ON date_trunc('day', date_series) = q.day
    ) d;

    -- Test Performance
    SELECT 
        COUNT(*),
        COALESCE(AVG((total_marks_obtained / total_marks) * 100), 0),
        COALESCE(MAX((total_marks_obtained / total_marks) * 100), 0)
    INTO total_tests, avg_score, highest_score
    FROM test_results
    WHERE user_id = p_user_id AND status = 'completed';

    -- Upcoming Tests
    SELECT json_agg(t) INTO upcoming_tests_data FROM (
        SELECT id, name, test_date 
        FROM test_results 
        WHERE user_id = p_user_id AND test_date >= NOW() AND status = 'scheduled'
        ORDER BY test_date ASC
        LIMIT 5
    ) t;
    
    -- Progress over Time
    WITH subject_names AS (
        SELECT name FROM subjects WHERE user_id = p_user_id
    )
    SELECT json_build_object(
        'chartData', (
            SELECT json_agg(chart_points)
            FROM (
                SELECT
                    p.created_at::date::text AS date,
                    json_object_agg(s.name, p_agg.progress_percent) AS subjects
                FROM
                    progress p
                JOIN chapters c ON p.chapter_id = c.id
                JOIN subjects s ON c.subject_id = s.id
                CROSS JOIN LATERAL (
                    SELECT
                        (COUNT(CASE WHEN prog.completed THEN 1 END)::decimal / GREATEST(COUNT(prog.id), 1)) * 100 AS progress_percent
                    FROM
                        progress prog
                    WHERE
                        prog.user_id = p_user_id AND prog.created_at <= p.created_at AND prog.chapter_id IN (SELECT id FROM chapters WHERE subject_id = s.id)
                ) p_agg
                WHERE p.user_id = p_user_id AND p.completed = true
                GROUP BY p.created_at::date, s.name
                ORDER BY p.created_at::date
            ) chart_points
        ),
        'subjectNames', (SELECT json_agg(name) FROM subject_names)
    ) INTO progress_over_time_data;

    -- Progress analysis
    SELECT json_build_object(
        'subjects', (
            SELECT json_agg(s_data)
            FROM (
                SELECT
                    s.id,
                    s.name,
                    (SELECT COUNT(*) FROM modules WHERE user_id = p_user_id) * (SELECT COUNT(*) FROM chapters WHERE subject_id = s.id AND user_id = p_user_id) as total_modules,
                    (SELECT COUNT(*) FROM progress p JOIN chapters c ON p.chapter_id = c.id WHERE p.user_id = p_user_id AND c.subject_id = s.id AND p.completed = true) as completed_modules,
                    (
                        SELECT json_agg(c_data)
                        FROM (
                            SELECT
                                c.id,
                                c.name,
                                (SELECT json_agg(m.name) FROM modules m JOIN progress p ON m.id = p.module_id WHERE p.user_id = p_user_id AND p.chapter_id = c.id AND p.completed = true) as completed_modules
                            FROM chapters c
                            WHERE c.subject_id = s.id AND c.user_id = p_user_id
                        ) c_data
                    ) as chapters
                FROM subjects s
                WHERE s.user_id = p_user_id
            ) s_data
        )
    ) INTO progress_analysis_data;


    RETURN json_build_object(
        'progress_percent', progress_percent,
        'subject_progress', subject_progress_data,
        'today_goals', today_goals_data,
        'total_questions_logged', total_questions,
        'total_correct_questions', total_correct,
        'total_incorrect_questions', total_incorrect,
        'questions_last_7_days', last_7_days_data,
        'total_tests_completed', total_tests,
        'avg_test_score', avg_score,
        'highest_test_score', highest_score,
        'upcoming_tests', upcoming_tests_data,
        'progress_over_time', progress_over_time_data,
        'progress_analysis', progress_analysis_data
    );
END;
$$;


-- Function for student analysis data
CREATE OR REPLACE FUNCTION get_student_analysis_data(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
    analysis_data json;
BEGIN
    SELECT json_build_object(
        'strengths', (
            SELECT json_agg(strengths)
            FROM (
                SELECT c.name as chapter_name, s.name as subject_name, (SUM(ql.correct_questions)::decimal / SUM(ql.total_questions)) * 100 as accuracy
                FROM question_logs ql
                JOIN chapters c ON ql.chapter_id = c.id
                JOIN subjects s ON c.subject_id = s.id
                WHERE ql.user_id = p_user_id
                GROUP BY c.id, s.id
                HAVING (SUM(ql.correct_questions)::decimal / SUM(ql.total_questions)) >= 0.8
                ORDER BY accuracy DESC
                LIMIT 3
            ) strengths
        ),
        'weaknesses', (
            SELECT json_agg(weaknesses)
            FROM (
                SELECT c.name as chapter_name, s.name as subject_name, (SUM(ql.correct_questions)::decimal / SUM(ql.total_questions)) * 100 as accuracy
                FROM question_logs ql
                JOIN chapters c ON ql.chapter_id = c.id
                JOIN subjects s ON c.subject_id = s.id
                WHERE ql.user_id = p_user_id
                GROUP BY c.id, s.id
                HAVING (SUM(ql.correct_questions)::decimal / SUM(ql.total_questions)) < 0.6
                ORDER BY accuracy ASC
                LIMIT 3
            ) weaknesses
        )
    ) INTO analysis_data;

    RETURN analysis_data;
END;
$$;


-- Function to get goal analytics
CREATE OR REPLACE FUNCTION get_goal_analytics_data(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN (
        SELECT json_build_object(
            'all_goals', json_agg(g)
        )
        FROM goals g
        WHERE g.user_id = p_user_id
    );
END;
$$;


-- Function for question analytics page
CREATE OR REPLACE FUNCTION get_question_analytics_data(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN (
        SELECT json_build_object(
            'subjects', (SELECT json_agg(s) FROM subjects s WHERE s.user_id = p_user_id),
            'chapters', (SELECT json_agg(c) FROM chapters c WHERE c.user_id = p_user_id),
            'logs', (SELECT json_agg(ql) FROM question_logs ql WHERE ql.user_id = p_user_id),
            'categories', (SELECT json_agg(tc) FROM test_categories tc WHERE tc.user_id = p_user_id),
            'tests', (SELECT json_agg(tr) FROM test_results tr WHERE tr.user_id = p_user_id AND tr.status = 'completed')
        )
    );
END;
$$;

-- Function for test analytics page
CREATE OR REPLACE FUNCTION get_test_analytics_data(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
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
$$;


-- Function to set up a user's exam, subjects, chapters, and modules
CREATE OR REPLACE FUNCTION setup_user_exam(
    p_user_id uuid,
    p_exam_name text,
    p_subjects text[],
    p_modules text[]
)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    subject_name text;
    module_name text;
BEGIN
    -- Insert exam setting
    INSERT INTO exam_settings (id, exam_name) VALUES (p_user_id, p_exam_name);

    -- Insert subjects
    FOREACH subject_name IN ARRAY p_subjects
    LOOP
        INSERT INTO subjects (user_id, name) VALUES (p_user_id, subject_name);
    END LOOP;

    -- Insert modules
    FOREACH module_name IN ARRAY p_modules
    LOOP
        INSERT INTO modules (user_id, name) VALUES (p_user_id, module_name);
    END LOOP;
END;
$$;


CREATE OR REPLACE FUNCTION update_test_result(
    p_test_id integer,
    p_name text,
    p_category_id integer,
    p_test_date timestamp with time zone,
    p_total_marks numeric,
    p_marks_for_correct numeric,
    p_negative_marks numeric,
    p_correct_questions integer,
    p_incorrect_questions integer,
    p_unattempted_questions integer,
    p_status text
)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    calculated_score numeric;
BEGIN
    -- Calculate score only if we are moving to 'completed' status
    IF p_status = 'completed' THEN
        calculated_score := (p_correct_questions * p_marks_for_correct) - (p_incorrect_questions * p_negative_marks);
    ELSE
        -- If just updating details of a scheduled test, we don't calculate score
        SELECT total_marks_obtained INTO calculated_score FROM test_results WHERE id = p_test_id;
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
        total_marks_obtained = calculated_score,
        status = p_status
    WHERE id = p_test_id AND user_id = auth.uid();
END;
$$;


-- Function to create a secret key for a student if it doesn't exist
CREATE OR REPLACE FUNCTION create_student_key_if_not_exists(p_student_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    existing_key text;
    new_key text;
BEGIN
    -- Check if a key already exists
    SELECT secret_key INTO existing_key FROM student_secret_keys WHERE id = p_student_id;
    IF existing_key IS NOT NULL THEN
        RETURN existing_key;
    END IF;

    -- Generate a new key
    new_key := extensions.uuid_generate_v4()::text;

    -- Insert the new key
    INSERT INTO student_secret_keys (id, secret_key)
    VALUES (p_student_id, new_key);

    RETURN new_key;
END;
$$;

-- Function to reset a student's secret key
CREATE OR REPLACE FUNCTION reset_student_key(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_key text;
BEGIN
    IF auth.uid() != p_user_id THEN
        RAISE EXCEPTION 'Unauthorized';
    END IF;
    
    new_key := extensions.uuid_generate_v4()::text;

    -- Delete old key and links
    DELETE FROM parent_student_links WHERE student_id = p_user_id;

    -- Upsert the new key
    INSERT INTO student_secret_keys (id, secret_key)
    VALUES (p_user_id, new_key)
    ON CONFLICT (id) DO UPDATE
    SET secret_key = new_key;
END;
$$;


-- Function for a parent to link a student using a secret key
CREATE OR REPLACE FUNCTION link_student_by_key(p_parent_id uuid, p_secret_key text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    student_profile record;
BEGIN
    -- Find the student by secret key
    SELECT p.id, p.role INTO student_profile
    FROM profiles p
    JOIN student_secret_keys ssk ON p.id = ssk.id
    WHERE ssk.secret_key = p_secret_key;

    -- Check if student exists and has the 'student' role
    IF student_profile IS NULL OR student_profile.role != 'student' THEN
        RAISE EXCEPTION 'Invalid secret key or user is not a student.';
    END IF;

    -- Insert the link
    INSERT INTO parent_student_links (parent_id, student_id)
    VALUES (p_parent_id, student_profile.id)
    ON CONFLICT (parent_id, student_id) DO NOTHING;
END;
$$;


-- Function for a parent to get linked students
CREATE OR REPLACE FUNCTION get_linked_students(p_parent_id uuid)
RETURNS TABLE(id uuid, name text)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT p.id, p.name
    FROM profiles p
    JOIN parent_student_links l ON p.id = l.student_id
    WHERE l.parent_id = p_parent_id;
END;
$$;
