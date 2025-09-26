
-- Drop the existing ambiguous functions to resolve the conflict.
-- This handles both potential signatures that may exist from previous failed attempts.

DROP FUNCTION IF EXISTS public.update_test_result(bigint, text, bigint, timestamp with time zone, numeric, numeric, numeric, integer, integer, integer);
DROP FUNCTION IF EXISTS public.update_test_result(integer, text, integer, timestamp with time zone, numeric, numeric, numeric, integer, integer, integer);

-- Recreate the function with the correct and consistent signature.
-- This function is designed to be called from the frontend to update a test result,
-- particularly when moving a test from 'scheduled' to 'completed' status.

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
    p_unattempted_questions integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_total_marks_obtained numeric;
BEGIN
    -- Calculate the total marks obtained
    v_total_marks_obtained := (p_correct_questions * p_marks_for_correct) - (p_incorrect_questions * p_negative_marks);

    -- Update the test_results table
    UPDATE public.test_results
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
        status = 'completed' -- Crucially, update the status
    WHERE
        id = p_test_id
        AND user_id = auth.uid(); -- Ensure the user owns the test
END;
$$;

-- Grant execute permission to the authenticated role for the newly created function.
GRANT EXECUTE ON FUNCTION public.update_test_result(integer, text, integer, timestamp with time zone, numeric, numeric, numeric, integer, integer, integer) TO authenticated;
