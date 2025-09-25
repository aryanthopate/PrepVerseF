import { z } from 'zod';

export const ChapterSchema = z.object({
  chapterName: z.string().describe('The name of the chapter.'),
});

export const SubjectChaptersSchema = z.object({
  subject: z.string().describe('The name of the subject.'),
  chapters: z.array(ChapterSchema).describe('A list of chapters for the subject.'),
});

export const GenerateChaptersInputSchema = z.object({
  examName: z.string().describe('The name of the exam.'),
  subjects: z.array(z.string()).describe('A list of subjects for the exam.'),
});
export type GenerateChaptersInput = z.infer<typeof GenerateChaptersInputSchema>;

export const GenerateChaptersOutputSchema = z.object({
  subjects: z.array(SubjectChaptersSchema).describe('A list of subjects with their corresponding chapters.'),
});
export type GenerateChaptersOutput = z.infer<typeof GenerateChaptersOutputSchema>;
