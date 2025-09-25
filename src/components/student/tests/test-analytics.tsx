"use client";

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, PlusCircle, BrainCircuit, Loader2, Zap } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { TestResult, UpcomingTest } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { generateTest, GenerateTestInput, GenerateTestOutput } from '@/ai/flows/ai-powered-test-generation';
import { Textarea } from '@/components/ui/textarea';

interface TestAnalyticsProps {
    initialUpcomingTests: UpcomingTest[];
    initialTestHistory: TestResult[];
}

export function TestAnalytics({ initialUpcomingTests, initialTestHistory }: TestAnalyticsProps) {
    const [upcomingTests, setUpcomingTests] = useState(initialUpcomingTests);
    const [testHistory, setTestHistory] = useState(initialTestHistory);
    const [generatedTest, setGeneratedTest] = useState<GenerateTestOutput | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);

    // Form states for dialogs
    const [logDate, setLogDate] = useState<Date | undefined>();
    const [scheduleDate, setScheduleDate] = useState<Date | undefined>();

    const handleLogTest = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        // Logic to add to testHistory
    };

    const handleScheduleTest = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        // Logic to add to upcomingTests
    };

    const handleGenerateTest = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsGenerating(true);
        setGeneratedTest(null);
        const formData = new FormData(e.currentTarget);
        const input: GenerateTestInput = {
            topic: formData.get('topic') as string,
            chapters: formData.get('chapters') as string,
            numQuestions: parseInt(formData.get('numQuestions') as string, 10),
        };
        try {
            const result = await generateTest(input);
            setGeneratedTest(result);
        } catch (error) {
            console.error(error);
            // show toast error
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-end gap-4">
                <Dialog>
                    <DialogTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4" /> Log Test Result</Button></DialogTrigger>
                    <DialogContent>
                         <DialogHeader>
                            <DialogTitle>Log a New Test Result</DialogTitle>
                            <DialogDescription>Enter the details of a test you've completed.</DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleLogTest} className="space-y-4">
                            {/* Form fields for logging test */}
                        </form>
                    </DialogContent>
                </Dialog>
                <Dialog>
                    <DialogTrigger asChild><Button variant="secondary"><PlusCircle className="mr-2 h-4 w-4" /> Schedule Upcoming Test</Button></DialogTrigger>
                    <DialogContent>
                        {/* Schedule test form */}
                    </DialogContent>
                </Dialog>
                <Dialog>
                    <DialogTrigger asChild><Button variant="outline"><BrainCircuit className="mr-2 h-4 w-4" /> Generate AI Test</Button></DialogTrigger>
                    <DialogContent className="sm:max-w-[625px]">
                        <DialogHeader>
                            <DialogTitle>AI-Powered Test Generation</DialogTitle>
                            <DialogDescription>Let AI create a practice test for you.</DialogDescription>
                        </DialogHeader>
                        {!generatedTest && !isGenerating && (
                            <form onSubmit={handleGenerateTest} className="space-y-4">
                                <div><Label htmlFor="topic">Topic / Subject</Label><Input id="topic" name="topic" placeholder="e.g., Physics" required /></div>
                                <div><Label htmlFor="chapters">Chapters</Label><Input id="chapters" name="chapters" placeholder="e.g., Kinematics, Laws of Motion" required /></div>
                                <div><Label htmlFor="numQuestions">Number of Questions</Label><Input id="numQuestions" name="numQuestions" type="number" placeholder="e.g., 10" required min="1" max="50" /></div>
                                <DialogFooter>
                                    <Button type="submit" disabled={isGenerating}>
                                        {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Zap className="mr-2 h-4 w-4" />}
                                        Generate Test
                                    </Button>
                                </DialogFooter>
                            </form>
                        )}
                        {isGenerating && <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin" /></div>}
                        {generatedTest && (
                            <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                                <h3 className="font-semibold">Generated Test Questions:</h3>
                                <Textarea readOnly value={generatedTest.testQuestions} className="min-h-[300px] bg-secondary" />
                                <DialogFooter>
                                    <Button onClick={() => setGeneratedTest(null)}>Generate Another</Button>
                                </DialogFooter>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
            
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-1">
                    <CardHeader><CardTitle>Upcoming Tests</CardTitle></CardHeader>
                    <CardContent>
                        <ul className="space-y-4">
                            {upcomingTests.map(test => (
                                <li key={test.id} className="flex items-start gap-4">
                                    <div className="flex-shrink-0 text-center bg-primary/10 text-primary font-bold p-2 rounded-md">
                                        <p className="text-xs">{format(new Date(test.date), 'MMM')}</p>
                                        <p className="text-xl">{format(new Date(test.date), 'dd')}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold">{test.subject}</h4>
                                        <p className="text-sm text-muted-foreground">{test.syllabus}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                    <CardHeader><CardTitle>Test History</CardTitle></CardHeader>
                    <CardContent>
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Subject</TableHead>
                                    <TableHead>Score</TableHead>
                                    <TableHead className="text-center">Accuracy</TableHead>
                                    <TableHead className="text-right">Time Taken</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {testHistory.map(test => (
                                    <TableRow key={test.id}>
                                        <TableCell>{test.date}</TableCell>
                                        <TableCell className="font-medium">{test.subject}</TableCell>
                                        <TableCell>{test.score}/{test.totalMarks}</TableCell>
                                        <TableCell className="text-center"><Badge variant={test.accuracy > 85 ? "default" : "secondary"}>{test.accuracy}%</Badge></TableCell>
                                        <TableCell className="text-right">{test.timeTaken} min</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
