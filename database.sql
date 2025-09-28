
-- Create a table for public profiles
create table profiles (
  id uuid references auth.users not null primary key,
  updated_at timestamp with time zone,
  name text,
  email text,
  avatar_url text,
  role text
);

-- Set up Row Level Security (RLS)
-- See https://supabase.com/docs/guides/auth/row-level-security
alter table profiles
  enable row level security;

create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);

create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile." on profiles
  for update using (auth.uid() = id);

-- This trigger automatically creates a profile for new users.
-- See https://supabase.com/docs/guides/auth/managing-user-data#creating-a-profile-for-new-users
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, role, email, avatar_url)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'role',
    new.email,
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;


create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Create a table for student secret keys
CREATE TABLE student_keys (
    id SERIAL PRIMARY KEY,
    student_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    secret_key UUID NOT NULL DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create a table to link parents and students
CREATE TABLE parent_student_links (
    parent_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (parent_id, student_id)
);

-- RLS for student_keys
ALTER TABLE student_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students can view their own secret key"
    ON student_keys FOR SELECT
    USING (auth.uid() = student_id);

-- RLS for parent_student_links
ALTER TABLE parent_student_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parents can view their own links"
    ON parent_student_links FOR SELECT
    USING (auth.uid() = parent_id);
CREATE POLICY "Parents can insert links"
    ON parent_student_links FOR INSERT
    WITH CHECK (auth.uid() = parent_id);


-- Function to get or create a secret key for a student
CREATE OR REPLACE FUNCTION create_student_key_if_not_exists(p_student_id UUID)
RETURNS UUID AS $$
DECLARE
    v_secret_key UUID;
BEGIN
    -- Check if a key already exists for the student
    SELECT secret_key INTO v_secret_key
    FROM student_keys
    WHERE student_id = p_student_id;

    -- If no key exists, create one
    IF v_secret_key IS NULL THEN
        INSERT INTO student_keys (student_id)
        VALUES (p_student_id)
        RETURNING secret_key INTO v_secret_key;
    END IF;

    RETURN v_secret_key;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Function for a parent to link a student using a secret key
CREATE OR REPLACE FUNCTION link_student_by_key(p_parent_id UUID, p_secret_key UUID)
RETURNS VOID AS $$
DECLARE
    v_student_id UUID;
BEGIN
    -- Find the student ID associated with the secret key
    SELECT student_id INTO v_student_id
    FROM student_keys
    WHERE secret_key = p_secret_key;

    -- If a student is found, create the link
    IF v_student_id IS NOT NULL THEN
        INSERT INTO parent_student_links (parent_id, student_id)
        VALUES (p_parent_id, v_student_id)
        ON CONFLICT (parent_id, student_id) DO NOTHING;
    ELSE
        -- Optionally, raise an exception if the key is invalid
        RAISE EXCEPTION 'Invalid secret key';
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Function to reset a student's secret key
CREATE OR REPLACE FUNCTION reset_student_key(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
    -- Check if the user is a student
    IF (SELECT role FROM profiles WHERE id = p_user_id) != 'student' THEN
        RAISE EXCEPTION 'User is not a student.';
    END IF;

    -- Update the secret key for the student
    UPDATE student_keys
    SET secret_key = gen_random_uuid()
    WHERE student_id = p_user_id;

    -- If no key existed, create one
    IF NOT FOUND THEN
        INSERT INTO student_keys (student_id) VALUES (p_user_id);
    END IF;
END;
$$ LANGUAGE plpgsql;


-- Function for a parent to get their linked students
CREATE OR REPLACE FUNCTION get_linked_students(p_parent_id UUID)
RETURNS TABLE (id UUID, name TEXT) AS $$
BEGIN
    RETURN QUERY
    SELECT p.id, p.name
    FROM profiles p
    JOIN parent_student_links l ON p.id = l.student_id
    WHERE l.parent_id = p_parent_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Set up storage for user avatars
insert into storage.buckets (id, name, public)
  values ('avatars', 'avatars', true);

create policy "Avatar images are publicly accessible." on storage.objects
  for select using (bucket_id = 'avatars');

create policy "Anyone can upload an avatar." on storage.objects
  for insert with check (bucket_id = 'avatars');
  
create policy "Users can update their own avatar"
  on storage.objects for update
  using ( auth.uid() = owner )
  with check ( bucket_id = 'avatars' );

create policy "Users can delete their own avatar"
  on storage.objects for delete
  using ( auth.uid() = owner );

-- Table for exam setting per user
CREATE TABLE exam_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    exam_name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table for subjects
CREATE TABLE subjects (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, name)
);

-- Table for chapters
CREATE TABLE chapters (
    id SERIAL PRIMARY KEY,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, subject_id, name)
);

