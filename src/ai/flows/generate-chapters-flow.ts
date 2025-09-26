
'use server';
/**
 * @fileOverview An AI flow to generate a list of chapters for a given exam and subjects.
 *
 * - generateChapters - A function that handles the chapter generation process.
 */

import { ai } from '@/ai/genkit';
import { GenerateChaptersInputSchema, GenerateChaptersOutputSchema, type GenerateChaptersInput, type GenerateChaptersOutput } from './types';

const generateChaptersPrompt = ai.definePrompt({
  name: 'generateChaptersPrompt',
  input: { schema: GenerateChaptersInputSchema },
  output: { schema: GenerateChaptersOutputSchema },
  prompt: `You are an expert in academic curriculum development.
Given an exam name and a list of subjects, generate a comprehensive list of chapters for each subject.
Be thorough and ensure the chapters are relevant to the specified exam.

Exam: {{{examName}}}
Subjects: 
{{#each subjects}}
- {{{this}}}
{{/each}}
`,
});

const generateChaptersFlow = ai.defineFlow(
  {
    name: 'generateChaptersFlow',
    inputSchema: GenerateChaptersInputSchema,
    outputSchema: GenerateChaptersOutputSchema,
  },
  async (input) => {
    const { output } = await generateChaptersPrompt(input);
    if (!output) {
      throw new Error("Failed to generate chapters. The model did not return any output.");
    }
    return output;
  }
);

export async function generateChapters(input: GenerateChaptersInput): Promise<GenerateChaptersOutput> {
  return generateChaptersFlow(input);
}
