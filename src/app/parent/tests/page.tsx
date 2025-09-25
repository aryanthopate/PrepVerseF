"use client";

import { PageHeader } from "@/components/page-header";
import { mockStudentData } from "@/lib/mock-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { Badge } from '@/components/ui/badge';

export default function TestsPage() {
    const { upcomingTests, testHistory } = mockStudentData;
    
    return (
        <div>
            <PageHeader
                title="Student's Test Analytics"
                description="View upcoming tests and past performance."
            />
             <div className="space-y-6">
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
        </div>
    );
}
