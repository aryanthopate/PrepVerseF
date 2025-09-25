"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts';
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
import { ArrowUp, ArrowDown, Trash, Edit, Calendar as CalendarIcon, X as XIcon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { DateRange } from 'react-day-picker';
import { format } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

interface QuestionAnalyticsData {
  subjects: Subject[];
  chapters: Chapter[];
  logs: QuestionLog[];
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
  
  // Filters
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(undefined);
  const [subjectFilter, setSubjectFilter] = React.useState<string>('all');
  
  const fetchData = async () => {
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
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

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
    
    const originalLogs = data?.logs;
    setData(prevData => prevData ? ({ ...prevData, logs: prevData.logs.filter(l => l.id !== logId) }) : null);

    const { error } = await supabase.from('question_logs').delete().eq('id', logId);
    if (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete log.' });
      setData(prevData => prevData ? ({...prevData, logs: originalLogs || []}) : null); // Revert
    } else {
      toast({ title: 'Log Deleted' });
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

  const analytics = useMemo(() => {
    if (!data?.logs) return null;
    const logs = data.logs;

    const totalQuestions = logs.reduce((sum, log) => sum + log.total_questions, 0);
    const totalCorrect = logs.reduce((sum, log) => sum + log.correct_questions, 0);
    const totalIncorrect = totalQuestions - totalCorrect;
    const overallAccuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const questionsToday = logs.filter(log => new Date(log.created_at) >= today).reduce((sum, log) => sum + log.total_questions, 0);

    const solvedByDay = logs.reduce((acc, log) => {
        const date = new Date(log.created_at).toISOString().split('T')[0];
        if (!acc[date]) {
            acc[date] = 0;
        }
        acc[date] += log.total_questions;
        return acc;
    }, {} as Record<string, number>);

    const chartData = Object.entries(solvedByDay).map(([date, count]) => ({ date, count })).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    const bySubject = logs.reduce((acc, log) => {
      const chapterInfo = chapterMap.get(log.chapter_id);
      const subjectName = chapterInfo ? subjectMap.get(chapterInfo.subjectId) : 'Unknown';
      if (subjectName && subjectName !== 'Unknown') {
        if (!acc[subjectName]) acc[subjectName] = { total: 0, correct: 0 };
        acc[subjectName].total += log.total_questions;
        acc[subjectName].correct += log.correct_questions;
      }
      return acc;
    }, {} as Record<string, { total: number, correct: number }>);

    const byChapter = logs.reduce((acc, log) => {
      const chapterInfo = chapterMap.get(log.chapter_id);
      if (chapterInfo) {
        if (!acc[chapterInfo.name]) acc[chapterInfo.name] = 0;
        acc[chapterInfo.name] += log.total_questions;
      }
      return acc;
    }, {} as Record<string, number>);

    const topChapters = Object.entries(byChapter).sort(([, a], [, b]) => b - a).slice(0, 5);
    const topSubjectsChartData = Object.entries(bySubject).map(([name, data]) => ({
      name,
      total: data.total,
      accuracy: data.total > 0 ? (data.correct / data.total) * 100 : 0
    })).sort((a,b) => b.total - a.total);


    return { totalQuestions, totalCorrect, totalIncorrect, overallAccuracy, questionsToday, chartData, topSubjectsChartData, topChapters };
  }, [data?.logs, chapterMap, subjectMap]);


  if (loading) {
    return (
        <DashboardLayout userRole="student">
             <div className="space-y-4">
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

  return (
    <DashboardLayout userRole="student">
       <div className="grid gap-6">
        <div className="flex justify-between items-center">
            <h1 className="text-2xl font-semibold">Daily Question Log</h1>
            <LogQuestionsDialog 
                subjects={data.subjects} 
                chapters={data.chapters}
                onLogSaved={handleLogSaved}
                isOpen={isDialogOpen}
                setIsOpen={setIsDialogOpen}
                existingLog={editingLog}
                setEditingLog={setEditingLog}
            />
        </div>

        {data.logs.length === 0 ? (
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
                <Card>
                    <CardHeader><CardTitle>Total Questions Solved</CardTitle></CardHeader>
                    <CardContent><p className="text-3xl font-bold">{analytics?.totalQuestions.toLocaleString()}</p></CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle>Overall Accuracy</CardTitle></CardHeader>
                    <CardContent><p className="text-3xl font-bold">{analytics?.overallAccuracy.toFixed(1)}%</p></CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle>Questions Solved Today</CardTitle></CardHeader>
                    <CardContent><p className="text-3xl font-bold">{analytics?.questionsToday.toLocaleString()}</p></CardContent>
                </Card>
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
                        <CardTitle>Accuracy Breakdown</CardTitle>
                        <CardDescription>A quick look at your overall question accuracy.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[250px] w-full flex items-center justify-center">
                         <div className="grid grid-cols-2 items-center gap-4 w-full">
                            <ResponsiveContainer width="100%" height={150}>
                                <PieChart>
                                    <Pie 
                                        dataKey="value"
                                        data={[{name: 'Correct', value: analytics?.totalCorrect || 0}, {name: 'Incorrect', value: analytics?.totalIncorrect || 0}]}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={40}
                                        outerRadius={60}
                                        paddingAngle={5}
                                        fill="#8884d8"
                                        stroke="hsl(var(--background))"
                                        strokeWidth={3}
                                    >
                                    {[{name: 'Correct', value: analytics?.totalCorrect}, {name: 'Incorrect', value: analytics?.totalIncorrect}].map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}/>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="flex flex-col gap-2 text-sm">
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[0]}}></div>
                                    <div>
                                        <p className="font-semibold">Correct</p>
                                        <p className="text-muted-foreground">{analytics?.totalCorrect.toLocaleString()}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS[1]}}></div>
                                    <div>
                                        <p className="font-semibold">Incorrect</p>
                                        <p className="text-muted-foreground">{analytics?.totalIncorrect.toLocaleString()}</p>
                                    </div>
                                </div>
                            </div>
                         </div>
                    </CardContent>
                </Card>
                 <Card className="md:col-span-2 lg:col-span-2 xl:col-span-3">
                    <CardHeader>
                        <CardTitle>Subject Performance</CardTitle>
                        <CardDescription>Total questions solved and accuracy for each subject.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px] w-full">
                       <ResponsiveContainer>
                        <BarChart data={analytics?.topSubjectsChartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                          <YAxis type="category" dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} width={80} tickLine={false} axisLine={false}/>
                          <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} formatter={(value, name) => name === 'accuracy' ? `${(value as number).toFixed(1)}%` : value} />
                          <Legend />
                          <Bar dataKey="total" fill="hsl(var(--primary))" name="Total Questions" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                </Card>
                 <Card className="md:col-span-2 lg:col-span-2 xl:col-span-2">
                    <CardHeader>
                        <CardTitle>Top Chapters</CardTitle>
                        <CardDescription>Chapters where you've solved the most questions.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-[250px]">
                            <div className="space-y-4">
                                {analytics?.topChapters.map(([chapterName, count]) => (
                                    <div key={chapterName} className="flex justify-between items-center">
                                        <p className="text-sm font-medium">{chapterName}</p>
                                        <p className="text-sm text-muted-foreground">{count} Qs</p>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    </CardContent>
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
                                {data.subjects.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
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
      </div>
    </DashboardLayout>
  );
}
