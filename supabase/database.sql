--
-- PostgreSQL database dump
--

-- Dumped from database version 15.1
-- Dumped by pg_dump version 15.1 (Debian 15.1-1.pgdg110+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgsodium; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "pgsodium" WITH SCHEMA "pgsodium";


--
-- Name: pg_graphql; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";


--
-- Name: pg_stat_statements; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";


--
-- Name: pgjwt; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "pgjwt" WITH SCHEMA "extensions";


--
-- Name: supabase_vault; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";


--
-- Name: public; Type: SCHEMA; Schema: -; Owner: postgres
--

-- *not* creating schema "public" since it already exists


--
-- Name: role; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE "public"."role" AS ENUM (
    'student',
    'parent'
);


--
-- Name: test_type; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE "public"."test_type" AS ENUM (
    'full_syllabus',
    'partial_syllabus',
    'subject_wise',
    'chapter_wise'
);


--
-- Name: create_student_key_if_not_exists(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."create_student_key_if_not_exists"("p_student_id" "uuid") RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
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


--
-- Name: get_goal_analytics_data(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."get_goal_analytics_data"("p_user_id" "uuid") RETURNS "json"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    RETURN (
        SELECT json_build_object(
            'all_goals', (SELECT json_agg(g) FROM goals g WHERE g.user_id = p_user_id)
        )
    );
END;
$$;


--
-- Name: get_linked_students(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."get_linked_students"("p_parent_id" "uuid") RETURNS TABLE("id" "uuid", "name" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    RETURN QUERY
    SELECT p.id, p.name
    FROM profiles p
    JOIN parent_student_links l ON p.id = l.student_id
    WHERE l.parent_id = p_parent_id;
END;
$$;


--
-- Name: get_question_analytics_data(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."get_question_analytics_data"("p_user_id" "uuid") RETURNS "json"
    LANGUAGE "plpgsql"
    AS $$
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
$$;


--
-- Name: get_student_analysis_data(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."get_student_analysis_data"("p_user_id" "uuid") RETURNS "json"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    strengths_data json;
    weaknesses_data json;
BEGIN
    WITH chapter_accuracy AS (
        SELECT
            c.id as chapter_id,
            c.name as chapter_name,
            s.name as subject_name,
            CASE
                WHEN SUM(ql.total_questions) > 0 THEN (SUM(ql.correct_questions) * 100.0 / SUM(ql.total_questions))
                ELSE 0
            END as accuracy
        FROM question_logs ql
        JOIN chapters c ON ql.chapter_id = c.id
        JOIN subjects s ON c.subject_id = s.id
        WHERE ql.user_id = p_user_id
        GROUP BY c.id, c.name, s.name
        HAVING SUM(ql.total_questions) > 10 -- Consider only chapters with a decent number of questions
    )
    SELECT json_agg(sub) INTO strengths_data
    FROM (
        SELECT chapter_name, subject_name, accuracy
        FROM chapter_accuracy
        WHERE accuracy >= 80
        ORDER BY accuracy DESC
        LIMIT 5
    ) sub;

    WITH chapter_accuracy AS (
        SELECT
            c.id as chapter_id,
            c.name as chapter_name,
            s.name as subject_name,
            CASE
                WHEN SUM(ql.total_questions) > 0 THEN (SUM(ql.correct_questions) * 100.0 / SUM(ql.total_questions))
                ELSE 0
            END as accuracy
        FROM question_logs ql
        JOIN chapters c ON ql.chapter_id = c.id
        JOIN subjects s ON c.subject_id = s.id
        WHERE ql.user_id = p_user_id
        GROUP BY c.id, c.name, s.name
        HAVING SUM(ql.total_questions) > 10
    )
    SELECT json_agg(sub) INTO weaknesses_data
    FROM (
        SELECT chapter_name, subject_name, accuracy
        FROM chapter_accuracy
        WHERE accuracy < 60
        ORDER BY accuracy ASC
        LIMIT 5
    ) sub;

    RETURN json_build_object(
        'strengths', strengths_data,
        'weaknesses', weaknesses_data
    );
END;
$$;


--
-- Name: get_student_dashboard_overview(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."get_student_dashboard_overview"("p_user_id" "uuid") RETURNS "json"
    LANGUAGE "plpgsql"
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
  WHERE user_id = p_user_id;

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


--
-- Name: get_test_analytics_data(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."get_test_analytics_data"("p_user_id" "uuid") RETURNS "json"
    LANGUAGE "plpgsql"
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


--
-- Name: get_user_progress(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."get_user_progress"("p_user_id" "uuid") RETURNS "json"
    LANGUAGE "plpgsql"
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


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
begin
  insert into public.profiles (id, name, role)
  values (new.id, new.raw_user_meta_data->>'full_name', (new.raw_user_meta_data->>'role')::public.role);
  return new;
end;
$$;


--
-- Name: link_student_by_key(uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."link_student_by_key"("p_parent_id" "uuid", "p_secret_key" "text") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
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


--
-- Name: reset_student_key(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."reset_student_key"("p_user_id" "uuid") RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    new_key TEXT;
BEGIN
    new_key := 'sk_' || substr(md5(random()::text || clock_timestamp()::text), 1, 24);
    
    UPDATE student_keys
    SET secret_key = new_key
    WHERE student_id = p_user_id;
END;
$$;


--
-- Name: setup_user_exam(uuid, text, text[], text[]); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."setup_user_exam"("p_user_id" "uuid", "p_exam_name" "text", "p_subjects" "text"[], "p_modules" "text"[]) RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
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

    -- Insert modules
    FOREACH module_name IN ARRAY p_modules
    LOOP
        INSERT INTO modules (user_id, name)
        VALUES (p_user_id, module_name);
    END LOOP;
END;
$$;


--
-- Name: update_test_result(integer, text, integer, timestamp with time zone, numeric, numeric, numeric, integer, integer, integer, public.test_status); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."update_test_result"("p_test_id" integer, "p_name" "text", "p_category_id" integer, "p_test_date" timestamp with time zone, "p_total_marks" "numeric", "p_marks_for_correct" "numeric", "p_negative_marks" "numeric", "p_correct_questions" integer, "p_incorrect_questions" integer, "p_unattempted_questions" integer, "p_status" "public"."test_status") RETURNS "void"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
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
        total_marks_obtained = (p_correct_questions * p_marks_for_correct) - (p_incorrect_questions * p_negative_marks),
        status = p_status
    WHERE id = p_test_id;
END;
$$;

--
-- Table Policies
--

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON TABLES;
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON SEQUENCES;
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" REVOKE ALL ON FUNCTIONS;

GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";

GRANT ALL ON FUNCTION "public"."update_test_result"("p_test_id" integer, "p_name" "text", "p_category_id" integer, "p_test_date" timestamp with time zone, "p_total_marks" "numeric", "p_marks_for_correct" "numeric", "p_negative_marks" "numeric", "p_correct_questions" integer, "p_incorrect_questions" integer, "p_unattempted_questions" integer, "p_status" "public"."test_status") TO "anon";
GRANT ALL ON FUNCTION "public"."update_test_result"("p_test_id" integer, "p_name" "text", "p_category_id" integer, "p_test_date" timestamp with time zone, "p_total_marks" "numeric", "p_marks_for_correct" "numeric", "p_negative_marks" "numeric", "p_correct_questions" integer, "p_incorrect_questions" integer, "p_unattempted_questions" integer, "p_status" "public"."test_status") TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_test_result"("p_test_id" integer, "p_name" "text", "p_category_id" integer, "p_test_date" timestamp with time zone, "p_total_marks" "numeric", "p_marks_for_correct" "numeric", "p_negative_marks" "numeric", "p_correct_questions" integer, "p_incorrect_questions" integer, "p_unattempted_questions" integer, "p_status" "public"."test_status") TO "service_role";

SET default_tablespace = '';

SET default_table_access_method = "heap";

--
-- Name: chapters; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."chapters" (
    "id" "bigint" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "subject_id" "bigint" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL
);

--
-- Name: chapters_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE "public"."chapters" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."chapters_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: exam_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."exam_settings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "exam_name" "text" NOT NULL
);


--
-- Name: goals; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."goals" (
    "id" "bigint" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "goal_text" "text" NOT NULL,
    "is_completed" boolean DEFAULT false NOT NULL,
    "completed_at" timestamp with time zone
);


--
-- Name: goals_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE "public"."goals" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."goals_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: modules; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."modules" (
    "id" "bigint" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL
);


--
-- Name: modules_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE "public"."modules" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."modules_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: parent_student_links; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."parent_student_links" (
    "id" "bigint" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "parent_id" "uuid" NOT NULL,
    "student_id" "uuid" NOT NULL
);


--
-- Name: parent_student_links_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE "public"."parent_student_links" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."parent_student_links_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."profiles" (
    "id" "uuid" NOT NULL,
    "name" "text",
    "role" "public"."role" NOT NULL,
    "avatar_url" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


--
-- Name: progress; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."progress" (
    "id" "bigint" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "chapter_id" "bigint" NOT NULL,
    "module_id" "bigint" NOT NULL,
    "completed" boolean DEFAULT false NOT NULL
);


--
-- Name: progress_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE "public"."progress" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."progress_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: question_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."question_logs" (
    "id" "bigint" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "chapter_id" "bigint" NOT NULL,
    "total_questions" integer NOT NULL,
    "correct_questions" integer NOT NULL,
    "incorrect_questions" integer NOT NULL
);


--
-- Name: question_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE "public"."question_logs" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."question_logs_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: student_keys; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."student_keys" (
    "id" "bigint" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "student_id" "uuid" NOT NULL,
    "secret_key" "text" NOT NULL
);


--
-- Name: student_keys_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE "public"."student_keys" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."student_keys_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: subjects; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."subjects" (
    "id" "bigint" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL
);


--
-- Name: subjects_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE "public"."subjects" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."subjects_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: test_categories; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."test_categories" (
    "id" "bigint" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL
);


--
-- Name: test_categories_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE "public"."test_categories" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."test_categories_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: test_results; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."test_results" (
    "id" "bigint" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "test_date" "date" NOT NULL,
    "test_type" "public"."test_type" NOT NULL,
    "subjects" "bigint"[],
    "chapters" "bigint"[],
    "total_marks" "numeric" NOT NULL,
    "marks_for_correct" "numeric" DEFAULT 1 NOT NULL,
    "negative_marks" "numeric" DEFAULT 0 NOT NULL,
    "correct_questions" integer,
    "incorrect_questions" integer,
    "unattempted_questions" integer,
    "total_marks_obtained" "numeric" NOT NULL,
    "status" "public"."test_status" DEFAULT 'completed'::"public"."test_status" NOT NULL,
    "category_id" "bigint"
);


--
-- Name: test_results_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE "public"."test_results" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."test_results_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: chapters chapters_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."chapters"
    ADD CONSTRAINT "chapters_pkey" PRIMARY KEY ("id");


--
-- Name: chapters chapters_subject_id_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."chapters"
    ADD CONSTRAINT "chapters_subject_id_name_key" UNIQUE ("subject_id", "name");


--
-- Name: exam_settings exam_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."exam_settings"
    ADD CONSTRAINT "exam_settings_pkey" PRIMARY KEY ("id");


--
-- Name: exam_settings exam_settings_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."exam_settings"
    ADD CONSTRAINT "exam_settings_user_id_key" UNIQUE ("user_id");


--
-- Name: goals goals_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."goals"
    ADD CONSTRAINT "goals_pkey" PRIMARY KEY ("id");


--
-- Name: modules modules_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."modules"
    ADD CONSTRAINT "modules_pkey" PRIMARY KEY ("id");


--
-- Name: modules modules_user_id_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."modules"
    ADD CONSTRAINT "modules_user_id_name_key" UNIQUE ("user_id", "name");


--
-- Name: parent_student_links parent_student_links_parent_id_student_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."parent_student_links"
    ADD CONSTRAINT "parent_student_links_parent_id_student_id_key" UNIQUE ("parent_id", "student_id");


--
-- Name: parent_student_links parent_student_links_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."parent_student_links"
    ADD CONSTRAINT "parent_student_links_pkey" PRIMARY KEY ("id");


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");


--
-- Name: progress progress_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."progress"
    ADD CONSTRAINT "progress_pkey" PRIMARY KEY ("id");


--
-- Name: progress progress_user_id_chapter_id_module_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."progress"
    ADD CONSTRAINT "progress_user_id_chapter_id_module_id_key" UNIQUE ("user_id", "chapter_id", "module_id");


--
-- Name: question_logs question_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."question_logs"
    ADD CONSTRAINT "question_logs_pkey" PRIMARY KEY ("id");


--
-- Name: student_keys student_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."student_keys"
    ADD CONSTRAINT "student_keys_pkey" PRIMARY KEY ("id");


--
-- Name: student_keys student_keys_secret_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."student_keys"
    ADD CONSTRAINT "student_keys_secret_key_key" UNIQUE ("secret_key");


--
-- Name: student_keys student_keys_student_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."student_keys"
    ADD CONSTRAINT "student_keys_student_id_key" UNIQUE ("student_id");


--
-- Name: subjects subjects_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."subjects"
    ADD CONSTRAINT "subjects_pkey" PRIMARY KEY ("id");


--
-- Name: subjects subjects_user_id_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."subjects"
    ADD CONSTRAINT "subjects_user_id_name_key" UNIQUE ("user_id", "name");


--
-- Name: test_categories test_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."test_categories"
    ADD CONSTRAINT "test_categories_pkey" PRIMARY KEY ("id");


--
-- Name: test_categories test_categories_user_id_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."test_categories"
    ADD CONSTRAINT "test_categories_user_id_name_key" UNIQUE ("user_id", "name");


--
-- Name: test_results test_results_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."test_results"
    ADD CONSTRAINT "test_results_pkey" PRIMARY KEY ("id");


--
-- Name: on_auth_user_created; Type: TRIGGER; Schema: auth; Owner: supabase_auth_admin
--

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


--
-- Name: chapters chapters_subject_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."chapters"
    ADD CONSTRAINT "chapters_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chapters chapters_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."chapters"
    ADD CONSTRAINT "chapters_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: exam_settings exam_settings_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."exam_settings"
    ADD CONSTRAINT "exam_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: goals goals_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."goals"
    ADD CONSTRAINT "goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: modules modules_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."modules"
    ADD CONSTRAINT "modules_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: parent_student_links parent_student_links_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."parent_student_links"
    ADD CONSTRAINT "parent_student_links_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: parent_student_links parent_student_links_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."parent_student_links"
    ADD CONSTRAINT "parent_student_links_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;


--
-- Name: progress progress_chapter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."progress"
    ADD CONSTRAINT "progress_chapter_id_fkey" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: progress progress_module_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."progress"
    ADD CONSTRAINT "progress_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: progress progress_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."progress"
    ADD CONSTRAINT "progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: question_logs question_logs_chapter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."question_logs"
    ADD CONSTRAINT "question_logs_chapter_id_fkey" FOREIGN KEY ("chapter_id") REFERENCES "public"."chapters"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: question_logs question_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."question_logs"
    ADD CONSTRAINT "question_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: student_keys student_keys_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."student_keys"
    ADD CONSTRAINT "student_keys_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: subjects subjects_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."subjects"
    ADD CONSTRAINT "subjects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: test_categories test_categories_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."test_categories"
    ADD CONSTRAINT "test_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: test_results test_results_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."test_results"
    ADD CONSTRAINT "test_results_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."test_categories"("id") ON DELETE SET NULL;


--
-- Name: test_results test_results_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."test_results"
    ADD CONSTRAINT "test_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: chapters; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable delete for users based on user_id" ON "public"."chapters" FOR DELETE USING (("auth"."uid"() = "user_id"));


--
-- Name: chapters; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable insert for authenticated users only" ON "public"."chapters" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));


--
-- Name: chapters; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable read access for all users" ON "public"."chapters" FOR SELECT USING (true);


--
-- Name: chapters; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable update for users based on user_id" ON "public"."chapters" FOR UPDATE USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));


--
-- Name: exam_settings; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable read for users based on user_id" ON "public"."exam_settings" FOR SELECT USING (("auth"."uid"() = "user_id"));


--
-- Name: goals; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable all operations for user based on user_id" ON "public"."goals" FOR ALL USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));


--
-- Name: modules; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable delete for users based on user_id" ON "public"."modules" FOR DELETE USING (("auth"."uid"() = "user_id"));


--
-- Name: modules; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable insert for authenticated users only" ON "public"."modules" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));


--
-- Name: modules; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable read access for all users" ON "public"."modules" FOR SELECT USING (true);


--
-- Name: parent_student_links; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable delete for parents based on parent_id" ON "public"."parent_student_links" FOR DELETE USING (("auth"."uid"() = "parent_id"));


--
-- Name: parent_student_links; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable insert for parents" ON "public"."parent_student_links" FOR INSERT WITH CHECK (("auth"."uid"() = "parent_id"));


--
-- Name: parent_student_links; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable read for parents or linked students" ON "public"."parent_student_links" FOR SELECT USING ((("auth"."uid"() = "parent_id") OR ("auth"."uid"() = "student_id")));


--
-- Name: profiles; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable read access for all users" ON "public"."profiles" FOR SELECT USING (true);


--
-- Name: profiles; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable update for users based on id" ON "public"."profiles" FOR UPDATE USING (("auth"."uid"() = "id")) WITH CHECK (("auth"."uid"() = "id"));


--
-- Name: progress; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable insert for users based on user_id" ON "public"."progress" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));


--
-- Name: progress; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable read access for owner and linked parents" ON "public"."progress" FOR SELECT USING ((("auth"."uid"() = "user_id") OR (EXISTS ( SELECT 1
   FROM "public"."parent_student_links"
  WHERE (("parent_student_links"."student_id" = "progress"."user_id") AND ("parent_student_links"."parent_id" = "auth"."uid"()))))));


