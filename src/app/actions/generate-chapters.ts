
'use server';

import { generateChapters as generateChaptersFlow, type GenerateChaptersInput, type GenerateChaptersOutput } from '@/ai/flows/generate-chapters-flow';

export async function generateChapters(input: GenerateChaptersInput): Promise<GenerateChaptersOutput> {
  return generateChaptersFlow(input);
}
