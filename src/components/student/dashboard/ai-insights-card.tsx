"use client";

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Lightbulb, Zap } from 'lucide-react';
import { getAIInsights, AIInsightsInput, AIInsightsOutput } from '@/ai/flows/ai-powered-insights';
import { StudentData } from '@/lib/types';

interface AiInsightsCardProps {
    studentData: StudentData;
}

export function AiInsightsCard({ studentData }: AiInsightsCardProps) {
    const [insights, setInsights] = useState<AIInsightsOutput | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleGenerateInsights = async () => {
        setIsLoading(true);
        setError(null);
        setInsights(null);

        const input: AIInsightsInput = {
            questionsSolved: studentData.questionsSolved,
            overallAccuracy: studentData.overallAccuracy,
            chaptersCompleted: studentData.chaptersCompleted,
            testsTaken: studentData.testsTaken,
            recentActivity: studentData.recentActivity.map(a => a.description).join(', '),
            testPerformanceChart: `Recent test accuracies are: ${studentData.testPerformance.map(p => p.accuracy).join('%, ')}%`,
        };

        try {
            const result = await getAIInsights(input);
            setInsights(result);
        } catch (e) {
            setError("Failed to generate AI insights. Please try again.");
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Lightbulb className="text-primary"/>
                    <CardTitle>AI-Powered Insights</CardTitle>
                </div>
                <CardDescription>Get personalized advice based on your performance.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {isLoading && (
                    <div className="flex justify-center items-center h-24">
                        <Loader2 className="w-8 h-8 animate-spin" />
                    </div>
                )}
                {error && <p className="text-destructive">{error}</p>}
                {insights && (
                    <div className="space-y-4 text-sm">
                        <div>
                            <h4 className="font-semibold mb-2">Study Advice:</h4>
                            <p className="text-muted-foreground">{insights.studyAdvice}</p>
                        </div>
                        <div>
                            <h4 className="font-semibold mb-2">Weakest Chapters to Focus On:</h4>
                            <ul className="list-disc list-inside text-muted-foreground space-y-1">
                                {insights.weakestChapters.split('\n').map((chapter, index) => chapter.trim() && <li key={index}>{chapter.replace(/^- /, '')}</li>)}
                            </ul>
                        </div>
                    </div>
                )}
                {!insights && !isLoading && !error && (
                    <div className="text-center text-muted-foreground py-4">
                        Click the button to generate your personalized study plan.
                    </div>
                )}
            </CardContent>
            <CardFooter>
                 <Button onClick={handleGenerateInsights} disabled={isLoading} className="w-full">
                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Zap className="mr-2 h-4 w-4" />}
                    {isLoading ? 'Generating...' : 'Generate Insights'}
                </Button>
            </CardFooter>
        </Card>
    );
}
