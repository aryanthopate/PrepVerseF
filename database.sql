
-- Function to handle new user signup and create a profile
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, role, email)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'role', new.email);
  return new;
end;
$$;

-- Trigger to call the function when a new user signs up
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Function to create a student key if it doesn't exist
CREATE OR REPLACE FUNCTION create_student_key_if_not_exists(p_student_id UUID)
RETURNS TEXT AS $$
DECLARE
    v_secret_key TEXT;
BEGIN
    -- Check if a key already exists for the student
    SELECT secret_key INTO v_secret_key
    FROM student_keys
    WHERE student_id = p_student_id;

    -- If no key exists, create one
    IF v_secret_key IS NULL THEN
        v_secret_key := extensions.uuid_generate_v4()::text;
        INSERT INTO student_keys (student_id, secret_key)
        VALUES (p_student_id, v_secret_key);
    END IF;

    RETURN v_secret_key;
END;
$$ LANGUAGE plpgsql;

-- Function for a parent to link to a student using a secret key
CREATE OR REPLACE FUNCTION link_student_by_key(p_parent_id UUID, p_secret_key TEXT)
RETURNS VOID AS $$
DECLARE
    v_student_id UUID;
BEGIN
    -- Find the student_id associated with the secret key
    SELECT student_id INTO v_student_id
    FROM student_keys
    WHERE secret_key = p_secret_key;

    -- If a student is found, create the link
    IF v_student_id IS NOT NULL THEN
        INSERT INTO parent_student_link (parent_id, student_id)
        VALUES (p_parent_id, v_student_id)
        ON CONFLICT (parent_id, student_id) DO NOTHING;
    ELSE
        RAISE EXCEPTION 'Invalid secret key';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to get a parent's linked students
CREATE OR REPLACE FUNCTION get_linked_students(p_parent_id UUID)
RETURNS TABLE(id UUID, name TEXT) AS $$
BEGIN
    RETURN QUERY
    SELECT p.id, p.name
    FROM profiles p
    JOIN parent_student_link l ON p.id = l.student_id
    WHERE l.parent_id = p_parent_id;
END;
$$ LANGUAGE plpgsql;