-- Table for modules to track
CREATE TABLE modules (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, name)
);

-- Table to store user progress
CREATE TABLE progress (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    chapter_id INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    module_id INTEGER NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
    completed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, chapter_id, module_id)
);


-- Enable RLS
ALTER TABLE exam_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE progress ENABLE ROW LEVEL SECURITY;

-- Policies for exam_settings
CREATE POLICY "Users can manage their own exam setting" ON exam_settings
    FOR ALL USING (auth.uid() = user_id);

-- Policies for subjects
CREATE POLICY "Users can manage their own subjects" ON subjects
    FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Linked parents can view subjects" ON subjects
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM parent_student_links
            WHERE parent_student_links.student_id = subjects.user_id
            AND parent_student_links.parent_id = auth.uid()
        )
    );

-- Policies for chapters
CREATE POLICY "Users can manage their own chapters" ON chapters
    FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Linked parents can view chapters" ON chapters
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM parent_student_links
            WHERE parent_student_links.student_id = chapters.user_id
            AND parent_student_links.parent_id = auth.uid()
        )
    );

-- Policies for modules
CREATE POLICY "Users can manage their own modules" ON modules
    FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Linked parents can view modules" ON modules
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM parent_student_links
            WHERE parent_student_links.student_id = modules.user_id
            AND parent_student_links.parent_id = auth.uid()
        )
    );

-- Policies for progress
CREATE POLICY "Users can manage their own progress" ON progress
    FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Linked parents can view progress" ON progress
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM parent_student_links
            WHERE parent_student_links.student_id = progress.user_id
            AND parent_student_links.parent_id = auth.uid()
        )
    );


-- Function to set up a user's exam, subjects, and default modules
CREATE OR REPLACE FUNCTION setup_user_exam(
    p_user_id UUID,
    p_exam_name TEXT,
    p_subjects TEXT[],
    p_modules TEXT[]
)
RETURNS VOID AS $$
DECLARE
    subject_name TEXT;
    module_name TEXT;
BEGIN
    -- Insert exam setting
    INSERT INTO exam_settings (user_id, exam_name)
    VALUES (p_user_id, p_exam_name);

    -- Insert subjects
    FOREACH subject_name IN ARRAY p_subjects
    LOOP
        INSERT INTO subjects (user_id, name)
        VALUES (p_user_id, subject_name);
    END LOOP;

    -- Insert default modules
    FOREACH module_name IN ARRAY p_modules
    LOOP
        INSERT INTO modules (user_id, name)
        VALUES (p_user_id, module_name);
    END LOOP;
END;
$$ LANGUAGE plpgsql;


-- Function to get all progress data for a user
CREATE OR REPLACE FUNCTION get_user_progress(p_user_id UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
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

CREATE TABLE question_logs (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    chapter_id INTEGER NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    total_questions INTEGER NOT NULL,
    correct_questions INTEGER NOT NULL,
    incorrect_questions INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE question_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own question logs" ON question_logs
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Linked parents can view question logs" ON question_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM parent_student_links
            WHERE parent_student_links.student_id = question_logs.user_id
            AND parent_student_links.parent_id = auth.uid()
        )
    );

CREATE TABLE goals (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    goal_text TEXT NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own goals" ON goals FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Linked parents can view goals" ON goals FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM parent_student_links
        WHERE parent_student_links.student_id = goals.user_id
        AND parent_student_links.parent_id = auth.uid()
    )
);

-- test result tables
CREATE TABLE test_categories (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, name)
);

CREATE TABLE test_results (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category_id INTEGER REFERENCES test_categories(id) ON DELETE SET NULL,
    test_date DATE NOT NULL,
    test_type TEXT NOT NULL, -- 'full_syllabus', 'partial_syllabus', 'subject_wise', 'chapter_wise'
    subjects INTEGER[], -- Array of subject IDs
    chapters INTEGER[], -- Array of chapter IDs
    total_marks NUMERIC NOT NULL,
    marks_for_correct NUMERIC NOT NULL,
    negative_marks NUMERIC NOT NULL,
    
    -- Performance metrics can be nullable if it's a scheduled test
    correct_questions INTEGER,
    incorrect_questions INTEGER,
    unattempted_questions INTEGER,
    total_marks_obtained NUMERIC,
    
    status TEXT NOT NULL DEFAULT 'completed', -- 'completed', 'scheduled'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE test_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE test_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own test categories" ON test_categories
    FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their own test results" ON test_results
    FOR ALL USING (auth.uid() = user_id);

-- Policies for parent access
CREATE POLICY "Linked parents can view test categories" ON test_categories
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM parent_student_links l
            WHERE l.student_id = test_categories.user_id AND l.parent_id = auth.uid()
        )
    );
