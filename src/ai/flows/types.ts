
import { z } from 'zod';

export const GenerateChaptersInputSchema = z.object({
  examName: z.string().describe('The name of the examination.'),
  subjects: z.array(z.string()).describe('A list of subjects for the exam.'),
});
export type GenerateChaptersInput = z.infer<typeof GenerateChaptersInputSchema>;

export const GenerateChaptersOutputSchema = z.object({
  chaptersBySubject: z.array(z.object({
    subject: z.string().describe('The name of the subject.'),
    chapters: z.array(z.string()).describe('A list of chapters for this subject.'),
  })).describe('An array where each object contains a subject and its corresponding list of chapters.'),
});
export type GenerateChaptersOutput = z.infer<typeof GenerateChaptersOutputSchema>;
