-- Drop existing functions
drop function if exists get_user_progress(uuid);
drop function if exists setup_user_exam(uuid, text, text[], text[]);
drop function if exists get_student_dashboard_overview(uuid);
drop function if exists get_goal_analytics_data(uuid);
drop function if exists get_question_analytics_data(uuid);
drop function if exists get_test_analytics_data(uuid);
drop function if exists link_student_by_key(uuid, text);
drop function if exists get_linked_students(uuid);
drop function if exists create_student_key_if_not_exists(uuid);
drop function if exists reset_student_key(uuid);
drop function if exists update_test_result(integer,text,integer,timestamp with time zone,numeric,numeric,numeric,integer,integer,integer,text);
drop function if exists get_student_analysis_data(uuid);

-- Drop the trigger before dropping the function it depends on
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Now, drop the function
DROP FUNCTION IF EXISTS handle_new_user();


-- Create or replace functions

--
-- Create profiles table
--
create table if not exists profiles (
  id uuid references auth.users on delete cascade not null primary key,
  name text,
  role text,
  avatar_url text,
  email text
);

alter table profiles enable row level security;

create policy "Public profiles are viewable by everyone."
  on profiles for select
  using ( true );

create policy "Users can insert their own profile."
  on profiles for insert
  with check ( auth.uid() = id );

create policy "Users can update own profile."
  on profiles for update
  using ( auth.uid() = id );

--
-- Create function to handle new user signup
--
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

--
-- Create trigger to call handle_new_user on new user signup
--
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


