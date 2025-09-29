-- This script fixes the security policy for the 'goals' table.
-- It allows users to properly update their goals (e.g., check them as complete).

-- 1. Drop the old, potentially conflicting policies on the 'goals' table.
DROP POLICY IF EXISTS "Users can manage their own goals." ON public.goals;
DROP POLICY IF EXISTS "Users can only update their own goals created today." ON public.goals;


-- 2. Create the new, correct policy.
-- This policy allows a user to perform any action (select, insert, update, delete)
-- on a goal, as long as they are the user who created it.
CREATE POLICY "Users can manage their own goals."
ON public.goals
FOR ALL
USING (auth.uid() = user_id);
