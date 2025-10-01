
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Plus, Minus, BookOpen, Trash, Edit, Calendar as CalendarIcon, X as XIcon } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Chapter, Subject } from '@/hooks/use-progress-data';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { DateRange } from 'react-day-picker';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface RevisionLog {
    id: number;
    user_id: string;
    chapter_id: number;
    created_at: string;
}

interface RevisionData {
    subjects: Subject[] | null;
    chapters: Chapter[] | null;
    logs: RevisionLog[] | null;
}

export default function RevisionLogPage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [data, setData] = useState<RevisionData | null>(null);
    const [loading, setLoading] = useState(true);

    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
    const [subjectFilter, setSubjectFilter] = useState<string>('all');
    const [accordionValue, setAccordionValue] = useState<string[]>([]);

    const fetchData = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        const { data, error } = await supabase.rpc('get_revision_data', { p_user_id: user.id });

        if (error) {
            console.error("Error fetching revision data:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch your revision data.' });
            setData(null);
        } else {
            setData(data);
        }
        setLoading(false);
    }, [user, toast]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [user, fetchData]);
    
    const chapterMap = useMemo(() => {
      if (!data?.chapters) return new Map<number, {name: string, subject_id: number}>();
      return new Map(data.chapters.map(c => [c.id, { name: c.name, subject_id: c.subject_id }]));
    }, [data?.chapters]);
  
    const subjectMap = useMemo(() => {
      if(!data?.subjects) return new Map<number, string>();
      return new Map(data.subjects.map(s => [s.id, s.name]));
    }, [data?.subjects]);


    const filteredLogs = useMemo(() => {
        if (!data?.logs) return [];

        let logs = data.logs;
        
        if (dateRange?.from) {
            logs = logs.filter(log => {
                const logDate = new Date(log.created_at);
                logDate.setHours(0,0,0,0);
                const fromDate = new Date(dateRange.from!);
                fromDate.setHours(0,0,0,0);
                
                if (dateRange.to) {
                    const toDate = new Date(dateRange.to);
                    toDate.setHours(0,0,0,0);
                    return logDate >= fromDate && logDate <= toDate;
                }
                return logDate.getTime() === fromDate.getTime();
            });
        }

        if(subjectFilter !== 'all') {
            const subjectId = Number(subjectFilter);
            logs = logs.filter(log => chapterMap.get(log.chapter_id)?.subject_id === subjectId);
        }
        
        return logs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }, [data?.logs, dateRange, subjectFilter, chapterMap]);
    
    const chapterRevisionCounts = useMemo(() => {
        if (!filteredLogs) return {};
        return filteredLogs.reduce((acc, log) => {
            acc[log.chapter_id] = (acc[log.chapter_id] || 0) + 1;
            return acc;
        }, {} as Record<number, number>);
    }, [filteredLogs]);
    
    const subjectRevisionTotals = useMemo(() => {
      if (!data?.subjects || !data.chapters) return {};
      return data.subjects.reduce((acc, subject) => {
          const subjectChapters = data.chapters.filter(c => c.subject_id === subject.id);
          const total = subjectChapters.reduce((sum, chapter) => sum + (chapterRevisionCounts[chapter.id] || 0), 0);
          acc[subject.id] = total;
          return acc;
      }, {} as Record<number, number>);
    }, [data?.subjects, data?.chapters, chapterRevisionCounts]);


    const handleUpdateRevision = async (chapterId: number, action: 'add' | 'delete') => {
        if (!user) return;
        
        const rpcName = action === 'add' ? 'add_revision_log' : 'delete_latest_revision_log';
        const { error } = await supabase.rpc(rpcName, {
            p_user_id: user.id,
            p_chapter_id: chapterId
        });

        if (error) {
            toast({ variant: 'destructive', title: 'Sync Error', description: `Failed to ${action} revision.` });
        }
        await fetchData();
    };

    if (loading) {
        return (
            <DashboardLayout userRole="student">
                <div className="grid gap-6">
                   <Skeleton className="h-24 w-full" />
                   <Skeleton className="h-48 w-full" />
                   <Skeleton className="h-64 w-full" />
                </div>
            </DashboardLayout>
        );
    }
    
    if (!data?.subjects || data.subjects.length === 0) {
        return (
            <DashboardLayout userRole="student">
                <Card>
                    <CardHeader>
                        <CardTitle>Revision Log</CardTitle>
                        <CardDescription>Track the number of times you've revised each chapter.</CardDescription>
                    </CardHeader>
                    <CardContent className="text-center text-muted-foreground py-16">
                        <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
                        <p className="mt-4">No subjects or chapters found.</p>
                        <p>Please set up your subjects and chapters in the "Progress Grid" page first.</p>
                    </CardContent>
                </Card>
            </DashboardLayout>
        )
    }

    return (
        <DashboardLayout userRole="student">
            <div className="grid gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Revision Log</CardTitle>
                        <CardDescription>Track the number of times you've revised each chapter to ensure strong retention.</CardDescription>
                    </CardHeader>
                </Card>

                <Accordion type="multiple" value={accordionValue} onValueChange={setAccordionValue} className="w-full space-y-4">
                    {data.subjects.map(subject => (
                        <AccordionItem value={`subject-${subject.id}`} key={subject.id} className="border-b-0">
                           <Card>
                             <AccordionTrigger className="flex justify-between items-center w-full p-6 hover:bg-muted/50 hover:no-underline rounded-lg [&[data-state=open]]:rounded-b-none">
                                    <div className="text-left">
                                        <h3 className="text-lg font-semibold">{subject.name}</h3>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-2xl font-bold">{subjectRevisionTotals[subject.id] || 0}</p>
                                        <p className="text-xs text-muted-foreground">Total Revisions</p>
                                    </div>
                            </AccordionTrigger>
                            <AccordionContent>
                                <div className="border-t p-2">
                                    {(data.chapters || []).filter(c => c.subject_id === subject.id).length > 0 ? (
                                        (data.chapters || []).filter(c => c.subject_id === subject.id).map(chapter => (
                                            <div key={chapter.id} className="flex items-center justify-between p-4 border-b last:border-b-0">
                                                <p className="font-medium">{chapter.name}</p>
                                                <div className="flex items-center gap-2">
                                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleUpdateRevision(chapter.id, 'delete')} disabled={(chapterRevisionCounts[chapter.id] || 0) === 0}>
                                                        <Minus className="h-4 w-4" />
                                                    </Button>
                                                    <span className="text-lg font-bold w-8 text-center">{chapterRevisionCounts[chapter.id] || 0}</span>
                                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleUpdateRevision(chapter.id, 'add')}>
                                                        <Plus className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="p-4 text-center text-sm text-muted-foreground">No chapters found for this subject.</p>
                                    )}
                                </div>
                            </AccordionContent>
                           </Card>
                        </AccordionItem>
                    ))}
                </Accordion>

                <Card>
                    <CardHeader>
                        <div className='flex flex-wrap items-center justify-between gap-4'>
                            <div>
                                <CardTitle>Revision History</CardTitle>
                                <CardDescription>A detailed log of all your revision sessions.</CardDescription>
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                        id="date"
                                        variant={"outline"}
                                        className={cn(
                                            "w-[240px] justify-start text-left font-normal",
                                            !dateRange && "text-muted-foreground"
                                        )}
                                        >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {dateRange?.from ? (
                                            dateRange.to ? (
                                            <>
                                                {format(dateRange.from, "LLL dd, y")} -{" "}
                                                {format(dateRange.to, "LLL dd, y")}
                                            </>
                                            ) : (
                                            format(dateRange.from, "LLL dd, y")
                                            )
                                        ) : (
                                            <span>Filter by date</span>
                                        )}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="end">
                                        <Calendar
                                        initialFocus
                                        mode="range"
                                        defaultMonth={dateRange?.from}
                                        selected={dateRange}
                                        onSelect={setDateRange}
                                        numberOfMonths={2}
                                        />
                                    </PopoverContent>
                                </Popover>
                                <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                                    <SelectTrigger className="w-[180px]">
                                        <SelectValue placeholder="Filter by subject" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Subjects</SelectItem>
                                        {(data.subjects || []).map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                {(dateRange || subjectFilter !== 'all') && (
                                    <Button variant="ghost" size="sm" onClick={() => { setDateRange(undefined); setSubjectFilter('all'); }}>
                                    Reset
                                    <XIcon className="ml-2 h-4 w-4" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Date</TableHead>
                                        <TableHead>Subject</TableHead>
                                        <TableHead>Chapter</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredLogs.length > 0 ? filteredLogs.map(log => {
                                        const chapter = chapterMap.get(log.chapter_id);
                                        const subject = chapter ? subjectMap.get(chapter.subject_id) : 'Unknown';
                                        return (
                                            <TableRow key={log.id}>
                                                <TableCell>{new Date(log.created_at).toLocaleDateString()}</TableCell>
                                                <TableCell>{subject}</TableCell>
                                                <TableCell>{chapter?.name || 'Unknown Chapter'}</TableCell>
                                            </TableRow>
                                        )
                                    }) : (
                                        <TableRow>
                                            <TableCell colSpan={3} className="h-24 text-center">
                                                No revision history found for the selected filters.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </DashboardLayout>
    );
}
