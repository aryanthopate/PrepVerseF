
// @ts-nocheck
'use server';
/**
 * @fileOverview A flow to add chapters to a subject from a predefined curriculum.
 *
 * - generateChapters - A function that handles adding chapters from curriculum.json.
 */

import curriculum from '@/lib/curriculum.json';
import { createSupabaseAdminClient } from '@/lib/supabase-server';

interface GenerateChaptersInput {
  userId: string;
  subjectId: number;
  subjectName: string;
  examName: string;
  existingChapters: string[];
}

export async function generateChapters(
  input: GenerateChaptersInput
): Promise<{ chapters: string[] }> {

  // Create an admin client to perform the insert operation
  const supabaseAdmin = createSupabaseAdminClient();

  // Type assertion to navigate the JSON structure
  const typedCurriculum = curriculum as Record<string, Record<string, string[]>>;

  const chaptersForExam = typedCurriculum[input.examName];
  if (!chaptersForExam) {
    throw new Error(`Exam '${input.examName}' not found in curriculum.`);
  }

  let chaptersForSubject: string[] = [];

  // Special handling for "Chemistry" to combine all three parts
  if (input.subjectName === 'Chemistry') {
    const chemistryParts = ['Physical Chemistry', 'Inorganic Chemistry', 'Organic Chemistry'];
    for (const part of chemistryParts) {
      if (chaptersForExam[part]) {
        chaptersForSubject = chaptersForSubject.concat(chaptersForExam[part]);
      }
    }
  } else {
    chaptersForSubject = chaptersForExam[input.subjectName] || [];
  }

  if (chaptersForSubject.length === 0) {
    throw new Error(
      `Subject '${input.subjectName}' for exam '${input.examName}' not found or has no chapters in curriculum.`
    );
  }

  // Filter out chapters that already exist
  const newChapters = chaptersForSubject.filter(
    (chapter) => !input.existingChapters.includes(chapter)
  );

  if (newChapters.length === 0) {
    // If all chapters already exist, we can inform the user.
    throw new Error(`All chapters for ${input.subjectName} already exist.`);
  }

  const chaptersToInsert = newChapters.map(name => ({
    name,
    subject_id: input.subjectId,
    user_id: input.userId
  }));


  // Save the new chapters to Supabase using the standard client
  const { error } = await supabaseAdmin.from('chapters').insert(chaptersToInsert);

  if (error) {
    console.error('Failed to save generated chapters:', error);
    throw new Error(
      `Failed to save chapters from curriculum: ${error.message}`
    );
  }

  return { chapters: newChapters };
}