--
-- Create exam_settings table
--
create table if not exists exam_settings (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references auth.users on delete cascade not null,
    exam_name text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table exam_settings enable row level security;
create policy "Users can manage their own exam settings" on exam_settings for all using (auth.uid() = user_id);

--
-- Create subjects table
--
create table if not exists subjects (
    id serial primary key,
    user_id uuid references auth.users on delete cascade not null,
    name text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(user_id, name)
);
alter table subjects enable row level security;
create policy "Users can manage their own subjects" on subjects for all using (auth.uid() = user_id);

--
-- Create chapters table
--
create table if not exists chapters (
    id serial primary key,
    subject_id integer references subjects on delete cascade not null,
    user_id uuid references auth.users on delete cascade not null,
    name text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(subject_id, name)
);
alter table chapters enable row level security;
create policy "Users can manage their own chapters" on chapters for all using (auth.uid() = user_id);

--
-- Create modules table
--
create table if not exists modules (
    id serial primary key,
    user_id uuid references auth.users on delete cascade not null,
    name text not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(user_id, name)
);
alter table modules enable row level security;
create policy "Users can manage their own modules" on modules for all using (auth.uid() = user_id);

--
-- Create progress table
--
create table if not exists progress (
    id serial primary key,
    user_id uuid references auth.users on delete cascade not null,
    chapter_id integer references chapters on delete cascade not null,
    module_id integer references modules on delete cascade not null,
    completed boolean default false not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    unique(user_id, chapter_id, module_id)
);
alter table progress enable row level security;
create policy "Users can manage their own progress" on progress for all using (auth.uid() = user_id);


--
-- Create goals table
--
create table if not exists goals (
    id serial primary key,
    user_id uuid references auth.users on delete cascade not null,
    goal_text text not null,
    is_completed boolean default false not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    completed_at timestamp with time zone
);
alter table goals enable row level security;
create policy "Users can manage their own goals" on goals for all using (auth.uid() = user_id);

--
-- Create question_logs table
--
create table if not exists question_logs (
  id serial primary key,
  user_id uuid references auth.users on delete cascade not null,
  chapter_id int references chapters on delete cascade not null,
  total_questions int not null,
  correct_questions int not null,
  incorrect_questions int not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table question_logs enable row level security;
create policy "Users can manage their own question logs" on question_logs for all using (auth.uid() = user_id);


--
-- Create test_categories table
--
create table if not exists test_categories (
    id serial primary key,
    user_id uuid references auth.users on delete cascade not null,
    name text not null,
    unique(user_id, name)
);
alter table test_categories enable row level security;
create policy "Users can manage their own test categories" on test_categories for all using (auth.uid() = user_id);

--
-- Create test_results table
--
create table if not exists test_results (
  id serial primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  category_id int references test_categories on delete set null,
  test_date date not null,
  test_type text not null, -- 'full_syllabus', 'partial_syllabus', 'subject_wise', 'chapter_wise'
  subjects int[], -- Array of subject IDs
  chapters int[], -- Array of chapter IDs
  total_marks numeric not null,
  marks_for_correct numeric not null,
  negative_marks numeric not null,
  total_marks_obtained numeric,
  correct_questions int,
  incorrect_questions int,
  unattempted_questions int,
  status text not null default 'completed', -- 'completed' or 'scheduled'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table test_results enable row level security;
create policy "Users can manage their own test results" on test_results for all using (auth.uid() = user_id);


--
-- Create student_keys table
--
create table if not exists student_keys (
  id serial primary key,
  student_id uuid references auth.users on delete cascade not null unique,
  secret_key text not null unique,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table student_keys enable row level security;
create policy "Students can view their own secret key" on student_keys for select using (auth.uid() = student_id);


--
-- Create parent_student_links table
--
create table if not exists parent_student_links (
  id serial primary key,
  parent_id uuid references auth.users on delete cascade not null,
  student_id uuid references auth.users on delete cascade not null,
  unique(parent_id, student_id)
);
alter table parent_student_links enable row level security;
create policy "Parents can manage their own links" on parent_student_links for all using (auth.uid() = parent_id);
create policy "Students can view who is linked to them" on parent_student_links for select using (auth.uid() = student_id);

-- Add read-only access for linked parents
create policy "Linked parents can read their student's data" on exam_settings for select
  using (
    id in (
      select user_id from parent_student_links where parent_id = auth.uid()
    )
  );
create policy "Linked parents can read their student's data" on subjects for select
  using (
    user_id in (
      select student_id from parent_student_links where parent_id = auth.uid()
    )
  );
create policy "Linked parents can read their student's data" on chapters for select
  using (
    user_id in (
      select student_id from parent_student_links where parent_id = auth.uid()
    )
  );
create policy "Linked parents can read their student's data" on modules for select
  using (
    user_id in (
      select student_id from parent_student_links where parent_id = auth.uid()
    )
  );
create policy "Linked parents can read their student's data" on progress for select
  using (
    user_id in (
      select student_id from parent_student_links where parent_id = auth.uid()
    )
  );

--
-- RPC to get all progress data for a user
--
create or replace function get_user_progress(p_user_id uuid)
returns json as $$
declare
    result json;
begin
    select json_build_object(
        'exam_setting', (select to_json(es.*) from exam_settings es where es.user_id = p_user_id),
        'subjects', (select json_agg(s.*) from subjects s where s.user_id = p_user_id),
        'chapters', (select json_agg(c.*) from chapters c where c.user_id = p_user_id),
        'modules', (select json_agg(m.*) from modules m where m.user_id = p_user_id),
        'progress', (select json_agg(p.*) from progress p where p.user_id = p_user_id)
    ) into result;
    return result;
end;
$$ language plpgsql;


--
-- RPC for exam setup
--
create or replace function setup_user_exam(
    p_user_id uuid,
    p_exam_name text,
    p_subjects text[],
    p_modules text[]
)
returns void as $$
declare
    subject_name text;
    module_name text;
begin
    -- Set exam name
    insert into exam_settings(user_id, exam_name) values (p_user_id, p_exam_name);

    -- Insert subjects
    foreach subject_name in array p_subjects
    loop
        insert into subjects(user_id, name) values (p_user_id, subject_name);
    end loop;

    -- Insert modules
    foreach module_name in array p_modules
    loop
        insert into modules(user_id, name) values (p_user_id, module_name);
    end loop;
end;
$$ language plpgsql;


--
-- RPC for student dashboard overview
--
CREATE OR REPLACE FUNCTION get_student_dashboard_overview(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
    total_modules bigint;
    completed_modules bigint;
    progress_percent numeric;
    subject_progress_json json;
    today_goals_json json;
    total_questions_logged_val int;
    total_correct_questions_val int;
    total_incorrect_questions_val int;
    questions_last_7_days_json json;
    total_tests_completed_val int;
    avg_test_score_val numeric;
    highest_test_score_val numeric;
    upcoming_tests_json json;
    progress_over_time_data json;
    progress_analysis_data json;
BEGIN
    -- Overall progress percentage
    SELECT count(*) INTO total_modules FROM chapters c JOIN modules m ON c.user_id = m.user_id WHERE c.user_id = p_user_id;
    SELECT count(*) INTO completed_modules FROM progress WHERE user_id = p_user_id AND completed = true;
    progress_percent := CASE WHEN total_modules > 0 THEN (completed_modules::numeric / total_modules) * 100 ELSE 0 END;
    
    -- Progress by subject
    SELECT json_agg(sp) INTO subject_progress_json FROM (
        SELECT 
            s.id as subject_id,
            s.name as subject_name,
            CASE 
                WHEN count(m.id) > 0 THEN (count(p.id)::numeric / count(m.id)) * 100
                ELSE 0 
            END as progress_percent
        FROM subjects s
        JOIN chapters c ON s.id = c.subject_id
        CROSS JOIN modules m
        LEFT JOIN progress p ON p.chapter_id = c.id AND p.module_id = m.id AND p.completed = true AND p.user_id = p_user_id
        WHERE s.user_id = p_user_id AND m.user_id = p_user_id
        GROUP BY s.id, s.name
    ) sp;

    -- Today's goals
    SELECT json_agg(g) INTO today_goals_json FROM (
      SELECT id, goal_text, is_completed, created_at FROM goals WHERE user_id = p_user_id AND created_at >= timezone('utc', now())::date
    ) g;

    -- Question log stats
    SELECT 
        COALESCE(SUM(total_questions), 0),
        COALESCE(SUM(correct_questions), 0),
        COALESCE(SUM(incorrect_questions), 0)
    INTO 
        total_questions_logged_val,
        total_correct_questions_val,
        total_incorrect_questions_val
    FROM question_logs WHERE user_id = p_user_id;

    -- Questions logged in the last 7 days for chart
    SELECT json_agg(q) INTO questions_last_7_days_json FROM (
        SELECT date_trunc('day', created_at)::date as date, SUM(total_questions)::int as count
        FROM question_logs
        WHERE user_id = p_user_id AND created_at >= timezone('utc', now()) - interval '7 days'
        GROUP BY 1
        ORDER BY 1
    ) q;

    -- Test stats
    SELECT 
        COALESCE(count(*), 0), 
        COALESCE(avg((total_marks_obtained / total_marks) * 100), 0), 
        COALESCE(max((total_marks_obtained / total_marks) * 100), 0)
    INTO
        total_tests_completed_val,
        avg_test_score_val,
        highest_test_score_val
    FROM test_results WHERE user_id = p_user_id and status = 'completed';

    -- Upcoming tests
    SELECT json_agg(t) INTO upcoming_tests_json FROM (
      SELECT id, name, test_date FROM test_results 
      WHERE user_id = p_user_id AND test_date >= timezone('utc', now())::date AND status = 'scheduled'
      ORDER BY test_date ASC
      LIMIT 5
    ) t;

    -- Progress over time data
    WITH daily_progress AS (
        SELECT 
            p.created_at::date as date,
            c.subject_id,
            COUNT(*) as completed_count
        FROM progress p
        JOIN chapters c on p.chapter_id = c.id
        WHERE p.user_id = p_user_id AND p.completed = true
        GROUP BY 1, 2
    ),
    cumulative_progress AS (
        SELECT 
            date,
            subject_id,
            SUM(completed_count) OVER (PARTITION BY subject_id ORDER BY date) as cumulative_completed
        FROM daily_progress
    ),
    subject_total_modules AS (
        SELECT 
            s.id as subject_id, 
            s.name as subject_name,
            (SELECT COUNT(*) FROM chapters c WHERE c.subject_id = s.id) * 
            (SELECT COUNT(*) FROM modules m WHERE m.user_id = s.user_id) as total_subject_modules
        FROM subjects s
        WHERE s.user_id = p_user_id
    )
    SELECT json_build_object(
        'chartData', (
            SELECT json_agg(json_build_object(
                'date', cp.date,
                'subjects', (
                    SELECT json_object_agg(stm.subject_name, (cp.cumulative_completed * 100.0 / stm.total_subject_modules))
                    FROM subject_total_modules stm
                    WHERE stm.subject_id = cp.subject_id
                )
            ))
            FROM cumulative_progress cp
        ),
        'subjectNames', (SELECT json_agg(name) FROM subjects WHERE user_id = p_user_id)
    ) INTO progress_over_time_data;

    -- Progress analysis data
    SELECT json_build_object(
        'subjects', (
            SELECT json_agg(json_build_object(
                'id', s.id,
                'name', s.name,
                'total_modules', (SELECT COUNT(*) FROM chapters c2 WHERE c2.subject_id = s.id) * (SELECT COUNT(*) FROM modules m2 WHERE m2.user_id = p_user_id),
                'completed_modules', (
                    SELECT COUNT(*)
                    FROM progress p
                    JOIN chapters c3 ON p.chapter_id = c3.id
                    WHERE p.user_id = p_user_id AND c3.subject_id = s.id AND p.completed = true
                ),
                'chapters', (
                    SELECT json_agg(json_build_object(
                        'id', ch.id,
                        'name', ch.name,
                        'completed_modules', (
                            SELECT json_agg(m.name)
                            FROM progress pr
                            JOIN modules m ON pr.module_id = m.id
                            WHERE pr.chapter_id = ch.id AND pr.completed = true
                        )
                    ))
                    FROM chapters ch
                    WHERE ch.subject_id = s.id
                )
            ))
            FROM subjects s
            WHERE s.user_id = p_user_id
        )
    ) INTO progress_analysis_data;

    RETURN json_build_object(
        'progress_percent', progress_percent,
        'subject_progress', subject_progress_json,
        'today_goals_set', (SELECT COUNT(*) FROM goals WHERE user_id = p_user_id AND created_at >= timezone('utc', now())::date),
        'today_goals_completed', (SELECT COUNT(*) FROM goals WHERE user_id = p_user_id AND created_at >= timezone('utc', now())::date AND is_completed = true),
        'today_goals', today_goals_json,
        'total_questions_logged', total_questions_logged_val,
        'total_correct_questions', total_correct_questions_val,
        'total_incorrect_questions', total_incorrect_questions_val,
        'questions_last_7_days', questions_last_7_days_json,
        'total_tests_completed', total_tests_completed_val,
        'avg_test_score', avg_test_score_val,
        'highest_test_score', highest_test_score_val,
        'upcoming_tests', upcoming_tests_json,
        'progress_over_time', progress_over_time_data,
        'progress_analysis', progress_analysis_data
    );
END;
$$;


-- RPC for goal analytics
create or replace function get_goal_analytics_data(p_user_id uuid)
returns json as $$
begin
    return (
        select json_build_object(
            'all_goals', (select json_agg(g.*) from goals g where g.user_id = p_user_id)
        )
    );
end;
$$ language plpgsql security definer;


-- RPC for question analytics
create or replace function get_question_analytics_data(p_user_id uuid)
returns json as $$
begin
    return (
        select json_build_object(
            'subjects', (select json_agg(s.*) from subjects s where s.user_id = p_user_id),
            'chapters', (select json_agg(c.*) from chapters c where c.user_id = p_user_id),
            'logs', (select json_agg(ql.*) from question_logs ql where ql.user_id = p_user_id),
            'categories', (select json_agg(tc.*) from test_categories tc where tc.user_id = p_user_id),
            'tests', (select json_agg(tr.*) from test_results tr where tr.user_id = p_user_id and tr.status = 'completed')
        )
    );
end;
$$ language plpgsql security definer;

-- RPC for test analytics
create or replace function get_test_analytics_data(p_user_id uuid)
returns json as $$
begin
    return (
        select json_build_object(
            'subjects', (select json_agg(s.*) from subjects s where s.user_id = p_user_id),
            'chapters', (select json_agg(c.*) from chapters c where c.user_id = p_user_id),
            'tests', (select json_agg(tr.*) from test_results tr where tr.user_id = p_user_id),
            'categories', (select json_agg(tc.*) from test_categories tc where tc.user_id = p_user_id)
        )
    );
end;
$$ language plpgsql security definer;

-- RPC for parent to link student
create or replace function link_student_by_key(p_parent_id uuid, p_secret_key text)
returns void as $$
declare
    v_student_id uuid;
begin
    select student_id into v_student_id from student_keys where secret_key = p_secret_key;

    if v_student_id is null then
        raise exception 'Invalid secret key';
    end if;

    if exists (select 1 from parent_student_links where parent_id = p_parent_id and student_id = v_student_id) then
        return; -- Link already exists
    end if;

    insert into parent_student_links (parent_id, student_id) values (p_parent_id, v_student_id);
end;
$$ language plpgsql;


-- RPC for parent to get linked students
create or replace function get_linked_students(p_parent_id uuid)
returns table (id uuid, name text) as $$
begin
    return query
    select p.id, p.name from profiles p
    join parent_student_links l on p.id = l.student_id
    where l.parent_id = p_parent_id;
end;
$$ language plpgsql;


-- RPC to create a secret key for a student if it doesn't exist
create or replace function create_student_key_if_not_exists(p_student_id uuid)
returns text as $$
declare
    v_key text;
begin
    select secret_key into v_key from student_keys where student_id = p_student_id;
    if v_key is null then
        v_key := extensions.uuid_generate_v4()::text;
        insert into student_keys (student_id, secret_key) values (p_student_id, v_key);
    end if;
    return v_key;
end;
$$ language plpgsql;

-- RPC to reset a student's secret key
create or replace function reset_student_key(p_user_id uuid)
returns void as $$
begin
    update student_keys
    set secret_key = extensions.uuid_generate_v4()::text
    where student_id = p_user_id;
end;
$$ language plpgsql security definer;

-- RPC to update a test result
create or replace function update_test_result(
    p_test_id int,
    p_name text,
    p_category_id int,
    p_test_date timestamptz,
    p_total_marks numeric,
    p_marks_for_correct numeric,
    p_negative_marks numeric,
    p_correct_questions int,
    p_incorrect_questions int,
    p_unattempted_questions int,
    p_status text
)
returns void as $$
declare
  v_total_marks_obtained numeric;
begin
  -- Calculate total marks obtained only if completing the test
  if p_status = 'completed' then
    v_total_marks_obtained := (p_correct_questions * p_marks_for_correct) - (p_incorrect_questions * p_negative_marks);
  else
    select total_marks_obtained into v_total_marks_obtained from test_results where id = p_test_id;
  end if;

  update test_results
  set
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
  where id = p_test_id;
end;
$$ language plpgsql;


CREATE OR REPLACE FUNCTION get_student_analysis_data(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
AS $$
DECLARE
    strengths_json json;
    weaknesses_json json;
BEGIN
    -- Strengths: Chapters with >= 80% accuracy
    SELECT json_agg(s) INTO strengths_json FROM (
        SELECT 
            c.name as chapter_name,
            sub.name as subject_name,
            (SUM(ql.correct_questions)::numeric / SUM(ql.total_questions)) * 100 as accuracy
        FROM question_logs ql
        JOIN chapters c ON ql.chapter_id = c.id
        JOIN subjects sub ON c.subject_id = sub.id
        WHERE ql.user_id = p_user_id
        GROUP BY c.id, sub.id
        HAVING SUM(ql.total_questions) > 0 AND (SUM(ql.correct_questions)::numeric / SUM(ql.total_questions)) >= 0.8
        ORDER BY accuracy DESC
        LIMIT 5
    ) s;

    -- Weaknesses: Chapters with < 60% accuracy
    SELECT json_agg(w) INTO weaknesses_json FROM (
        SELECT 
            c.name as chapter_name,
            sub.name as subject_name,
            (SUM(ql.correct_questions)::numeric / SUM(ql.total_questions)) * 100 as accuracy
        FROM question_logs ql
        JOIN chapters c ON ql.chapter_id = c.id
        JOIN subjects sub ON c.subject_id = sub.id
        WHERE ql.user_id = p_user_id
        GROUP BY c.id, sub.id
        HAVING SUM(ql.total_questions) > 0 AND (SUM(ql.correct_questions)::numeric / SUM(ql.total_questions)) < 0.6
        ORDER BY accuracy ASC
        LIMIT 5
    ) w;

    RETURN json_build_object(
        'strengths', strengths_json,
        'weaknesses', weaknesses_json
    );
END;
$$;
