"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PlusCircle } from "lucide-react";
import { DailyLog } from '@/lib/types';
import { Badge } from '@/components/ui/badge';

interface DailyLogsProps {
    initialLogs: DailyLog[];
}

export function DailyLogs({ initialLogs }: DailyLogsProps) {
    const [logs, setLogs] = useState(initialLogs);

    return (
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <CardTitle>Log History</CardTitle>
                     <Dialog>
                        <DialogTrigger asChild><Button><PlusCircle className="mr-2 h-4 w-4" /> Add New Log</Button></DialogTrigger>
                        <DialogContent>
                             <DialogHeader>
                                <DialogTitle>Add New Study Log</DialogTitle>
                            </DialogHeader>
                            {/* Form to add a new log */}
                        </DialogContent>
                    </Dialog>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Subject</TableHead>
                            <TableHead>Chapter</TableHead>
                            <TableHead className="text-center">Questions</TableHead>
                            <TableHead className="text-center">Time Spent</TableHead>
                            <TableHead>Notes</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {logs.map(log => (
                            <TableRow key={log.id}>
                                <TableCell className="font-medium">{log.date}</TableCell>
                                <TableCell>{log.subject}</TableCell>
                                <TableCell>{log.chapter}</TableCell>
                                <TableCell className="text-center"><Badge variant="outline">{log.questionsSolved}</Badge></TableCell>
                                <TableCell className="text-center"><Badge>{log.timeSpent} hrs</Badge></TableCell>
                                <TableCell className="text-sm text-muted-foreground">{log.notes}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}
