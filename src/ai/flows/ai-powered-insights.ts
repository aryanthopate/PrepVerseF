'use server';

/**
 * @fileOverview Provides personalized study advice based on student performance data.
 *
 * - getAIInsights - A function that generates AI-powered insights for students.
 * - AIInsightsInput - The input type for the getAIInsights function.
 * - AIInsightsOutput - The return type for the getAIInsights function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AIInsightsInputSchema = z.object({
  questionsSolved: z.number().describe('The total number of questions the student has solved.'),
  overallAccuracy: z.number().describe('The student\'s overall accuracy percentage.'),
  chaptersCompleted: z.number().describe('The number of chapters the student has completed.'),
  testsTaken: z.number().describe('The number of tests the student has taken.'),
  recentActivity: z.string().describe('A summary of the most recent study sessions logged.'),
  testPerformanceChart: z.string().describe('A visualization of the student\'s accuracy trend over recent tests.'),
});
export type AIInsightsInput = z.infer<typeof AIInsightsInputSchema>;

const AIInsightsOutputSchema = z.object({
  studyAdvice: z.string().describe('Personalized study advice based on the student\'s performance data.'),
  weakestChapters: z.string().describe('List of the top 5 weakest chapters or topics to focus on.'),
});
export type AIInsightsOutput = z.infer<typeof AIInsightsOutputSchema>;

export async function getAIInsights(input: AIInsightsInput): Promise<AIInsightsOutput> {
  return aiInsightsFlow(input);
}

const aiInsightsPrompt = ai.definePrompt({
  name: 'aiInsightsPrompt',
  input: {schema: AIInsightsInputSchema},
  output: {schema: AIInsightsOutputSchema},
  prompt: `You are an AI study advisor. Analyze the student's performance data and provide personalized study advice.

Consider the following data:

Questions Solved: {{{questionsSolved}}}
Overall Accuracy: {{{overallAccuracy}}}%
Chapters Completed: {{{chaptersCompleted}}}
Tests Taken: {{{testsTaken}}}
Recent Activity: {{{recentActivity}}}
Test Performance Chart: {{{testPerformanceChart}}}

Provide actionable study advice to help the student improve their understanding. Also, generate a list of the top 5 weakest chapters or topics to focus on.

Study Advice:
Weakest Chapters:`, 
});

const aiInsightsFlow = ai.defineFlow(
  {
    name: 'aiInsightsFlow',
    inputSchema: AIInsightsInputSchema,
    outputSchema: AIInsightsOutputSchema,
  },
  async input => {
    const {output} = await aiInsightsPrompt(input);
    return output!;
  }
);