--
-- Name: progress; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable update for users based on user_id" ON "public"."progress" FOR UPDATE USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));


--
-- Name: question_logs; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable all for owner" ON "public"."question_logs" FOR ALL USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));


--
-- Name: student_keys; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable read for owner" ON "public"."student_keys" FOR SELECT USING (("auth"."uid"() = "student_id"));


--
-- Name: subjects; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable delete for users based on user_id" ON "public"."subjects" FOR DELETE USING (("auth"."uid"() = "user_id"));


--
-- Name: subjects; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable insert for authenticated users only" ON "public"."subjects" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));


--
-- Name: subjects; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable read access for all users" ON "public"."subjects" FOR SELECT USING (true);


--
-- Name: test_categories; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable ALL for owner" ON "public"."test_categories" FOR ALL USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));


--
-- Name: test_results; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable all for owner" ON "public"."test_results" FOR ALL USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));


--
-- Name: test_results; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Enable read for linked parents" ON "public"."test_results" FOR SELECT USING ((EXISTS ( SELECT 1
   FROM "public"."parent_student_links"
  WHERE (("parent_student_links"."student_id" = "test_results"."user_id") AND ("parent_student_links"."parent_id" = "auth"."uid"())))));


--
-- Name: chapters; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."chapters" ENABLE ROW LEVEL SECURITY;

