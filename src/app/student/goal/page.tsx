
"use client";

import React, { useState } from 'react';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Lightbulb, Check } from 'lucide-react';
import { format } from 'date-fns';

// Mock data for past goals
const pastGoals = [
    { date: new Date(2023, 10, 20), text: "Finish Chapter 5 of Physics and solve 30 practice problems." },
    { date: new Date(2023, 10, 19), text: "Complete the mock test for Chemistry and analyze mistakes." },
    { date: new Date(2023, 10, 18), text: "Revise all formulas for coordinate geometry." },
];

export default function GoalPage() {
    const [dailyGoal, setDailyGoal] = useState("");
    const { toast } = useToast();

    const handleSaveGoal = () => {
        if (!dailyGoal.trim()) {
            toast({
                variant: 'destructive',
                title: 'Goal cannot be empty',
                description: 'Please write down your goal for today.',
            });
            return;
        }
        // In a real app, you would save this to the database
        toast({
            title: 'Goal Saved!',
            description: 'Your goal for today has been recorded. Good luck!',
        });
        console.log("Saved Goal:", dailyGoal);
    };

    return (
        <DashboardLayout userRole="student">
            <div className="grid gap-6 md:grid-cols-2">
                <Card className="md:col-span-2">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                           <Lightbulb className="h-6 w-6 text-primary" />
                           Set Your Goal for Today
                        </CardTitle>
                        <CardDescription>
                            What is the one major thing you want to accomplish today to get closer to your exam target?
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Textarea 
                            placeholder="e.g., 'Master trigonometric identities and solve 50 related questions.'" 
                            className="min-h-[100px] text-base"
                            value={dailyGoal}
                            onChange={(e) => setDailyGoal(e.target.value)}
                        />
                        <Button size="lg" className="mt-4 w-full sm:w-auto" onClick={handleSaveGoal}>
                            Save Today's Goal
                        </Button>
                    </CardContent>
                </Card>

                <Card className="md:col-span-2">
                    <CardHeader>
                        <CardTitle>Past Goals</CardTitle>
                        <CardDescription>Review your previous daily commitments to see your consistency.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {pastGoals.map((goal, index) => (
                                <div key={index} className="flex items-start gap-4 p-4 rounded-lg bg-muted/50">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                                        <Check className="h-5 w-5" />
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-semibold text-muted-foreground">{format(goal.date, 'MMMM dd, yyyy')}</p>
                                        <p className="text-foreground">{goal.text}</p>
                                    </div>
                                </div>
                            ))}
                            {pastGoals.length === 0 && (
                                <p className="text-center text-muted-foreground py-8">No past goals recorded yet.</p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
