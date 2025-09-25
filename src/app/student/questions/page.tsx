"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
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
import { ArrowUp, ArrowDown, Trash, Edit } from 'lucide-react';

interface QuestionAnalyticsData {
  subjects: Subject[];
  chapters: Chapter[];
  logs: QuestionLog[];
}

const COLORS = ['hsl(var(--chart-2))', 'hsl(var(--destructive))'];

export default function QuestionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<QuestionAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<QuestionLog | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: keyof QuestionLog; direction: 'asc' | 'desc' } | null>({ key: 'created_at', direction: 'desc' });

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
    
    // Optimistic deletion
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
  
  const sortedLogs = useMemo(() => {
    if (!data?.logs) return [];
    const sortableLogs = [...data.logs];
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
  }, [data?.logs, sortConfig]);

  const requestSort = (key: keyof QuestionLog) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: keyof QuestionLog) => {
    if (!sortConfig || sortConfig.key !== key) {
      return null;
    }
    return sortConfig.direction === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />;
  };

  const chapterMap = useMemo(() => {
    if (!data?.chapters) return new Map<number, string>();
    return new Map(data.chapters.map(c => [c.id, c.name]));
  }, [data?.chapters]);

  const analytics = useMemo(() => {
    if (!data?.logs) return null;
    const totalQuestions = data.logs.reduce((sum, log) => sum + log.total_questions, 0);
    const totalCorrect = data.logs.reduce((sum, log) => sum + log.correct_questions, 0);
    const totalIncorrect = data.logs.reduce((sum, log) => sum + log.incorrect_questions, 0);
    const overallAccuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const questionsToday = data.logs.filter(log => new Date(log.created_at) >= today).reduce((sum, log) => sum + log.total_questions, 0);

    const solvedByDay = data.logs.reduce((acc, log) => {
        const date = new Date(log.created_at).toISOString().split('T')[0];
        if (!acc[date]) {
            acc[date] = 0;
        }
        acc[date] += log.total_questions;
        return acc;
    }, {} as Record<string, number>);

    const chartData = Object.entries(solvedByDay).map(([date, count]) => ({ date, count })).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return { totalQuestions, totalCorrect, totalIncorrect, overallAccuracy, questionsToday, chartData };
  }, [data?.logs]);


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

            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader><CardTitle>Questions Over Time</CardTitle></CardHeader>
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
                 <Card>
                    <CardHeader><CardTitle>Correct vs. Incorrect</CardTitle></CardHeader>
                    <CardContent className="h-[250px] w-full">
                         <ResponsiveContainer>
                            <PieChart>
                                <Pie 
                                    dataKey="value"
                                    data={[{name: 'Correct', value: analytics?.totalCorrect || 0}, {name: 'Incorrect', value: analytics?.totalIncorrect || 0}]}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    fill="#8884d8"
                                >
                                {[{name: 'Correct', value: analytics?.totalCorrect}, {name: 'Incorrect', value: analytics?.totalIncorrect}].map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                                </Pie>
                                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}/>
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Log History</CardTitle>
                    <CardDescription>A detailed list of all your question-solving sessions.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="cursor-pointer" onClick={() => requestSort('created_at')}>
                                      <div className='flex items-center gap-1'>Date {getSortIcon('created_at')}</div>
                                    </TableHead>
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
                                {sortedLogs.map(log => (
                                    <TableRow key={log.id}>
                                        <TableCell>{new Date(log.created_at).toLocaleDateString()}</TableCell>
                                        <TableCell>{chapterMap.get(log.chapter_id) || 'Unknown Chapter'}</TableCell>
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
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
