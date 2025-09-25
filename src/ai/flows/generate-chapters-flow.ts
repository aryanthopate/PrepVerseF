'use server';
/**
 * @fileOverview An AI flow to generate a list of chapters for a given exam and subjects.
 *
 * - generateChapters - A function that handles the chapter generation process.
 * - GenerateChaptersInput - The input type for the generateChapters function.
 * - GenerateChaptersOutput - The return type for the generateChapters function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const ChapterSchema = z.object({
  chapterName: z.string().describe('The name of the chapter.'),
});

const SubjectChaptersSchema = z.object({
  subject: z.string().describe('The name of the subject.'),
  chapters: z.array(ChapterSchema).describe('A list of chapters for the subject.'),
});

const GenerateChaptersInputSchema = z.object({
  examName: z.string().describe('The name of the exam.'),
  subjects: z.array(z.string()).describe('A list of subjects for the exam.'),
});
export type GenerateChaptersInput = z.infer<typeof GenerateChaptersInputSchema>;

const GenerateChaptersOutputSchema = z.object({
  subjects: z.array(SubjectChaptersSchema).describe('A list of subjects with their corresponding chapters.'),
});
export type GenerateChaptersOutput = z.infer<typeof GenerateChaptersOutputSchema>;

const generateChaptersFlow = ai.defineFlow(
  {
    name: 'generateChaptersFlow',
    inputSchema: GenerateChaptersInputSchema,
    outputSchema: GenerateChaptersOutputSchema,
  },
  async (input) => {
    const prompt = ai.definePrompt({
      name: 'generateChaptersPrompt',
      input: { schema: GenerateChaptersInputSchema },
      output: { schema: GenerateChaptersOutputSchema },
      prompt: `You are an expert in academic curriculum development.
Given an exam name and a list of subjects, generate a comprehensive list of chapters for each subject.
Be thorough and ensure the chapters are relevant to the specified exam.

Exam: {{{examName}}}
Subjects: {{{subjects}}}
`,
    });
    
    const { output } = await prompt(input);
    return output!;
  }
);

export async function generateChapters(input: GenerateChaptersInput): Promise<GenerateChaptersOutput> {
  return generateChaptersFlow(input);
}