CREATE POLICY "Linked parents can view test results" ON test_results
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM parent_student_links l
            WHERE l.student_id = test_results.user_id AND l.parent_id = auth.uid()
        )
    );


-- RPC function to get all data needed for the Question Analytics page
CREATE OR REPLACE FUNCTION get_question_analytics_data(p_user_id UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'subjects', (SELECT COALESCE(json_agg(s), '[]') FROM subjects s WHERE s.user_id = p_user_id),
        'chapters', (SELECT COALESCE(json_agg(c), '[]') FROM chapters c WHERE c.user_id = p_user_id),
        'logs', (SELECT COALESCE(json_agg(ql), '[]') FROM question_logs ql WHERE ql.user_id = p_user_id),
        'categories', (SELECT COALESCE(json_agg(tc), '[]') FROM test_categories tc WHERE tc.user_id = p_user_id),
        'tests', (SELECT COALESCE(json_agg(tr), '[]') FROM test_results tr WHERE tr.user_id = p_user_id)
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;


-- RPC function to get all data needed for the Goal page
CREATE OR REPLACE FUNCTION get_goal_analytics_data(p_user_id UUID)
RETURNS JSON AS $$
BEGIN
    RETURN (
        SELECT json_build_object(
            'all_goals', (SELECT COALESCE(json_agg(g), '[]') FROM goals g WHERE g.user_id = p_user_id)
        )
    );
END;
$$ LANGUAGE plpgsql;

-- RPC function to get all data for Test Analytics page
CREATE OR REPLACE FUNCTION get_test_analytics_data(p_user_id UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'subjects', (SELECT COALESCE(json_agg(s), '[]') FROM subjects s WHERE s.user_id = p_user_id),
        'chapters', (SELECT COALESCE(json_agg(c), '[]') FROM chapters c WHERE c.user_id = p_user_id),
        'tests', (SELECT COALESCE(json_agg(tr), '[]') FROM test_results tr WHERE tr.user_id = p_user_id),
        'categories', (SELECT COALESCE(json_agg(tc), '[]') FROM test_categories tc WHERE tc.user_id = p_user_id)
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;


-- RPC function to update a test result
CREATE OR REPLACE FUNCTION update_test_result(
    p_test_id INTEGER,
    p_name TEXT,
    p_category_id INTEGER,
    p_test_date DATE,
    p_total_marks NUMERIC,
    p_marks_for_correct NUMERIC,
    p_negative_marks NUMERIC,
    p_correct_questions INTEGER,
    p_incorrect_questions INTEGER,
    p_unattempted_questions INTEGER,
    p_status TEXT
)
RETURNS VOID AS $$
DECLARE
    v_total_marks_obtained NUMERIC;
BEGIN
    -- Calculate total marks obtained if status is 'completed'
    IF p_status = 'completed' THEN
        v_total_marks_obtained := (p_correct_questions * p_marks_for_correct) - (p_incorrect_questions * p_negative_marks);
    ELSE
        v_total_marks_obtained := NULL;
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
        status = p_status
    WHERE id = p_test_id AND user_id = auth.uid();
END;
$$ LANGUAGE plpgsql;


-- RPC function to get dashboard overview data
CREATE OR REPLACE FUNCTION get_student_dashboard_overview(p_user_id UUID)
RETURNS json AS $$
DECLARE
    total_modules_count INTEGER;
    completed_modules_count INTEGER;
    v_progress_percent NUMERIC;
    v_subject_progress JSON;
    v_today_goals_set INTEGER;
    v_today_goals_completed INTEGER;
    v_today_goals JSON;
    v_total_questions_logged INTEGER;
    v_total_correct_questions INTEGER;
    v_total_incorrect_questions INTEGER;
    v_questions_last_7_days JSON;
    v_total_tests_completed INTEGER;
    v_avg_test_score NUMERIC;
    v_highest_test_score NUMERIC;
    v_upcoming_tests JSON;
    v_progress_over_time JSON;
    v_progress_analysis JSON;
BEGIN
    -- Calculate overall progress percentage
    SELECT count(*) INTO total_modules_count
    FROM chapters c, modules m
    WHERE c.user_id = p_user_id AND m.user_id = p_user_id;

    SELECT count(*) INTO completed_modules_count
    FROM progress p
    WHERE p.user_id = p_user_id AND p.completed = true;

    IF total_modules_count > 0 THEN
        v_progress_percent := (completed_modules_count::NUMERIC / total_modules_count::NUMERIC) * 100;
    ELSE
        v_progress_percent := 0;
    END IF;

    -- Calculate subject-wise progress
    SELECT COALESCE(json_agg(sp), '[]') INTO v_subject_progress
    FROM (
        SELECT
            s.id as subject_id,
            s.name as subject_name,
            (COUNT(p.id) FILTER (WHERE p.completed = true) * 100.0 / NULLIF(COUNT(DISTINCT c.id, m.id), 0)) as progress_percent
        FROM subjects s
        LEFT JOIN chapters c ON c.subject_id = s.id AND c.user_id = p_user_id
        CROSS JOIN modules m
        LEFT JOIN progress p ON p.chapter_id = c.id AND p.module_id = m.id AND p.user_id = p_user_id
        WHERE s.user_id = p_user_id AND m.user_id = p_user_id
        GROUP BY s.id, s.name
    ) sp;

    -- Today's goals
    SELECT
        COUNT(*),
        COUNT(*) FILTER (WHERE is_completed = true)
    INTO v_today_goals_set, v_today_goals_completed
    FROM goals
    WHERE user_id = p_user_id AND created_at >= date_trunc('day', NOW());

    -- Fetch today's goals
    SELECT COALESCE(json_agg(g), '[]') INTO v_today_goals
    FROM goals g
    WHERE user_id = p_user_id AND created_at >= date_trunc('day', NOW());

    -- Question log stats
    SELECT
        COALESCE(SUM(total_questions), 0),
        COALESCE(SUM(correct_questions), 0),
        COALESCE(SUM(incorrect_questions), 0)
    INTO v_total_questions_logged, v_total_correct_questions, v_total_incorrect_questions
    FROM question_logs
    WHERE user_id = p_user_id;
    
    -- Recent activity
    SELECT COALESCE(json_agg(act), '[]') INTO v_questions_last_7_days
    FROM (
        SELECT
            date_trunc('day', d)::date as date,
            COALESCE(SUM(ql.total_questions), 0) as count
        FROM generate_series(
            NOW() - interval '6 days',
            NOW(),
            '1 day'
        ) d
        LEFT JOIN question_logs ql ON date_trunc('day', ql.created_at) = date_trunc('day', d) AND ql.user_id = p_user_id
        GROUP BY 1
        ORDER BY 1
    ) act;


    -- Test stats
    SELECT
        COUNT(*),
        COALESCE(AVG((total_marks_obtained / total_marks) * 100), 0),
        COALESCE(MAX((total_marks_obtained / total_marks) * 100), 0)
    INTO v_total_tests_completed, v_avg_test_score, v_highest_test_score
    FROM test_results
    WHERE user_id = p_user_id AND status = 'completed';

    -- Upcoming tests
    SELECT COALESCE(json_agg(ut), '[]') INTO v_upcoming_tests
    FROM (
        SELECT id, name, test_date
        FROM test_results
        WHERE user_id = p_user_id AND status = 'scheduled' AND test_date >= CURRENT_DATE
        ORDER BY test_date
        LIMIT 5
    ) ut;

    -- Progress over time data
    WITH daily_progress AS (
        SELECT
            DATE(p.created_at) as date,
            c.subject_id,
            COUNT(p.id) as completed_count
        FROM progress p
        JOIN chapters c ON p.chapter_id = c.id
        WHERE p.user_id = p_user_id AND p.completed = TRUE
        GROUP BY DATE(p.created_at), c.subject_id
    ),
    cumulative_progress AS (
        SELECT
            d.date,
            s.id AS subject_id,
            s.name AS subject_name,
            SUM(COALESCE(dp.completed_count, 0)) OVER (PARTITION BY s.id ORDER BY d.date) as cumulative_completed
        FROM (SELECT DISTINCT date FROM daily_progress) d
        CROSS JOIN subjects s
        LEFT JOIN daily_progress dp ON dp.date = d.date AND dp.subject_id = s.id
        WHERE s.user_id = p_user_id
    ),
    subject_module_counts AS (
        SELECT
            s.id AS subject_id,
            COUNT(DISTINCT c.id, m.id) as total_subject_modules
        FROM subjects s
        JOIN chapters c ON s.id = c.subject_id
        CROSS JOIN modules m
        WHERE s.user_id = p_user_id AND m.user_id = p_user_id
        GROUP BY s.id
    )
    SELECT
        json_build_object(
            'subjectNames', (SELECT json_agg(DISTINCT s.name) FROM subjects s WHERE s.user_id = p_user_id),
            'chartData', COALESCE(json_agg(
                json_build_object(
                    'date', cp.date,
                    'subjects', json_object_agg(cp.subject_name, (cp.cumulative_completed * 100.0 / smc.total_subject_modules))
                )
            ), '[]')
        )
    INTO v_progress_over_time
    FROM cumulative_progress cp
    JOIN subject_module_counts smc ON cp.subject_id = smc.subject_id
    GROUP BY cp.date
    ORDER BY cp.date;

    -- Detailed progress analysis for component
    SELECT 
        json_build_object(
            'subjects', COALESCE(json_agg(s_data), '[]')
        )
    INTO v_progress_analysis
    FROM (
        SELECT
            s.id,
            s.name,
            (SELECT COUNT(*) FROM chapters c, modules m WHERE c.subject_id = s.id AND m.user_id = p_user_id) AS total_modules,
            (SELECT COUNT(*) FROM progress p JOIN chapters c ON p.chapter_id = c.id WHERE p.user_id = p_user_id AND c.subject_id = s.id AND p.completed = TRUE) AS completed_modules,
            (
                SELECT COALESCE(json_agg(c_data), '[]')
                FROM (
                    SELECT
                        c.id,
                        c.name,
                        (SELECT json_agg(m.name) FROM modules m JOIN progress p ON p.module_id = m.id WHERE p.user_id = p_user_id AND p.chapter_id = c.id AND p.completed = TRUE) AS completed_modules
                    FROM chapters c
                    WHERE c.subject_id = s.id
                    ORDER BY c.name
                ) c_data
            ) AS chapters
        FROM subjects s
        WHERE s.user_id = p_user_id
        ORDER BY s.name
    ) s_data;


    -- Final JSON object
    RETURN json_build_object(
        'progress_percent', v_progress_percent,
        'subject_progress', v_subject_progress,
        'today_goals_set', v_today_goals_set,
        'today_goals_completed', v_today_goals_completed,
        'today_goals', v_today_goals,
        'total_questions_logged', v_total_questions_logged,
        'total_correct_questions', v_total_correct_questions,
        'total_incorrect_questions', v_total_incorrect_questions,
        'questions_last_7_days', v_questions_last_7_days,
        'total_tests_completed', v_total_tests_completed,
        'avg_test_score', v_avg_test_score,
        'highest_test_score', v_highest_test_score,
        'upcoming_tests', v_upcoming_tests,
        'progress_over_time', v_progress_over_time,
        'progress_analysis', v_progress_analysis
    );
END;
$$ LANGUAGE plpgsql;

-- Get student analysis data for strengths/weaknesses
CREATE OR REPLACE FUNCTION get_student_analysis_data(p_user_id UUID)
RETURNS json AS $$
DECLARE
    v_strengths JSON;
    v_weaknesses JSON;
BEGIN
    WITH ChapterAccuracy AS (
        SELECT
            c.name as chapter_name,
            s.name as subject_name,
            (SUM(ql.correct_questions)::NUMERIC / NULLIF(SUM(ql.total_questions), 0)) * 100 as accuracy
        FROM question_logs ql
        JOIN chapters c ON ql.chapter_id = c.id
        JOIN subjects s ON c.subject_id = s.id
        WHERE ql.user_id = p_user_id
        GROUP BY c.name, s.name
        HAVING SUM(ql.total_questions) >= 10 -- Minimum 10 questions to be considered
    )
    SELECT COALESCE(json_agg(s_data), '[]') INTO v_strengths
    FROM (
        SELECT chapter_name, subject_name, accuracy
        FROM ChapterAccuracy
        WHERE accuracy >= 80
        ORDER BY accuracy DESC, chapter_name
        LIMIT 5
    ) s_data;

    SELECT COALESCE(json_agg(w_data), '[]') INTO v_weaknesses
    FROM (
        SELECT chapter_name, subject_name, accuracy
        FROM ChapterAccuracy
        WHERE accuracy < 60
        ORDER BY accuracy ASC, chapter_name
        LIMIT 5
    ) w_data;
    
    RETURN json_build_object(
        'strengths', v_strengths,
        'weaknesses', v_weaknesses
    );
END;
$$ LANGUAGE plpgsql;