--
-- Name: exam_settings; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."exam_settings" ENABLE ROW LEVEL SECURITY;

--
-- Name: goals; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."goals" ENABLE ROW LEVEL SECURITY;

--
-- Name: modules; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."modules" ENABLE ROW LEVEL SECURITY;

--
-- Name: parent_student_links; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."parent_student_links" ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;

--
-- Name: progress; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."progress" ENABLE ROW LEVEL SECURITY;

--
-- Name: question_logs; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."question_logs" ENABLE ROW LEVEL SECURITY;

--
-- Name: storage.objects; Type: POLICY; Schema: storage; Owner: supabase_storage_admin
--

CREATE POLICY "Enable insert for authenticated users only" ON "storage"."objects" FOR INSERT TO "authenticated" WITH CHECK (("bucket_id" = 'avatars'::"text"));


--
-- Name: storage.objects; Type: POLICY; Schema: storage; Owner: supabase_storage_admin
--

CREATE POLICY "Enable read access for all users" ON "storage"."objects" FOR SELECT USING (("bucket_id" = 'avatars'::"text"));


--
-- Name: storage.objects; Type: POLICY; Schema: storage; Owner: supabase_storage_admin
--

CREATE POLICY "Give users access to their own folder" ON "storage"."objects" FOR SELECT USING ((("bucket_id" = 'avatars'::"text") AND ("auth"."uid"() = ("owner_id"_."path_tokens")[1])));


