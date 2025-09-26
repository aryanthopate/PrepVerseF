
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { LogQuestionsDialog, QuestionLog } from '@/components/log-questions-dialog';
import { Chapter, Subject } from '@/hooks/use-progress-data';
import { useToast } from '@/hooks/use-toast';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowUp, ArrowDown, Trash, Edit, Calendar as CalendarIcon, X as XIcon, Minus, Plus } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { DateRange } from 'react-day-picker';
import { format, startOfDay, endOfDay, isEqual, startOfToday } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { TestCategory, TestResult } from '@/app/student/tests/page';


interface QuestionAnalyticsData {
  subjects: Subject[] | null;
  chapters: Chapter[] | null;
  logs: QuestionLog[] | null;
  categories: TestCategory[] | null;
  tests: TestResult[] | null;
}

const COLORS = ['hsl(var(--primary))', 'hsl(var(--destructive))'];
const ITEMS_PER_PAGE = 10;

export default function QuestionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<QuestionAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<QuestionLog | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: keyof QuestionLog; direction: 'asc' | 'desc' } | null>({ key: 'created_at', direction: 'desc' });
  const [currentPage, setCurrentPage] = useState(1);
  const [accordionState, setAccordionState] = useState<string[]>([]);
  const [totalBreakdownAccordionState, setTotalBreakdownAccordionState] = useState<string[]>([]);
  const [dailyBreakdownAccordionState, setDailyBreakdownAccordionState] = useState<string[]>([]);
  
  // Filters
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(undefined);
  const [subjectFilter, setSubjectFilter] = React.useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());


  // Accuracy Filter State
  const [accuracyFilter, setAccuracyFilter] = useState<'overall' | 'subject' | 'chapter' | 'category'>('overall');
  const [accuracySubjectId, setAccuracySubjectId] = useState<string>('all');
  const [accuracyChapterId, setAccuracyChapterId] = useState<string>('all');
  const [accuracyCategoryId, setAccuracyCategoryId] = useState<string>('all');
  const [accuracyTestId, setAccuracyTestId] = useState<string>('all');
  
  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase.rpc('get_question_analytics_data', { p_user_id: user.id });
    if (error) {
      console.error("Error fetching question analytics:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch question data.' });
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

  const handleLogSaved = () => {
    fetchData();
    setEditingLog(null);
  }
  
  const handleEdit = (log: QuestionLog) => {
    setEditingLog(log);
    setIsDialogOpen(true);
  };

  const handleDelete = async (logId: number) => {
    if(!confirm('Are you sure you want to delete this log?')) return;
    
    const { error } = await supabase.from('question_logs').delete().eq('id', logId);

    if (error) {
      toast({ variant: 'destructive', title: 'Error', description: `Failed to delete log. ${error.message}` });
    } else {
      toast({ title: 'Log Deleted' });
      fetchData(); // Refetch data on success
    }
  };
  
  const chapterMap = useMemo(() => {
    if (!data?.chapters) return new Map<number, {name: string, subjectId: number}>();
    return new Map(data.chapters.map(c => [c.id, { name: c.name, subjectId: c.subject_id }]));
  }, [data?.chapters]);

  const subjectMap = useMemo(() => {
    if(!data?.subjects) return new Map<number, string>();
    return new Map(data.subjects.map(s => [s.id, s.name]));
  }, [data?.subjects]);


  const filteredLogs = useMemo(() => {
    let logs = data?.logs || [];
    
    // Date Range Filter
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

    // Subject Filter
    if(subjectFilter !== 'all' && data?.subjects) {
      const subjectId = Number(subjectFilter);
      logs = logs.filter(log => {
        const chapterInfo = chapterMap.get(log.chapter_id);
        return chapterInfo?.subjectId === subjectId;
      });
    }
    
    return logs;
  }, [data?.logs, dateRange, subjectFilter, chapterMap, data?.subjects]);


  const sortedLogs = useMemo(() => {
    const sortableLogs = [...filteredLogs];
    if (sortConfig !== null) {
      sortableLogs.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableLogs;
  }, [filteredLogs, sortConfig]);

  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return sortedLogs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [sortedLogs, currentPage]);

  const totalPages = Math.ceil(sortedLogs.length / ITEMS_PER_PAGE);

  const requestSort = (key: keyof QuestionLog) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
    setCurrentPage(1);
  };

  const getSortIcon = (key: keyof QuestionLog) => {
    if (!sortConfig || sortConfig.key !== key) {
      return null;
    }
    return sortConfig.direction === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />;
  };

  const accuracyAnalytics = useMemo(() => {
    let relevantLogs: QuestionLog[] = data?.logs || [];
    let relevantTests: TestResult[] = data?.tests || [];
    let title = "Overall Accuracy";

    if (accuracyFilter === 'subject' && accuracySubjectId !== 'all') {
      const subjectId = Number(accuracySubjectId);
      relevantLogs = relevantLogs.filter(log => chapterMap.get(log.chapter_id)?.subjectId === subjectId);
      title = `Accuracy for ${subjectMap.get(subjectId)}`;
    } else if (accuracyFilter === 'chapter' && accuracyChapterId !== 'all') {
      const chapterId = Number(accuracyChapterId);
      relevantLogs = relevantLogs.filter(log => log.chapter_id === chapterId);
      title = `Accuracy for ${chapterMap.get(chapterId)?.name}`;
    } else if (accuracyFilter === 'category') {
        if (accuracyCategoryId === 'all') {
             title = "Accuracy for All Categories";
        } else {
            const categoryId = Number(accuracyCategoryId);
            const category = (data?.categories || []).find(c => c.id === categoryId);
            title = `Accuracy for ${category?.name || 'Category'}`;
            relevantTests = relevantTests.filter(t => t.category_id === categoryId);
        }

        if (accuracyTestId !== 'all') {
            const testId = Number(accuracyTestId);
            const test = (data?.tests || []).find(t => t.id === testId);
            title = `Accuracy for ${test?.name || 'Test'}`;
            relevantTests = relevantTests.filter(t => t.id === testId);
        }
        
        const totalCorrect = relevantTests.reduce((sum, test) => sum + (test.correct_questions || 0), 0);
        const totalIncorrect = relevantTests.reduce((sum, test) => sum + (test.incorrect_questions || 0), 0);
        const totalAttempted = totalCorrect + totalIncorrect;
        const accuracyPercentage = totalAttempted > 0 ? (totalCorrect / totalAttempted) * 100 : 0;
        
        return { title, totalCorrect, totalIncorrect, accuracyPercentage };
    }

    const totalCorrect = relevantLogs.reduce((sum, log) => sum + log.correct_questions, 0);
    const totalIncorrect = relevantLogs.reduce((sum, log) => sum + log.incorrect_questions, 0);
    const totalQuestions = totalCorrect + totalIncorrect;
    const accuracyPercentage = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
    
    return { title, totalCorrect, totalIncorrect, accuracyPercentage };

  }, [data, accuracyFilter, accuracySubjectId, accuracyChapterId, accuracyCategoryId, accuracyTestId, chapterMap, subjectMap]);

  const dailyStats = useMemo(() => {
    const logsForDay = (data?.logs || []).filter(log => 
        isEqual(startOfDay(new Date(log.created_at)), startOfDay(selectedDate))
    );

    const total = logsForDay.reduce((sum, log) => sum + log.total_questions, 0);
    const correct = logsForDay.reduce((sum, log) => sum + log.correct_questions, 0);
    const incorrect = logsForDay.reduce((sum, log) => sum + log.incorrect_questions, 0);
    const accuracy = total > 0 ? (correct / total) * 100 : 0;

    const breakdown = logsForDay.reduce((acc, log) => {
      const chapter = chapterMap.get(log.chapter_id);
      if (!chapter) return acc;
      
      const subject = subjectMap.get(chapter.subjectId);
      if (!subject) return acc;

      if (!acc[subject]) {
        acc[subject] = { total: 0, chapters: {} };
      }
      
      acc[subject].total += log.total_questions;

      if (!acc[subject].chapters[chapter.name]) {
        acc[subject].chapters[chapter.name] = { total: 0, correct: 0, incorrect: 0 };
      }

      acc[subject].chapters[chapter.name].total += log.total_questions;
      acc[subject].chapters[chapter.name].correct += log.correct_questions;
      acc[subject].chapters[chapter.name].incorrect += log.incorrect_questions;
      
      return acc;
    }, {} as Record<string, { total: number, chapters: Record<string, { total: number, correct: number, incorrect: number }>}>);
    
    return { total, correct, incorrect, accuracy, breakdown };
  }, [data?.logs, selectedDate, chapterMap, subjectMap]);
  
  const totalBreakdown = useMemo(() => {
    if (!data) return {};
    
    return (data.subjects || []).reduce((acc, subject) => {
        const subjectChapters = (data.chapters || []).filter(c => c.subject_id === subject.id);
        
        const chaptersData = subjectChapters.map(chapter => {
            const chapterLogs = (data.logs || []).filter(l => l.chapter_id === chapter.id);
            return {
                id: chapter.id,
                name: chapter.name,
                total: chapterLogs.reduce((s, l) => s + l.total_questions, 0),
                correct: chapterLogs.reduce((s, l) => s + l.correct_questions, 0),
                incorrect: chapterLogs.reduce((s, l) => s + l.incorrect_questions, 0),
            };
        }).filter(c => c.total > 0);

        if (chaptersData.length > 0) {
            acc[subject.name] = {
                id: subject.id,
                total: chaptersData.reduce((s, c) => s + c.total, 0),
                chapters: chaptersData,
            };
        }

        return acc;
    }, {} as Record<string, { id: number; total: number; chapters: { id:number; name: string; total: number; correct: number; incorrect: number; }[] }>);
  }, [data]);


  const analytics = useMemo(() => {
    if (!data) return null;
    const { logs, subjects, chapters } = data;

    const totalQuestions = (logs || []).reduce((sum, log) => sum + log.total_questions, 0);
    
    const solvedByDay = (logs || []).reduce((acc, log) => {
        const date = new Date(log.created_at).toISOString().split('T')[0];
        if (!acc[date]) {
            acc[date] = 0;
        }
        acc[date] += log.total_questions;
        return acc;
    }, {} as Record<string, number>);

    const chartData = Object.entries(solvedByDay).map(([date, count]) => ({ date, count })).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    const bySubject = (subjects || []).map(subject => {
        const subjectChapters = (chapters || []).filter(c => c.subject_id === subject.id);
        const chapterIds = subjectChapters.map(c => c.id);
        const subjectLogs = (logs || []).filter(log => chapterIds.includes(log.chapter_id));
        const total = subjectLogs.reduce((sum, log) => sum + log.total_questions, 0);
        const correct = subjectLogs.reduce((sum, log) => sum + log.correct_questions, 0);

        const chaptersWithCounts = subjectChapters.map(chapter => {
             const chapterLogs = subjectLogs.filter(log => log.chapter_id === chapter.id);
             const count = chapterLogs.reduce((sum, log) => sum + log.total_questions, 0);
             return { id: chapter.id, name: chapter.name, count };
        }).sort((a, b) => b.count - a.count);

        return {
            id: subject.id,
            name: subject.name,
            total,
            accuracy: total > 0 ? (correct / total) * 100 : 0,
            chapters: chaptersWithCounts
        };
    }).sort((a, b) => b.total - a.total);


    const allChaptersWithCounts = (chapters || []).map(chapter => {
      const count = (logs || []).filter(log => log.chapter_id === chapter.id).reduce((sum, log) => sum + log.total_questions, 0);
      return { name: chapter.name, count };
    });

    const topChapters = allChaptersWithCounts.sort((a,b) => b.count - a.count).slice(0, 5);
    

    return { totalQuestions, chartData, bySubject, topChapters };
  }, [data]);


  if (loading) {
    return (
        <DashboardLayout userRole="student">
             <div className="space-y-4 mt-4">
                <Skeleton className="h-10 w-48" />
                <div className="grid gap-4 md:grid-cols-3">
                    <Skeleton className="h-28" />
                    <Skeleton className="h-28" />
                    <Skeleton className="h-28" />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                    <Skeleton className="h-64" />
                    <Skeleton className="h-64" />
                </div>
                <Skeleton className="h-96" />
            </div>
        </DashboardLayout>
    )
  }
  
  if (!data) {
     return <DashboardLayout userRole="student"><p>Could not load data.</p></DashboardLayout>
  }

  const accuracyChapters = (data.chapters || []).filter(c => String(c.subject_id) === accuracySubjectId);
  const accuracyTests = (data.tests || []).filter(t => String(t.category_id) === accuracyCategoryId);

  return (
    <DashboardLayout userRole="student">
       <Card className="mt-4">
        <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-3xl font-bold tracking-tight">Daily Question Log</CardTitle>
              <CardDescription>Track and analyze your question-solving habits to improve your performance.</CardDescription>
            </div>
            <LogQuestionsDialog 
                subjects={data.subjects || []} 
                chapters={data.chapters || []}
                onLogSaved={handleLogSaved}
                isOpen={isDialogOpen}
                setIsOpen={setIsDialogOpen}
                existingLog={editingLog}
                setEditingLog={setEditingLog}
            />
        </CardHeader>
        <CardContent className="grid gap-6">
        {(data.logs || []).length === 0 ? (
            <Card>
                <CardHeader>
                    <CardTitle>Log your daily progress</CardTitle>
                    <CardDescription>Track the number of questions you attempt each day to see your consistency.</CardDescription>
                </CardHeader>
                <CardContent className="text-center text-muted-foreground py-12">
                    <p>No questions logged yet.</p>
                    <p>Click "Log New Entry" to get started.</p>
                </CardContent>
            </Card>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-3">
                <Dialog>
                    <DialogTrigger asChild>
                         <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
                            <CardHeader><CardTitle className="text-base">Total Questions Solved</CardTitle><CardDescription>Your entire question-solving history.</CardDescription></CardHeader>
                            <CardContent><p className="text-3xl font-bold">{(analytics?.totalQuestions || 0).toLocaleString()}</p></CardContent>
                        </Card>
                    </DialogTrigger>
                     <DialogContent className="max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>Total Questions Breakdown</DialogTitle>
                            <DialogDescription>A complete history of all questions you've logged.</DialogDescription>
                        </DialogHeader>
                        <div className="flex justify-end -mb-4">
                            {Object.keys(totalBreakdown).length > 0 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                        setTotalBreakdownAccordionState(
                                            totalBreakdownAccordionState.length > 0
                                                ? []
                                                : Object.values(totalBreakdown).map(v => `total-subject-${v.id}`)
                                        )
                                    }
                                >
                                    {totalBreakdownAccordionState.length > 0 ? "Collapse All" : "Expand All"}
                                </Button>
                            )}
                         </div>
                        <ScrollArea className="max-h-[60vh]">
                          <div className="py-4 pr-6">
                            {Object.keys(totalBreakdown).length > 0 ? (
                                <Accordion type="multiple" value={totalBreakdownAccordionState} onValueChange={setTotalBreakdownAccordionState} className="w-full space-y-2">
                                {Object.entries(totalBreakdown).map(([subject, details]) => (
                                    <AccordionItem value={`total-subject-${details.id}`} key={`total-subject-${details.id}`} className="border-b-0">
                                      <div className="p-4 rounded-lg bg-muted/30">
                                        <AccordionTrigger className="p-0 hover:no-underline">
                                            <div className="flex justify-between w-full">
                                                <span className='font-bold'>{subject}</span>
                                                <span className="text-muted-foreground">{details.total} Questions</span>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent className="pt-4">
                                            <div className="space-y-2 pl-4 border-l-2">
                                            {details.chapters.map((stats, index) => (
                                                <div key={index} className="p-2 rounded-md bg-background">
                                                    <p className='font-semibold'>{stats.name}</p>
                                                    <div className="text-xs text-muted-foreground grid grid-cols-3 gap-1 mt-1">
                                                        <span>Total: {stats.total}</span>
                                                        <span className="text-green-500">Correct: {stats.correct}</span>
                                                        <span className="text-red-500">Incorrect: {stats.incorrect}</span>
                                                    </div>
                                                </div>
                                            ))}
                                            </div>
                                        </AccordionContent>
                                      </div>
                                    </AccordionItem>
                                ))}
                                </Accordion>
                            ) : (
                                <div className='text-center text-muted-foreground py-10'>
                                    <p>No questions have been logged yet.</p>
                                </div>
                            )}
                          </div>
                        </ScrollArea>
                    </DialogContent>
                </Dialog>
                 <Card>
                    <CardHeader><CardTitle className="text-base">Overall Accuracy</CardTitle><CardDescription>Your accuracy across all subjects.</CardDescription></CardHeader>
                    <CardContent><p className="text-3xl font-bold">{accuracyAnalytics.accuracyPercentage.toFixed(1)}%</p></CardContent>
                </Card>
                <Dialog>
                    <DialogTrigger asChild>
                        <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
                            <CardHeader className="flex flex-row items-start justify-between">
                                <div>
                                    <CardTitle className="text-base">Daily Stats</CardTitle>
                                    <CardDescription>
                                        {isEqual(startOfDay(selectedDate), startOfToday()) ? 'Your performance today.' : `Stats for ${format(selectedDate, 'PPP')}.`}
                                    </CardDescription>
                                </div>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={(e) => e.stopPropagation()}>
                                            <CalendarIcon className="h-4 w-4" />
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="end" onClick={(e) => e.stopPropagation()}>
                                    <Calendar
                                        mode="single"
                                        selected={selectedDate}
                                        onSelect={(date) => date && setSelectedDate(date)}
                                        initialFocus
                                        disabled={(date) => date > new Date() || date < new Date("1900-01-01")}
                                    />
                                    </PopoverContent>
                                </Popover>
                            </CardHeader>
                            <CardContent>
                            <p className="text-3xl font-bold mb-2">{dailyStats.total.toLocaleString()} <span className="text-sm font-normal text-muted-foreground">Questions</span></p>
                            <div className="text-xs text-muted-foreground grid grid-cols-3 gap-1">
                                <span>{dailyStats.accuracy.toFixed(1)}% Acc</span>
                                <span className="text-green-500">{dailyStats.correct} Correct</span>
                                <span className="text-red-500">{dailyStats.incorrect} Incorrect</span>
                            </div>
                            </CardContent>
                        </Card>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>Daily Breakdown: {format(selectedDate, 'PPP')}</DialogTitle>
                            <DialogDescription>A detailed summary of questions solved on this day.</DialogDescription>
                        </DialogHeader>
                         <div className="flex justify-end -mb-4">
                            {Object.keys(dailyStats.breakdown).length > 0 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                        setDailyBreakdownAccordionState(
                                            dailyBreakdownAccordionState.length > 0
                                                ? []
                                                : Object.keys(dailyStats.breakdown)
                                        )
                                    }
                                >
                                    {dailyBreakdownAccordionState.length > 0 ? "Collapse All" : "Expand All"}
                                </Button>
                            )}
                        </div>
                        <ScrollArea className="max-h-[60vh]">
                          <div className="py-4 pr-6">
                            {Object.keys(dailyStats.breakdown).length > 0 ? (
                                <Accordion type="multiple" value={dailyBreakdownAccordionState} onValueChange={setDailyBreakdownAccordionState} className="w-full space-y-2">
                                {Object.entries(dailyStats.breakdown).map(([subject, details]) => (
                                    <AccordionItem value={subject} key={subject} className="border-b-0">
                                      <div className="p-4 rounded-lg bg-muted/30">
                                        <AccordionTrigger className="p-0 hover:no-underline font-bold">{subject} ({details.total} Qs)</AccordionTrigger>
                                        <AccordionContent className="pt-4">
                                            <div className="space-y-2 pl-4 border-l-2">
                                            {Object.entries(details.chapters).map(([chapter, stats]) => (
                                                <div key={chapter} className="p-2 rounded-md bg-background">
                                                    <p className='font-semibold'>{chapter}</p>
                                                    <div className="text-xs text-muted-foreground grid grid-cols-3 gap-1 mt-1">
                                                        <span>Total: {stats.total}</span>
                                                        <span className="text-green-500">Correct: {stats.correct}</span>
                                                        <span className="text-red-500">Incorrect: {stats.incorrect}</span>
                                                    </div>
                                                </div>
                                            ))}
                                            </div>
                                        </AccordionContent>
                                      </div>
                                    </AccordionItem>
                                ))}
                                </Accordion>
                            ) : (
                                <div className='text-center text-muted-foreground py-10'>
                                    <p>No questions were logged on this day.</p>
                                </div>
                            )}
                          </div>
                        </ScrollArea>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-5">
                <Card className="xl:col-span-3">
                    <CardHeader>
                        <CardTitle>Questions Over Time</CardTitle>
                        <CardDescription>This chart shows the total number of questions you've solved each day.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[250px] w-full">
                        <ResponsiveContainer>
                            <AreaChart data={analytics?.chartData}>
                                <defs>
                                    <linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}/>
                                <Area type="monotone" dataKey="count" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorUv)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                 <Card className="xl:col-span-2">
                    <CardHeader>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex-1">
                          <CardTitle>Accuracy Breakdown</CardTitle>
                          <CardDescription>A quick look at your accuracy.</CardDescription>
                        </div>
                        <Select value={accuracyFilter} onValueChange={(val) => {setAccuracyFilter(val as any); setAccuracySubjectId('all'); setAccuracyChapterId('all'); setAccuracyCategoryId('all'); setAccuracyTestId('all'); }}>
                            <SelectTrigger className="w-auto text-xs h-8"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="overall">Overall</SelectItem>
                                <SelectItem value="subject">By Subject</SelectItem>
                                <SelectItem value="chapter">By Chapter</SelectItem>
                                <SelectItem value="category">By Category</SelectItem>
                            </SelectContent>
                        </Select>
                      </div>
                    </CardHeader>
                    <CardContent className="h-[250px] w-full">
                        {accuracyFilter === 'subject' && (
                            <Select value={accuracySubjectId} onValueChange={setAccuracySubjectId}>
                                <SelectTrigger className="w-full text-xs h-8 mb-2"><SelectValue placeholder="Select Subject" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Subjects</SelectItem>
                                    {(data.subjects || []).map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        )}
                          {accuracyFilter === 'chapter' && (
                            <div className="flex gap-2 mb-2">
                              <Select value={accuracySubjectId} onValueChange={(val) => {setAccuracySubjectId(val); setAccuracyChapterId('all');}}>
                                <SelectTrigger className="w-full text-xs h-8"><SelectValue placeholder="Select Subject" /></SelectTrigger>
                                <SelectContent>
                                    {(data.subjects || []).map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                                </SelectContent>
                              </Select>
                              <Select value={accuracyChapterId} onValueChange={setAccuracyChapterId} disabled={accuracySubjectId === 'all'}>
                                <SelectTrigger className="w-full text-xs h-8"><SelectValue placeholder="Select Chapter" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Chapters</SelectItem>
                                    {accuracyChapters.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            </div>
                        )}
                        {accuracyFilter === 'category' && (
                             <div className="flex gap-2 mb-2">
                                <Select value={accuracyCategoryId} onValueChange={(val) => {setAccuracyCategoryId(val); setAccuracyTestId('all');}}>
                                    <SelectTrigger className="w-full text-xs h-8"><SelectValue placeholder="Select Category" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Categories</SelectItem>
                                        {(data.categories || []).map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <Select value={accuracyTestId} onValueChange={setAccuracyTestId} disabled={accuracyCategoryId === 'all'}>
                                    <SelectTrigger className="w-full text-xs h-8"><SelectValue placeholder="Select Test" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Tests in Category</SelectItem>
                                        {accuracyTests.map(t => <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                         <div className="grid grid-cols-2 items-center gap-4 w-full h-[150px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie 
                                        dataKey="value"
                                        data={[{name: 'Correct', value: accuracyAnalytics.totalCorrect}, {name: 'Incorrect', value: accuracyAnalytics.totalIncorrect}]}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius="60%"
                                        outerRadius="80%"
                                        paddingAngle={5}
                                        fill="#8884d8"
                                        stroke="hsl(var(--background))"
                                        strokeWidth={3}
                                    >
                                    {[{name: 'Correct', value: accuracyAnalytics.totalCorrect}, {name: 'Incorrect', value: accuracyAnalytics.totalIncorrect}].map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}/>
                                    <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-2xl font-bold fill-foreground">
                                        {accuracyAnalytics.accuracyPercentage.toFixed(1)}%
                                    </text>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="flex flex-col gap-2 text-sm">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[0]}}></div>
                                    <div>
                                        <p className="font-semibold">Correct</p>
                                        <p className="text-muted-foreground">{accuracyAnalytics.totalCorrect.toLocaleString()}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[1]}}></div>
                                    <div>
                                        <p className="font-semibold">Incorrect</p>
                                        <p className="text-muted-foreground">{accuracyAnalytics.totalIncorrect.toLocaleString()}</p>
                                    </div>
                                </div>
                            </div>
                         </div>
                    </CardContent>
                </Card>
                <Card className="md:col-span-2 lg:col-span-2 xl:col-span-5">
                   <Tabs defaultValue="subject" className="w-full">
                    <CardHeader>
                        <div className="flex flex-wrap justify-between items-center gap-2">
                          <div>
                            <CardTitle>Question Breakdown</CardTitle>
                            <CardDescription>Explore your question-solving habits by subject and chapter.</CardDescription>
                          </div>
                          <TabsList className="grid w-full max-w-[200px] grid-cols-2">
                            <TabsTrigger value="subject">By Subject</TabsTrigger>
                            <TabsTrigger value="chapter">Top 5</TabsTrigger>
                          </TabsList>
                        </div>
                    </CardHeader>
                    <CardContent>
                       <TabsContent value="subject">
                         <div className="h-48 pr-6">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart layout="vertical" data={analytics?.bySubject.slice().reverse()} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                                    <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis type="category" dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} width={80} />
                                    <Tooltip
                                        cursor={{ fill: 'hsl(var(--accent))' }}
                                        contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                                    />
                                    <Bar dataKey="total" fill="hsl(var(--primary))" barSize={15} radius={[0, 4, 4, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                         <Separator className="mb-4" />
                         <div className="flex justify-end mt-2 -mb-2">
                            {accordionState.length > 0 && 
                                <Button variant="ghost" size="sm" onClick={() => setAccordionState([])}>Collapse All</Button>
                            }
                         </div>
                         <ScrollArea className="max-h-96">
                            <Accordion type="multiple" value={accordionState} onValueChange={setAccordionState} className="w-full pr-6 space-y-1">
                              {(analytics?.bySubject || []).map(subject => (
                                <AccordionItem value={`subject-${subject.id}`} key={subject.id} className="border-b-0 rounded-lg bg-muted/30 px-4">
                                  <AccordionTrigger className="text-base font-medium hover:no-underline py-3">
                                    <div className="flex items-center gap-4">
                                      {accordionState.includes(`subject-${subject.id}`) ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                                      <span>{subject.name}</span>
                                    </div>
                                    <span className="text-lg font-semibold">{subject.total.toLocaleString()} Qs</span>
                                  </AccordionTrigger>
                                  <AccordionContent className="pb-2">
                                    <div className="pl-8 pr-4 py-2 space-y-2 border-l ml-[7px]">
                                      {subject.chapters.map(chapter => (
                                        <div key={chapter.id} className="flex justify-between items-center text-sm">
                                          <span className="text-muted-foreground">{chapter.name}</span>
                                          <span className="font-medium">{chapter.count.toLocaleString()} Qs</span>
                                        </div>
                                      ))}
                                       {subject.chapters.length === 0 && <p className="text-sm text-muted-foreground">No questions logged for chapters in this subject yet.</p>}
                                    </div>
                                  </AccordionContent>
                                </AccordionItem>
                              ))}
                            </Accordion>
                         </ScrollArea>
                       </TabsContent>
                       <TabsContent value="chapter">
                         <div className="space-y-2">
                            {(analytics?.topChapters || []).map(({name, count}, index) => (
                                <div key={name} className="flex justify-between items-center p-3 rounded-md hover:bg-muted/50">
                                    <div className="flex items-center gap-4">
                                        <span className="text-muted-foreground font-mono text-sm w-6 text-center">{index + 1}.</span>
                                        <p className="text-sm font-medium">{name}</p>
                                    </div>
                                    <p className="text-sm font-semibold">{count.toLocaleString()} Qs</p>
                                </div>
                            ))}
                        </div>
                       </TabsContent>
                    </CardContent>
                   </Tabs>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <div className='flex flex-wrap items-center justify-between gap-4'>
                      <div>
                        <CardTitle>Log History</CardTitle>
                        <CardDescription>A detailed list of all your question-solving sessions.</CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                id="date"
                                variant={"outline"}
                                className={cn(
                                    "w-[260px] justify-start text-left font-normal",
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
                                    <span>Pick a date range</span>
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
                           <Button variant="ghost" onClick={() => { setDateRange(undefined); setSubjectFilter('all'); }}>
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
                                    <TableHead className="cursor-pointer" onClick={() => requestSort('created_at')}>
                                      <div className='flex items-center gap-1'>Date {getSortIcon('created_at')}</div>
                                    </TableHead>
                                    <TableHead>Subject</TableHead>
                                    <TableHead>Chapter</TableHead>
                                    <TableHead className="text-right cursor-pointer" onClick={() => requestSort('total_questions')}>
                                      <div className='flex items-center justify-end gap-1'>Total {getSortIcon('total_questions')}</div>
                                    </TableHead>
                                    <TableHead className="text-right cursor-pointer" onClick={() => requestSort('correct_questions')}>
                                      <div className='flex items-center justify-end gap-1'>Correct {getSortIcon('correct_questions')}</div>
                                    </TableHead>
                                    <TableHead className="text-right cursor-pointer" onClick={() => requestSort('incorrect_questions')}>
                                      <div className='flex items-center justify-end gap-1'>Incorrect {getSortIcon('incorrect_questions')}</div>
                                    </TableHead>
                                    <TableHead className="text-right">Accuracy</TableHead>
                                    <TableHead className="w-24">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {paginatedLogs.map(log => {
                                  const chapterInfo = chapterMap.get(log.chapter_id);
                                  const subjectName = chapterInfo ? subjectMap.get(chapterInfo.subjectId) : 'Unknown';

                                  return (
                                    <TableRow key={log.id}>
                                        <TableCell>{new Date(log.created_at).toLocaleDateString()}</TableCell>
                                        <TableCell>{subjectName}</TableCell>
                                        <TableCell>{chapterInfo?.name || 'Unknown Chapter'}</TableCell>
                                        <TableCell className="text-right">{log.total_questions}</TableCell>
                                        <TableCell className="text-right text-green-500">{log.correct_questions}</TableCell>
                                        <TableCell className="text-right text-red-500">{log.incorrect_questions}</TableCell>
                                        <TableCell className="text-right">{log.total_questions > 0 ? ((log.correct_questions / log.total_questions) * 100).toFixed(1) : 0}%</TableCell>
                                        <TableCell>
                                            <div className="flex items-center justify-end gap-1">
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(log)}><Edit className="h-4 w-4" /></Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(log.id)}><Trash className="h-4 w-4" /></Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                  )
                                })}
                            </TableBody>
                        </Table>
                         {paginatedLogs.length === 0 && (
                            <div className="text-center text-muted-foreground p-8">
                                <p>No logs found for the selected filters.</p>
                            </div>
                        )}
                    </div>
                    {totalPages > 1 && (
                      <div className="flex items-center justify-end space-x-2 py-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </Button>
                        <span className='text-sm text-muted-foreground'>Page {currentPage} of {totalPages}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    )}
                </CardContent>
            </Card>
          </>
        )}
      </CardContent>
    </Card>
    </DashboardLayout>
  );
}

    