"use server";
import { generateChapters } from "@/ai/flows/generate-chapters-flow";
import type { GenerateChaptersInput } from "@/ai/flows/types";

export async function generateChaptersAction(input: GenerateChaptersInput) {
    return await generateChapters(input);
}