-- Function to reset a student's secret key
CREATE OR REPLACE FUNCTION reset_student_key(p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE student_keys
  SET secret_key = extensions.uuid_generate_v4()::text
  WHERE student_id = p_user_id;
END;
$$;

-- Function to get all user progress data
create or replace function get_user_progress(p_user_id uuid)
returns json as $$
declare
  v_exam_setting record;
  v_subjects json;
  v_chapters json;
  v_modules json;
  v_progress json;
begin
  select to_json(es) into v_exam_setting from exam_settings es where es.user_id = p_user_id limit 1;
  select json_agg(s) into v_subjects from subjects s where s.user_id = p_user_id;
  select json_agg(c) into v_chapters from chapters c where c.user_id = p_user_id;
  select json_agg(m) into v_modules from modules m where m.user_id = p_user_id;
  select json_agg(p) into v_progress from progress p where p.user_id = p_user_id;

  if v_exam_setting is null then
    -- Return null or a default structure if no exam is set up
    select into v_exam_setting null;
  end if;

  select coalesce(v_subjects, '[]'::json) into v_subjects;
  select coalesce(v_chapters, '[]'::json) into v_chapters;
  select coalesce(v_modules, '[]'::json) into v_modules;
  select coalesce(v_progress, '[]'::json) into v_progress;

  return json_build_object(
    'exam_setting', v_exam_setting,
    'subjects', v_subjects,
    'chapters', v_chapters,
    'modules', v_modules,
    'progress', v_progress
  );
end;
$$ language plpgsql;

-- Function to set up a new user's exam
create or replace function setup_user_exam(
    p_user_id uuid,
    p_exam_name text,
    p_subjects text[],
    p_modules text[]
)
returns void as $$
declare
    v_subject_id int;
    v_subject_name text;
    v_module_name text;
begin
    -- 1. Create the exam setting
    insert into exam_settings (user_id, exam_name)
    values (p_user_id, p_exam_name);

    -- 2. Create the subjects
    foreach v_subject_name in array p_subjects
    loop
        insert into subjects (user_id, name)
        values (p_user_id, v_subject_name);
    end loop;
    
    -- 3. Create the modules
    foreach v_module_name in array p_modules
    loop
      insert into modules (user_id, name)
      values (p_user_id, v_module_name);
    end loop;
end;
$$ language plpgsql;


-- Function to get all question analytics data
create or replace function get_question_analytics_data(p_user_id uuid)
returns json as $$
declare
  v_subjects json;
  v_chapters json;
  v_logs json;
  v_categories json;
  v_tests json;
begin
  select json_agg(s) into v_subjects from subjects s where s.user_id = p_user_id;
  select json_agg(c) into v_chapters from chapters c where c.user_id = p_user_id;
  select json_agg(ql) into v_logs from question_logs ql where ql.user_id = p_user_id;
  select json_agg(tc) into v_categories from test_categories tc where tc.user_id = p_user_id;
  select json_agg(tr) into v_tests from test_results tr where tr.user_id = p_user_id;

  select coalesce(v_subjects, '[]'::json) into v_subjects;
  select coalesce(v_chapters, '[]'::json) into v_chapters;
  select coalesce(v_logs, '[]''::json') into v_logs;
  select coalesce(v_categories, '[]'::json) into v_categories;
  select coalesce(v_tests, '[]'::json) into v_tests;

  return json_build_object(
    'subjects', v_subjects,
    'chapters', v_chapters,
    'logs', v_logs,
    'categories', v_categories,
    'tests', v_tests
  );
end;
$$ language plpgsql;

-- Function to get all test analytics data
create or replace function get_test_analytics_data(p_user_id uuid)
returns json as $$
declare
  v_subjects json;
  v_chapters json;
  v_tests json;
  v_categories json;
begin
  select json_agg(s) into v_subjects from subjects s where s.user_id = p_user_id;
  select json_agg(c) into v_chapters from chapters c where c.user_id = p_user_id;
  select json_agg(tr) into v_tests from test_results tr where tr.user_id = p_user_id;
  select json_agg(tc) into v_categories from test_categories tc where tc.user_id = p_user_id;

  select coalesce(v_subjects, '[]'::json) into v_subjects;
  select coalesce(v_chapters, '[]'::json) into v_chapters;
  select coalesce(v_tests, '[]'::json) into v_tests;
  select coalesce(v_categories, '[]'::json) into v_categories;

  return json_build_object(
    'subjects', v_subjects,
    'chapters', v_chapters,
    'tests', v_tests,
    'categories', v_categories
  );
end;
$$ language plpgsql;

-- Function to get student dashboard data
CREATE OR REPLACE FUNCTION get_student_dashboard_overview(p_user_id UUID)
RETURNS json AS $$
DECLARE
    v_progress_percent NUMERIC;
    v_subject_progress JSON;
    v_today_goals JSON;
    v_total_questions_logged INT;
    v_total_correct_questions INT;
    v_total_incorrect_questions INT;
    v_questions_last_7_days JSON;
    v_total_tests_completed INT;
    v_avg_test_score NUMERIC;
    v_highest_test_score NUMERIC;
    v_upcoming_tests JSON;
    v_progress_over_time JSON;
    v_progress_analysis JSON;
BEGIN
    -- 1. Overall Progress
    SELECT COALESCE(
        (COUNT(CASE WHEN pr.completed THEN 1 END) * 100.0) / NULLIF(COUNT(*), 0),
        0
    )
    INTO v_progress_percent
    FROM progress pr
    WHERE pr.user_id = p_user_id;

    -- 2. Subject-wise Progress
    WITH subject_module_counts AS (
        SELECT
            s.id AS subject_id,
            s.name AS subject_name,
            (SELECT COUNT(*) FROM chapters c WHERE c.subject_id = s.id) * 
            (SELECT COUNT(*) FROM modules m WHERE m.user_id = p_user_id) AS total_modules
        FROM subjects s
        WHERE s.user_id = p_user_id
    ),
    subject_completed_counts AS (
        SELECT
            c.subject_id,
            COUNT(p.id) AS completed_modules
        FROM progress p
        JOIN chapters c ON p.chapter_id = c.id
        WHERE p.user_id = p_user_id AND p.completed = TRUE
        GROUP BY c.subject_id
    )
    SELECT json_agg(json_build_object(
        'subject_id', smc.subject_id,
        'subject_name', smc.subject_name,
        'progress_percent', COALESCE((scc.completed_modules * 100.0) / NULLIF(smc.total_modules, 0), 0)
    ))
    INTO v_subject_progress
    FROM subject_module_counts smc
    LEFT JOIN subject_completed_counts scc ON smc.subject_id = scc.subject_id;

    -- 3. Today's Goals
    SELECT json_agg(g)
    INTO v_today_goals
    FROM goals g
    WHERE g.user_id = p_user_id AND g.created_at >= date_trunc('day', timezone('utc', now())) AND g.created_at < date_trunc('day', timezone('utc', now())) + interval '1 day';

    -- 4. Question Log Stats
    SELECT
        COALESCE(SUM(total_questions), 0),
        COALESCE(SUM(correct_questions), 0),
        COALESCE(SUM(incorrect_questions), 0)
    INTO
        v_total_questions_logged,
        v_total_correct_questions,
        v_total_incorrect_questions
    FROM question_logs
    WHERE user_id = p_user_id;

    -- 5. Questions in Last 7 Days
    WITH dates AS (
        SELECT generate_series(
            (NOW() - interval '6 days')::date,
            NOW()::date,
            '1 day'
        )::date AS date
    )
    SELECT json_agg(json_build_object('date', d.date, 'count', COALESCE(q.count, 0)))
    INTO v_questions_last_7_days
    FROM dates d
    LEFT JOIN (
        SELECT created_at::date AS date, SUM(total_questions) AS count
        FROM question_logs
        WHERE user_id = p_user_id AND created_at >= (NOW() - interval '6 days')
        GROUP BY created_at::date
    ) q ON d.date = q.date;

    -- 6. Test Performance Stats
    SELECT
        COALESCE(COUNT(id), 0),
        COALESCE(AVG((total_marks_obtained / total_marks) * 100), 0),
        COALESCE(MAX((total_marks_obtained / total_marks) * 100), 0)
    INTO
        v_total_tests_completed,
        v_avg_test_score,
        v_highest_test_score
    FROM test_results
    WHERE user_id = p_user_id AND status = 'completed';

    -- 7. Upcoming Tests
    SELECT json_agg(t)
    INTO v_upcoming_tests
    FROM (
        SELECT id, name, test_date
        FROM test_results
        WHERE user_id = p_user_id AND status = 'scheduled' AND test_date >= NOW()
        ORDER BY test_date ASC
        LIMIT 5
    ) t;
    
    -- 8. Progress over time
    WITH subject_names AS (
        SELECT id, name FROM subjects WHERE user_id = p_user_id
    ),
    daily_progress AS (
      SELECT
        p.created_at::date AS date,
        c.subject_id,
        COUNT(*) AS completed_count
      FROM progress p
      JOIN chapters c ON p.chapter_id = c.id
      WHERE p.user_id = p_user_id AND p.completed = TRUE
      GROUP BY p.created_at::date, c.subject_id
    ),
    cumulative_progress AS (
      SELECT
        date,
        subject_id,
        SUM(completed_count) OVER (PARTITION BY subject_id ORDER BY date) AS cumulative_completed
      FROM daily_progress
    ),
    subject_total_modules AS (
        SELECT
            s.id as subject_id,
            (SELECT COUNT(*) FROM chapters c WHERE c.subject_id = s.id) * 
            (SELECT COUNT(*) FROM modules m WHERE m.user_id = p_user_id) AS total_modules
        FROM subjects s WHERE s.user_id = p_user_id
    )
    SELECT json_build_object(
        'subjectNames', (SELECT json_agg(name) FROM subject_names),
        'chartData', (
            SELECT json_agg(
                json_build_object(
                    'date', cp.date,
                    'subjects', (
                        SELECT json_object_agg(sn.name, (cp.cumulative_completed * 100.0) / NULLIF(stm.total_modules, 0))
                        FROM subject_names sn
                        JOIN subject_total_modules stm ON stm.subject_id = sn.id
                        WHERE sn.id = cp.subject_id
                    )
                )
            )
            FROM cumulative_progress cp
        )
    )
    INTO v_progress_over_time;

    -- 9. Progress Analysis
    WITH chapter_module_counts AS (
      SELECT
        c.id AS chapter_id,
        c.name AS chapter_name,
        c.subject_id,
        (SELECT COUNT(*) FROM modules m WHERE m.user_id = p_user_id) AS total_modules
      FROM chapters c
      WHERE c.user_id = p_user_id
    ),
    chapter_completed_counts AS (
      SELECT
        p.chapter_id,
        COUNT(p.id) as completed_modules,
        json_agg(m.name) as completed_module_names
      FROM progress p
      JOIN modules m ON p.module_id = m.id
      WHERE p.user_id = p_user_id AND p.completed = TRUE
      GROUP BY p.chapter_id
    )
    SELECT json_build_object(
      'subjects', (
        SELECT json_agg(
          json_build_object(
            'id', s.id,
            'name', s.name,
            'total_modules', (SELECT SUM(cmc.total_modules) FROM chapter_module_counts cmc WHERE cmc.subject_id = s.id),
            'completed_modules', (
                SELECT COALESCE(SUM(ccc.completed_modules), 0)
                FROM chapter_completed_counts ccc
                JOIN chapter_module_counts cmc ON ccc.chapter_id = cmc.id
                WHERE cmc.subject_id = s.id
            ),
            'chapters', (
              SELECT json_agg(
                json_build_object(
                  'id', cmc.id,
                  'name', cmc.name,
                  'completed_modules', ccc.completed_module_names
                )
              )
              FROM chapter_module_counts cmc
              LEFT JOIN chapter_completed_counts ccc ON cmc.id = ccc.chapter_id
              WHERE cmc.subject_id = s.id
            )
          )
        )
        FROM subjects s WHERE s.user_id = p_user_id
      )
    )
    INTO v_progress_analysis;


    RETURN json_build_object(
        'progress_percent', v_progress_percent,
        'subject_progress', COALESCE(v_subject_progress, '[]'::json),
        'today_goals', COALESCE(v_today_goals, '[]'::json),
        'total_questions_logged', v_total_questions_logged,
        'total_correct_questions', v_total_correct_questions,
        'total_incorrect_questions', v_total_incorrect_questions,
        'questions_last_7_days', COALESCE(v_questions_last_7_days, '[]'::json),
        'total_tests_completed', v_total_tests_completed,
        'avg_test_score', v_avg_test_score,
        'highest_test_score', v_highest_test_score,
        'upcoming_tests', COALESCE(v_upcoming_tests, '[]'::json),
        'progress_over_time', v_progress_over_time,
        'progress_analysis', v_progress_analysis
    );
END;
$$ LANGUAGE plpgsql;

-- Function to get student analysis data (strengths/weaknesses)
CREATE OR REPLACE FUNCTION get_student_analysis_data(p_user_id UUID)
RETURNS json AS $$
DECLARE
    v_strengths JSON;
    v_weaknesses JSON;
BEGIN
    WITH chapter_accuracy AS (
        SELECT
            c.id AS chapter_id,
            c.name AS chapter_name,
            s.name AS subject_name,
            SUM(ql.correct_questions) as total_correct,
            SUM(ql.total_questions) as total_attempted
        FROM question_logs ql
        JOIN chapters c ON ql.chapter_id = c.id
        JOIN subjects s ON c.subject_id = s.id
        WHERE ql.user_id = p_user_id
        GROUP BY c.id, s.name
        HAVING SUM(ql.total_questions) > 10 -- Only consider chapters with more than 10 questions
    ),
    accuracy_percent AS (
        SELECT
            chapter_id,
            chapter_name,
            subject_name,
            (total_correct * 100.0 / total_attempted) AS accuracy
        FROM chapter_accuracy
    )
    SELECT
        (SELECT json_agg(s) FROM (SELECT chapter_name, subject_name, accuracy FROM accuracy_percent WHERE accuracy >= 80 ORDER BY accuracy DESC LIMIT 5) s) INTO v_strengths,
        (SELECT json_agg(w) FROM (SELECT chapter_name, subject_name, accuracy FROM accuracy_percent WHERE accuracy < 60 ORDER BY accuracy ASC LIMIT 5) w) INTO v_weaknesses;
        
    RETURN json_build_object(
        'strengths', COALESCE(v_strengths, '[]'::json),
        'weaknesses', COALESCE(v_weaknesses, '[]'::json)
    );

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

CREATE OR REPLACE FUNCTION public.update_test_result(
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
    v_total_obtained numeric;
BEGIN
    -- Calculate total marks obtained if status is changing to 'completed'
    IF p_status = 'completed' THEN
        v_total_obtained := (p_correct_questions * p_marks_for_correct) - (p_incorrect_questions * p_negative_marks);
    ELSE
        -- If not completed, we might want to keep the old value or set to 0
        SELECT total_marks_obtained INTO v_total_obtained FROM test_results WHERE id = p_test_id;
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
        total_marks_obtained = v_total_obtained,
        status = p_status::test_status_enum
    WHERE id = p_test_id;
END;
$$;
