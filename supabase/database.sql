
-- This file contains the SQL functions required for the PrepVerse application to run correctly.
-- You can run these commands in your Supabase SQL Editor to set up the database functions.

-- =================================================================
-- Function: create_student_key_if_not_exists
-- Description: Creates a unique secret key for a student for parent linking.
-- Used in: src/app/student/profile/page.tsx
-- =================================================================
CREATE OR REPLACE FUNCTION create_student_key_if_not_exists(p_student_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    existing_key TEXT;
    new_key TEXT;
BEGIN
    -- Check if a key already exists for the student
    SELECT secret_key INTO existing_key FROM student_keys WHERE student_id = p_student_id;

    -- If a key exists, return it
    IF existing_key IS NOT NULL THEN
        RETURN existing_key;
    END IF;

    -- If no key exists, generate a new one and insert it
    new_key := 'sk_' || substr(md5(random()::text || clock_timestamp()::text), 1, 24);
    INSERT INTO student_keys (student_id, secret_key)
    VALUES (p_student_id, new_key);

    RETURN new_key;
END;
$$;


-- =================================================================
-- Function: link_student_by_key
-- Description: Allows a parent to link to a student account using a secret key.
-- Used in: src/context/auth-context.tsx
-- =================================================================
CREATE OR REPLACE FUNCTION link_student_by_key(p_parent_id UUID, p_secret_key TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    l_student_id UUID;
BEGIN
    -- Find the student_id associated with the secret key
    SELECT student_id INTO l_student_id FROM student_keys WHERE secret_key = p_secret_key;

    -- If no student is found for the key, raise an error
    IF l_student_id IS NULL THEN
        RAISE EXCEPTION 'Invalid secret key';
    END IF;
    
    -- Check if the link already exists
    IF EXISTS (SELECT 1 FROM parent_student_links WHERE parent_id = p_parent_id AND student_id = l_student_id) THEN
        RAISE EXCEPTION 'Student is already linked';
    END IF;

    -- Insert the link
    INSERT INTO parent_student_links (parent_id, student_id)
    VALUES (p_parent_id, l_student_id);
END;
$$;


-- =================================================================
-- Function: get_linked_students
-- Description: Retrieves a list of students linked to a parent's account.
-- Used in: src/app/parent/dashboard/page.tsx
-- =================================================================
CREATE OR REPLACE FUNCTION get_linked_students(p_parent_id UUID)
RETURNS TABLE(id UUID, name TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT p.id, p.name
    FROM profiles p
    JOIN parent_student_links l ON p.id = l.student_id
    WHERE l.parent_id = p_parent_id;
END;
$$;


-- =================================================================
-- Function: get_user_progress
-- Description: Gathers all data for the progress grid (subjects, chapters, etc.).
-- Used in: src/hooks/use-progress-data.ts
-- =================================================================
CREATE OR REPLACE FUNCTION get_user_progress(p_user_id UUID)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
    result json;
BEGIN
    SELECT json_build_object(
        'exam_setting', (SELECT row_to_json(es) FROM exam_settings es WHERE es.user_id = p_user_id),
        'subjects', (SELECT json_agg(s) FROM subjects s WHERE s.user_id = p_user_id),
        'chapters', (SELECT json_agg(c) FROM chapters c WHERE c.user_id = p_user_id),
        'modules', (SELECT json_agg(m) FROM modules m WHERE m.user_id = p_user_id),
        'progress', (SELECT json_agg(p) FROM progress p WHERE p.user_id = p_user_id)
    )
    INTO result;

    RETURN result;
END;
$$;


-- =================================================================
-- Function: get_student_dashboard_overview
-- Description: Aggregates all data needed for the main student dashboard.
-- Used in: src/app/student/dashboard/page.tsx
-- =================================================================
CREATE OR REPLACE FUNCTION get_student_dashboard_overview(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
  v_total_modules integer;
  v_completed_modules integer;
  v_progress_percent float;
  v_subject_progress json;
  v_today_goals_set integer;
  v_today_goals_completed integer;
  v_today_goals json;
  v_total_questions_logged integer;
  v_total_correct_questions integer;
  v_total_incorrect_questions integer;
  v_questions_last_7_days json;
  v_total_tests_completed integer;
  v_avg_test_score float;
  v_highest_test_score float;
  v_upcoming_tests json;
  v_progress_over_time json;
  v_progress_analysis json;
BEGIN
  -- Overall Progress
  SELECT COUNT(*), COUNT(CASE WHEN p.completed THEN 1 END)
  INTO v_total_modules, v_completed_modules
  FROM chapters c
  JOIN modules m ON c.user_id = m.user_id
  LEFT JOIN progress p ON p.chapter_id = c.id AND p.module_id = m.id AND p.user_id = p_user_id
  WHERE c.user_id = p_user_id;

  IF v_total_modules > 0 THEN
    v_progress_percent := (v_completed_modules::float / v_total_modules::float) * 100;
  ELSE
    v_progress_percent := 0;
  END IF;

  -- Subject-wise Progress
  SELECT json_agg(json_build_object(
      'subject_id', s.id,
      'subject_name', s.name,
      'progress_percent', (
          CASE
              WHEN (SELECT COUNT(*) FROM chapters c_inner JOIN modules m_inner ON c_inner.user_id = m_inner.user_id WHERE c_inner.subject_id = s.id) > 0
              THEN (
                  (SELECT COUNT(p.*)
                   FROM progress p
                   JOIN chapters c_inner ON p.chapter_id = c_inner.id
                   WHERE c_inner.subject_id = s.id AND p.completed = true AND p.user_id = p_user_id) * 100.0
                  /
                  (SELECT COUNT(*) FROM chapters c_inner JOIN modules m_inner ON c_inner.user_id = m_inner.user_id WHERE c_inner.subject_id = s.id)
              )
              ELSE 0
          END
      )
  ))
  INTO v_subject_progress
  FROM subjects s
  WHERE s.user_id = p_user_id;

  -- Today's Goals
  SELECT COUNT(*), COUNT(CASE WHEN is_completed THEN 1 END)
  INTO v_today_goals_set, v_today_goals_completed
  FROM goals
  WHERE user_id = p_user_id AND created_at >= current_date;

  SELECT json_agg(g)
  INTO v_today_goals
  FROM goals g
  WHERE user_id = p_user_id AND created_at >= current_date;

  -- Question Logs
  SELECT COALESCE(SUM(total_questions), 0), COALESCE(SUM(correct_questions), 0), COALESCE(SUM(incorrect_questions), 0)
  INTO v_total_questions_logged, v_total_correct_questions, v_total_incorrect_questions
  FROM question_logs
  WHERE user_id = p_user_id;

  SELECT json_agg(json_build_object('date', d.date, 'count', COALESCE(q.count, 0)))
  INTO v_questions_last_7_days
  FROM (SELECT (current_date - i) AS date FROM generate_series(0, 6) i) d
  LEFT JOIN (
    SELECT created_at::date AS date, SUM(total_questions) AS count
    FROM question_logs
    WHERE user_id = p_user_id AND created_at >= (current_date - 6)
    GROUP BY created_at::date
  ) q ON d.date = q.date;

  -- Test Performance
  SELECT
    COUNT(*),
    COALESCE(AVG(CASE WHEN total_marks > 0 THEN (total_marks_obtained * 100.0 / total_marks) ELSE 0 END), 0),
    COALESCE(MAX(CASE WHEN total_marks > 0 THEN (total_marks_obtained * 100.0 / total_marks) ELSE 0 END), 0)
  INTO v_total_tests_completed, v_avg_test_score, v_highest_test_score
  FROM test_results
  WHERE user_id = p_user_id AND status = 'completed';

  -- Upcoming Tests
  SELECT json_agg(t)
  INTO v_upcoming_tests
  FROM (
    SELECT id, name, test_date
    FROM test_results
    WHERE user_id = p_user_id AND status = 'scheduled' AND test_date >= current_date
    ORDER BY test_date ASC
    LIMIT 5
  ) t;

   -- Progress Over Time
  WITH daily_progress AS (
    SELECT
        p.created_at::date as date,
        c.subject_id,
        s.name as subject_name,
        COUNT(*) as completed_today
    FROM progress p
    JOIN chapters c ON p.chapter_id = c.id
    JOIN subjects s ON c.subject_id = s.id
    WHERE p.user_id = p_user_id AND p.completed = true
    GROUP BY p.created_at::date, c.subject_id, s.name
  )
  SELECT json_build_object(
      'subjectNames', (SELECT json_agg(DISTINCT subject_name) FROM daily_progress),
      'chartData', (
          SELECT json_agg(json_build_object('date', date, 'subjects', subjects))
          FROM (
              SELECT
                  date,
                  json_object_agg(subject_name, progress_percent) as subjects
              FROM (
                  SELECT
                      dp.date,
                      dp.subject_name,
                      (SUM(dp.completed_today) OVER (PARTITION BY dp.subject_id ORDER BY dp.date) * 100.0) /
                      (SELECT COUNT(*) FROM chapters c_inner JOIN modules m_inner ON c_inner.user_id = m_inner.user_id WHERE c_inner.subject_id = dp.subject_id)
                      as progress_percent
                  FROM daily_progress dp
              ) as sub
              GROUP BY date
              ORDER BY date
          ) as sub2
      )
  )
  INTO v_progress_over_time;

  -- Progress Analysis
  WITH subject_module_counts AS (
      SELECT 
          s.id as subject_id,
          s.name as subject_name,
          COUNT(m.id) as total_modules
      FROM subjects s
      JOIN chapters c ON s.id = c.subject_id
      JOIN modules m ON s.user_id = m.user_id
      WHERE s.user_id = p_user_id
      GROUP BY s.id, s.name
  ),
  subject_completed_counts AS (
      SELECT
          s.id as subject_id,
          COUNT(p.id) as completed_modules
      FROM subjects s
      JOIN chapters c ON s.id = c.subject_id
      JOIN progress p ON c.id = p.chapter_id
      WHERE s.user_id = p_user_id AND p.completed = true
      GROUP BY s.id
  ),
  chapter_completed_modules AS (
      SELECT 
          c.id as chapter_id,
          c.name as chapter_name,
          json_agg(m.name) as completed_modules
      FROM progress p
      JOIN chapters c ON p.chapter_id = c.id
      JOIN modules m ON p.module_id = m.id
      WHERE p.user_id = p_user_id AND p.completed = true
      GROUP BY c.id, c.name
  )
  SELECT json_build_object(
      'subjects', (
          SELECT json_agg(json_build_object(
              'id', s.id,
              'name', s.name,
              'total_modules', COALESCE(smc.total_modules, 0),
              'completed_modules', COALESCE(scc.completed_modules, 0),
              'chapters', (
                  SELECT json_agg(json_build_object(
                      'id', c.id,
                      'name', c.name,
                      'completed_modules', ccm.completed_modules
                  ))
                  FROM chapters c
                  LEFT JOIN chapter_completed_modules ccm ON c.id = ccm.chapter_id
                  WHERE c.subject_id = s.id
              )
          ))
          FROM subjects s
          LEFT JOIN subject_module_counts smc ON s.id = smc.subject_id
          LEFT JOIN subject_completed_counts scc ON s.id = scc.subject_id
          WHERE s.user_id = p_user_id
      )
  ) INTO v_progress_analysis;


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
$$;
