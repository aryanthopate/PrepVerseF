'use server';
/**
 * @fileOverview This file implements the AI-Powered Test Generation flow.
 *
 * - generateTest - A function that generates a practice test based on specified chapters or subjects.
 * - GenerateTestInput - The input type for the generateTest function.
 * - GenerateTestOutput - The return type for the generateTest function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateTestInputSchema = z.object({
  topic: z.string().describe('The topic or subject for the practice test.'),
  chapters: z.string().describe('Specific chapters to include in the practice test (comma-separated).'),
  numQuestions: z.number().describe('The number of questions to generate for the test.'),
});
export type GenerateTestInput = z.infer<typeof GenerateTestInputSchema>;

const GenerateTestOutputSchema = z.object({
  testQuestions: z.string().describe('The generated practice test questions.'),
});
export type GenerateTestOutput = z.infer<typeof GenerateTestOutputSchema>;

export async function generateTest(input: GenerateTestInput): Promise<GenerateTestOutput> {
  return generateTestFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateTestPrompt',
  input: {schema: GenerateTestInputSchema},
  output: {schema: GenerateTestOutputSchema},
  prompt: `You are a test generator, designed to create practice tests for students.

  Generate a practice test with the following specifications:

  Topic: {{{topic}}}
  Chapters: {{{chapters}}}
  Number of Questions: {{{numQuestions}}}

  Each question should be multiple-choice. The test should cover the material in the specified chapters for the given topic.
  Ensure the questions are relevant and challenging.

  Output the test questions in a format that is readable.

  Do not include any answer keys.
  `,
});

const generateTestFlow = ai.defineFlow(
  {
    name: 'generateTestFlow',
    inputSchema: GenerateTestInputSchema,
    outputSchema: GenerateTestOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