--
-- Name: student_keys; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."student_keys" ENABLE ROW LEVEL SECURITY;

--
-- Name: subjects; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."subjects" ENABLE ROW LEVEL SECURITY;

--
-- Name: test_categories; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."test_categories" ENABLE ROW LEVEL SECURITY;

--
-- Name: test_results; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."test_results" ENABLE ROW LEVEL SECURITY;

--
-- Name: SCHEMA "public"; Type: ACL; Schema: -; Owner: postgres
--

REVOKE USAGE ON SCHEMA "public" FROM PUBLIC;
GRANT ALL ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";


--
-- Name: FUNCTION "algorithm_sign"("signables" "text", "secret" "text", "algorithm" "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."algorithm_sign"("signables" "text", "secret" "text", "algorithm" "text") TO "dashboard_user";


--
-- Name: FUNCTION "armor"("bytea"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."armor"("bytea") TO "dashboard_user";


--
-- Name: FUNCTION "armor"("bytea", "text"[], "text"[]); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."armor"("bytea", "text"[], "text"[]) TO "dashboard_user";


--
-- Name: FUNCTION "crypt"("text", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."crypt"("text", "text") TO "dashboard_user";


--
-- Name: FUNCTION "dearmor"("text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."dearmor"("text") TO "dashboard_user";


--
-- Name: FUNCTION "decrypt"("bytea", "bytea", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."decrypt"("bytea", "bytea", "text") TO "dashboard_user";


--
-- Name: FUNCTION "decrypt_iv"("bytea", "bytea", "bytea", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."decrypt_iv"("bytea", "bytea", "bytea", "text") TO "dashboard_user";


--
-- Name: FUNCTION "digest"("bytea", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."digest"("bytea", "text") TO "dashboard_user";


--
-- Name: FUNCTION "digest"("text", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."digest"("text", "text") TO "dashboard_user";


--
-- Name: FUNCTION "encrypt"("bytea", "bytea", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."encrypt"("bytea", "bytea", "text") TO "dashboard_user";


--
-- Name: FUNCTION "encrypt_iv"("bytea", "bytea", "bytea", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."encrypt_iv"("bytea", "bytea", "bytea", "text") TO "dashboard_user";


--
-- Name: FUNCTION "gen_random_bytes"(integer); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."gen_random_bytes"(integer) TO "dashboard_user";


--
-- Name: FUNCTION "gen_random_uuid"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."gen_random_uuid"() TO "dashboard_user";


--
-- Name: FUNCTION "gen_salt"("text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."gen_salt"("text") TO "dashboard_user";


--
-- Name: FUNCTION "gen_salt"("text", integer); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."gen_salt"("text", integer) TO "dashboard_user";


--
-- Name: FUNCTION "hmac"("bytea", "bytea", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."hmac"("bytea", "bytea", "text") TO "dashboard_user";


--
-- Name: FUNCTION "hmac"("text", "text", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."hmac"("text", "text", "text") TO "dashboard_user";


--
-- Name: FUNCTION "pg_stat_statements"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pg_stat_statements"() TO "dashboard_user";


--
-- Name: FUNCTION "pg_stat_statements_info"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pg_stat_statements_info"() TO "dashboard_user";


--
-- Name: FUNCTION "pg_stat_statements_reset"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pg_stat_statements_reset"() TO "dashboard_user";


--
-- Name: FUNCTION "pgp_armor_headers"("text", OUT "key" "text", OUT "value" "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pgp_armor_headers"("text", OUT "key" "text", OUT "value" "text") TO "dashboard_user";


--
-- Name: FUNCTION "pgp_key_id"("bytea"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pgp_key_id"("bytea") TO "dashboard_user";


--
-- Name: FUNCTION "pgp_pub_decrypt"("bytea", "bytea"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pgp_pub_decrypt"("bytea", "bytea") TO "dashboard_user";


--
-- Name: FUNCTION "pgp_pub_decrypt"("bytea", "bytea", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pgp_pub_decrypt"("bytea", "bytea", "text") TO "dashboard_user";


--
-- Name: FUNCTION "pgp_pub_decrypt"("bytea", "bytea", "text", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pgp_pub_decrypt"("bytea", "bytea", "text", "text") TO "dashboard_user";


--
-- Name: FUNCTION "pgp_pub_encrypt"("text", "bytea"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pgp_pub_encrypt"("text", "bytea") TO "dashboard_user";


--
-- Name: FUNCTION "pgp_pub_encrypt"("text", "bytea", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pgp_pub_encrypt"("text", "bytea", "text") TO "dashboard_user";


--
-- Name: FUNCTION "pgp_sym_decrypt"("bytea", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pgp_sym_decrypt"("bytea", "text") TO "dashboard_user";


--
-- Name: FUNCTION "pgp_sym_decrypt"("bytea", "text", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pgp_sym_decrypt"("bytea", "text", "text") TO "dashboard_user";


--
-- Name: FUNCTION "pgp_sym_encrypt"("text", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pgp_sym_encrypt"("text", "text") TO "dashboard_user";


--
-- Name: FUNCTION "pgp_sym_encrypt"("text", "text", "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."pgp_sym_encrypt"("text", "text", "text") TO "dashboard_user";


--
-- Name: FUNCTION "sign"("payload" "json", "secret" "text", "algorithm" "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."sign"("payload" "json", "secret" "text", "algorithm" "text") TO "dashboard_user";


--
-- Name: FUNCTION "try_cast_double"("inp" "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."try_cast_double"("inp" "text") TO "dashboard_user";


--
-- Name: FUNCTION "url_decode"("data" "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."url_decode"("data" "text") TO "dashboard_user";


--
-- Name: FUNCTION "url_encode"("data" "bytea"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."url_encode"("data" "bytea") TO "dashboard_user";


--
-- Name: FUNCTION "uuid_generate_v1"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."uuid_generate_v1"() TO "dashboard_user";


--
-- Name: FUNCTION "uuid_generate_v1mc"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."uuid_generate_v1mc"() TO "dashboard_user";


--
-- Name: FUNCTION "uuid_generate_v3"("namespace" "uuid", "name" "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."uuid_generate_v3"("namespace" "uuid", "name" "text") TO "dashboard_user";


--
-- Name: FUNCTION "uuid_generate_v4"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."uuid_generate_v4"() TO "dashboard_user";


--
-- Name: FUNCTION "uuid_generate_v5"("namespace" "uuid", "name" "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."uuid_generate_v5"("namespace" "uuid", "name" "text") TO "dashboard_user";


--
-- Name: FUNCTION "uuid_nil"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."uuid_nil"() TO "dashboard_user";


--
-- Name: FUNCTION "uuid_ns_dns"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."uuid_ns_dns"() TO "dashboard_user";


--
-- Name: FUNCTION "uuid_ns_oid"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."uuid_ns_oid"() TO "dashboard_user";


--
-- Name: FUNCTION "uuid_ns_url"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."uuid_ns_url"() TO "dashboard_user";


--
-- Name: FUNCTION "uuid_ns_x500"(); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."uuid_ns_x500"() TO "dashboard_user";


--
-- Name: FUNCTION "verify"("token" "text", "secret" "text", "algorithm" "text"); Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON FUNCTION "extensions"."verify"("token" "text", "secret" "text", "algorithm" "text") TO "dashboard_user";


--
-- Name: FUNCTION "comment_on_schema"("comment_text" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."comment_on_schema"("comment_text" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."comment_on_schema"("comment_text" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_schema"("comment_text" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_schema"("comment_text" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_schema"("comment_text" "text") TO "service_role";


--
-- Name: FUNCTION "rebuild_schema"(); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."rebuild_schema"() FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."rebuild_schema"() TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_schema"() TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_schema"() TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_schema"() TO "service_role";


--
-- Name: FUNCTION "rebuild_on_ddl"(); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."rebuild_on_ddl"() FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_ddl"() TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_ddl"() TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_ddl"() TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_ddl"() TO "service_role";


--
-- Name: FUNCTION "rebuild_on_drop"(); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."rebuild_on_drop"() FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_drop"() TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_drop"() TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_drop"() TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_drop"() TO "service_role";


--
-- Name: FUNCTION "rebuild_on_truncate"(); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."rebuild_on_truncate"() FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_truncate"() TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_truncate"() TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_truncate"() TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."rebuild_on_truncate"() TO "service_role";


--
-- Name: FUNCTION "comment_on_argument"("arg_name" "text", "func" "text", "comment_text" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."comment_on_argument"("arg_name" "text", "func" "text", "comment_text" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."comment_on_argument"("arg_name" "text", "func" "text", "comment_text" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_argument"("arg_name" "text", "func" "text", "comment_text" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_argument"("arg_name" "text", "func" "text", "comment_text" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_argument"("arg_name" "text", "func" "text", "comment_text" "text") TO "service_role";


--
-- Name: FUNCTION "comment_on_column"("table_name" "text", "column_name" "text", "comment_text" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."comment_on_column"("table_name" "text", "column_name" "text", "comment_text" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."comment_on_column"("table_name" "text", "column_name" "text", "comment_text" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_column"("table_name" "text", "column_name" "text", "comment_text" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_column"("table_name" "text", "column_name" "text", "comment_text" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_column"("table_name" "text", "column_name" "text", "comment_text" "text") TO "service_role";


--
-- Name: FUNCTION "comment_on_constraint"("table_name" "text", "constraint_name" "text", "comment_text" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."comment_on_constraint"("table_name" "text", "constraint_name" "text", "comment_text" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."comment_on_constraint"("table_name" "text", "constraint_name" "text", "comment_text" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_constraint"("table_name" "text", "constraint_name" "text", "comment_text" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_constraint"("table_name" "text", "constraint_name" "text", "comment_text" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_constraint"("table_name" "text", "constraint_name" "text", "comment_text" "text") TO "service_role";


--
-- Name: FUNCTION "comment_on_enum"("enum_name" "text", "comment_text" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."comment_on_enum"("enum_name" "text", "comment_text" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."comment_on_enum"("enum_name" "text", "comment_text" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_enum"("enum_name" "text", "comment_text" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_enum"("enum_name" "text", "comment_text" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_enum"("enum_name" "text", "comment_text" "text") TO "service_role";


--
-- Name: FUNCTION "comment_on_function"("func" "text", "comment_text" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."comment_on_function"("func" "text", "comment_text" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."comment_on_function"("func" "text", "comment_text" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_function"("func" "text", "comment_text" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_function"("func" "text", "comment_text" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_function"("func" "text", "comment_text" "text") TO "service_role";


--
-- Name: FUNCTION "comment_on_table"("table_name" "text", "comment_text" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."comment_on_table"("table_name" "text", "comment_text" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."comment_on_table"("table_name" "text", "comment_text" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_table"("table_name" "text", "comment_text" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_table"("table_name" "text", "comment_text" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_table"("table_name" "text", "comment_text" "text") TO "service_role";


--
-- Name: FUNCTION "comment_on_type"("type_name" "text", "comment_text" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."comment_on_type"("type_name" "text", "comment_text" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."comment_on_type"("type_name" "text", "comment_text" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_type"("type_name" "text", "comment_text" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_type"("type_name" "text", "comment_text" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."comment_on_type"("type_name" "text", "comment_text" "text") TO "service_role";


--
-- Name: FUNCTION "inflect"("word" "text", "type" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."inflect"("word" "text", "type" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."inflect"("word" "text", "type" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."inflect"("word" "text", "type" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."inflect"("word" "text", "type" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."inflect"("word" "text", "type" "text") TO "service_role";


--
-- Name: FUNCTION "exception"("message" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."exception"("message" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."exception"("message" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."exception"("message" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."exception"("message" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."exception"("message" "text") TO "service_role";


--
-- Name: FUNCTION "resolve"("query" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."resolve"("query" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."resolve"("query" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."resolve"("query" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."resolve"("query" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."resolve"("query" "text") TO "service_role";


--
-- Name: FUNCTION "set_inflection_rule"("type" "text", "rule" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."set_inflection_rule"("type" "text", "rule" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."set_inflection_rule"("type" "text", "rule" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."set_inflection_rule"("type" "text", "rule" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."set_inflection_rule"("type" "text", "rule" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."set_inflection_rule"("type" "text", "rule" "text") TO "service_role";


--
-- Name: FUNCTION "uncomment_on_argument"("arg_name" "text", "func" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."uncomment_on_argument"("arg_name" "text", "func" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_argument"("arg_name" "text", "func" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_argument"("arg_name" "text", "func" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_argument"("arg_name" "text", "func" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_argument"("arg_name" "text", "func" "text") TO "service_role";


--
-- Name: FUNCTION "uncomment_on_column"("table_name" "text", "column_name" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."uncomment_on_column"("table_name" "text", "column_name" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_column"("table_name" "text", "column_name" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_column"("table_name" "text", "column_name" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_column"("table_name" "text", "column_name" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_column"("table_name" "text", "column_name" "text") TO "service_role";


--
-- Name: FUNCTION "uncomment_on_constraint"("table_name" "text", "constraint_name" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."uncomment_on_constraint"("table_name" "text", "constraint_name" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_constraint"("table_name" "text", "constraint_name" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_constraint"("table_name" "text", "constraint_name" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_constraint"("table_name" "text", "constraint_name" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_constraint"("table_name" "text", "constraint_name" "text") TO "service_role";


--
-- Name: FUNCTION "uncomment_on_enum"("enum_name" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."uncomment_on_enum"("enum_name" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_enum"("enum_name" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_enum"("enum_name" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_enum"("enum_name" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_enum"("enum_name" "text") TO "service_role";


--
-- Name: FUNCTION "uncomment_on_function"("func" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."uncomment_on_function"("func" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_function"("func" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_function"("func" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_function"("func" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_function"("func" "text") TO "service_role";


--
-- Name: FUNCTION "uncomment_on_schema"(); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."uncomment_on_schema"() FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_schema"() TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_schema"() TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_schema"() TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_schema"() TO "service_role";


--
-- Name: FUNCTION "uncomment_on_table"("table_name" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."uncomment_on_table"("table_name" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_table"("table_name" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_table"("table_name" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_table"("table_name" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_table"("table_name" "text") TO "service_role";


--
-- Name: FUNCTION "uncomment_on_type"("type_name" "text"); Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- REVOKE ALL ON FUNCTION "graphql"."uncomment_on_type"("type_name" "text") FROM PUBLIC;
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_type"("type_name" "text") TO "postgres";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_type"("type_name" "text") TO "anon";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_type"("type_name" "text") TO "authenticated";
-- GRANT ALL ON FUNCTION "graphql"."uncomment_on_type"("type_name" "text") TO "service_role";


--
-- Name: FUNCTION "get_key"(key_id "uuid"); Type: ACL; Schema: pgsodium; Owner: pgsodium_keymaker
--

-- GRANT ALL ON FUNCTION "pgsodium"."get_key"("key_id" "uuid") TO "service_role";


--
-- Name: FUNCTION "create_student_key_if_not_exists"("p_student_id" "uuid"); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."create_student_key_if_not_exists"("p_student_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."create_student_key_if_not_exists"("p_student_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_student_key_if_not_exists"("p_student_id" "uuid") TO "service_role";


--
-- Name: FUNCTION "get_goal_analytics_data"("p_user_id" "uuid"); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."get_goal_analytics_data"("p_user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_goal_analytics_data"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_goal_analytics_data"("p_user_id" "uuid") TO "service_role";


--
-- Name: FUNCTION "get_linked_students"("p_parent_id" "uuid"); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."get_linked_students"("p_parent_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_linked_students"("p_parent_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_linked_students"("p_parent_id" "uuid") TO "service_role";


--
-- Name: FUNCTION "get_question_analytics_data"("p_user_id" "uuid"); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."get_question_analytics_data"("p_user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_question_analytics_data"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_question_analytics_data"("p_user_id" "uuid") TO "service_role";


--
-- Name: FUNCTION "get_student_analysis_data"("p_user_id" "uuid"); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."get_student_analysis_data"("p_user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_analysis_data"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_analysis_data"("p_user_id" "uuid") TO "service_role";


--
-- Name: FUNCTION "get_student_dashboard_overview"("p_user_id" "uuid"); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."get_student_dashboard_overview"("p_user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_dashboard_overview"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_dashboard_overview"("p_user_id" "uuid") TO "service_role";


--
-- Name: FUNCTION "get_test_analytics_data"("p_user_id" "uuid"); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."get_test_analytics_data"("p_user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_test_analytics_data"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_test_analytics_data"("p_user_id" "uuid") TO "service_role";


--
-- Name: FUNCTION "get_user_progress"("p_user_id" "uuid"); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."get_user_progress"("p_user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_progress"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_progress"("p_user_id" "uuid") TO "service_role";


--
-- Name: FUNCTION "handle_new_user"(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";


--
-- Name: FUNCTION "link_student_by_key"("p_parent_id" "uuid", "p_secret_key" "text"); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."link_student_by_key"("p_parent_id" "uuid", "p_secret_key" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."link_student_by_key"("p_parent_id" "uuid", "p_secret_key" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."link_student_by_key"("p_parent_id" "uuid", "p_secret_key" "text") TO "service_role";


--
-- Name: FUNCTION "reset_student_key"("p_user_id" "uuid"); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."reset_student_key"("p_user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."reset_student_key"("p_user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."reset_student_key"("p_user_id" "uuid") TO "service_role";


--
-- Name: FUNCTION "setup_user_exam"("p_user_id" "uuid", "p_exam_name" "text", "p_subjects" "text"[], "p_modules" "text"[]); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."setup_user_exam"("p_user_id" "uuid", "p_exam_name" "text", "p_subjects" "text"[], "p_modules" "text"[]) TO "anon";
GRANT ALL ON FUNCTION "public"."setup_user_exam"("p_user_id" "uuid", "p_exam_name" "text", "p_subjects" "text"[], "p_modules" "text"[]) TO "authenticated";
GRANT ALL ON FUNCTION "public"."setup_user_exam"("p_user_id" "uuid", "p_exam_name" "text", "p_subjects" "text"[], "p_modules" "text"[]) TO "service_role";


--
-- Name: TABLE "pg_stat_statements"; Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON TABLE "extensions"."pg_stat_statements" TO "dashboard_user";


--
-- Name: TABLE "pg_stat_statements_info"; Type: ACL; Schema: extensions; Owner: supabase_ext
--

GRANT ALL ON TABLE "extensions"."pg_stat_statements_info" TO "dashboard_user";


--
-- Name: SEQUENCE "seq_schema_version"; Type: ACL; Schema: graphql; Owner: supabase_admin
--

-- GRANT ALL ON SEQUENCE "graphql"."seq_schema_version" TO "postgres";
-- GRANT ALL ON SEQUENCE "graphql"."seq_schema_version" TO "anon";
-- GRANT ALL ON SEQUENCE "graphql"."seq_schema_version" TO "authenticated";
-- GRANT ALL ON SEQUENCE "graphql"."seq_schema_version" TO "service_role";


--
-- Name: TABLE "decrypted_keys"; Type: ACL; Schema: pgsodium; Owner: pgsodium_keymaker
--

-- GRANT ALL ON TABLE "pgsodium"."decrypted_keys" TO "service_role";


--
-- Name: TABLE "masking_rules"; Type: ACL; Schema: pgsodium; Owner: pgsodium_keymaker
--

-- GRANT ALL ON TABLE "pgsodium"."masking_rules" TO "service_role";


--
-- Name: TABLE "masked_columns"; Type: ACL; Schema: pgsodium; Owner: pgsodium_keymaker
--

-- GRANT ALL ON TABLE "pgsodium"."masked_columns" TO "service_role";


--
-- Name: TABLE "chapters"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."chapters" TO "anon";
GRANT ALL ON TABLE "public"."chapters" TO "authenticated";
GRANT ALL ON TABLE "public"."chapters" TO "service_role";


--
-- Name: SEQUENCE "chapters_id_seq"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE "public"."chapters_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."chapters_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."chapters_id_seq" TO "service_role";


--
-- Name: TABLE "exam_settings"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."exam_settings" TO "anon";
GRANT ALL ON TABLE "public"."exam_settings" TO "authenticated";
GRANT ALL ON TABLE "public"."exam_settings" TO "service_role";


--
-- Name: TABLE "goals"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."goals" TO "anon";
GRANT ALL ON TABLE "public"."goals" TO "authenticated";
GRANT ALL ON TABLE "public"."goals" TO "service_role";


--
-- Name: SEQUENCE "goals_id_seq"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE "public"."goals_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."goals_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."goals_id_seq" TO "service_role";


--
-- Name: TABLE "modules"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."modules" TO "anon";
GRANT ALL ON TABLE "public"."modules" TO "authenticated";
GRANT ALL ON TABLE "public"."modules" TO "service_role";


--
-- Name: SEQUENCE "modules_id_seq"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE "public"."modules_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."modules_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."modules_id_seq" TO "service_role";


--
-- Name: TABLE "parent_student_links"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."parent_student_links" TO "anon";
GRANT ALL ON TABLE "public"."parent_student_links" TO "authenticated";
GRANT ALL ON TABLE "public"."parent_student_links" TO "service_role";


--
-- Name: SEQUENCE "parent_student_links_id_seq"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE "public"."parent_student_links_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."parent_student_links_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."parent_student_links_id_seq" TO "service_role";


--
-- Name: TABLE "profiles"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";


--
-- Name: TABLE "progress"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."progress" TO "anon";
GRANT ALL ON TABLE "public"."progress" TO "authenticated";
GRANT ALL ON TABLE "public"."progress" TO "service_role";


--
-- Name: SEQUENCE "progress_id_seq"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE "public"."progress_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."progress_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."progress_id_seq" TO "service_role";


--
-- Name: TABLE "question_logs"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."question_logs" TO "anon";
GRANT ALL ON TABLE "public"."question_logs" TO "authenticated";
GRANT ALL ON TABLE "public"."question_logs" TO "service_role";


--
-- Name: SEQUENCE "question_logs_id_seq"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE "public"."question_logs_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."question_logs_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."question_logs_id_seq" TO "service_role";


--
-- Name: TABLE "student_keys"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."student_keys" TO "anon";
GRANT ALL ON TABLE "public"."student_keys" TO "authenticated";
GRANT ALL ON TABLE "public"."student_keys" TO "service_role";


--
-- Name: SEQUENCE "student_keys_id_seq"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE "public"."student_keys_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."student_keys_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."student_keys_id_seq" TO "service_role";


--
-- Name: TABLE "subjects"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."subjects" TO "anon";
GRANT ALL ON TABLE "public"."subjects" TO "authenticated";
GRANT ALL ON TABLE "public"."subjects" TO "service_role";


--
-- Name: SEQUENCE "subjects_id_seq"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE "public"."subjects_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."subjects_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."subjects_id_seq" TO "service_role";


--
-- Name: TABLE "test_categories"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."test_categories" TO "anon";
GRANT ALL ON TABLE "public"."test_categories" TO "authenticated";
GRANT ALL ON TABLE "public"."test_categories" TO "service_role";


--
-- Name: SEQUENCE "test_categories_id_seq"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE "public"."test_categories_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."test_categories_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."test_categories_id_seq" TO "service_role";


--
-- Name: TABLE "test_results"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."test_results" TO "anon";
GRANT ALL ON TABLE "public"."test_results" TO "authenticated";
GRANT ALL ON TABLE "public"."test_results" TO "service_role";


--
-- Name: SEQUENCE "test_results_id_seq"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE "public"."test_results_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."test_results_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."test_results_id_seq" TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES  TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON TABLES  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON TABLES  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON TABLES  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON TABLES  TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON SEQUENCES  TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON FUNCTIONS  TO "service_role";


--
-- Name: issue_graphql_placeholder; Type: EVENT TRIGGER; Schema: -; Owner: supabase_admin
--

CREATE EVENT TRIGGER "issue_graphql_placeholder" ON "ddl_command_end"
         WHEN TAG IN ('CREATE FUNCTION', 'CREATE SCHEMA', 'ALTER FUNCTION', 'ALTER SCHEMA', 'CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO', 'ALTER TABLE', 'CREATE TYPE', 'ALTER TYPE')
   EXECUTE PROCEDURE "graphql"."rebuild_on_ddl"();

--
-- Name: issue_graphql_placeholder_drop; Type: EVENT TRIGGER; Schema: -; Owner: supabase_admin
--

CREATE EVENT TRIGGER "issue_graphql_placeholder_drop" ON "sql_drop"
   EXECUTE PROCEDURE "graphql"."rebuild_on_drop"();

--
-- Name: issue_graphql_placeholder_truncate; Type: EVENT TRIGGER; Schema: -; Owner: supabase_admin
--

CREATE EVENT TRIGGER "issue_graphql_placeholder_truncate" ON "ddl_command_end"
         WHEN TAG IN ('TRUNCATE')
   EXECUTE PROCEDURE "graphql"."rebuild_on_truncate"();


--
-- PostgreSQL database dump complete
--

