"use server";
import { generateChapters, type GenerateChaptersInput } from "@/ai/flows/generate-chapters-flow";

export async function generateChaptersAction(input: GenerateChaptersInput) {
    return await generateChapters(input);
}
