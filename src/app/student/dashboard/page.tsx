
"use client";
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { DashboardLayout } from "@/components/dashboard-layout";
import { useAuth } from "@/context/auth-context";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card";
import { ArrowRight, BarChart, CheckCircle, HelpCircle, Target, BookOpen, CalendarCheck, TrendingUp, TrendingDown, Award, Info, ChevronLeft, ChevronRight, Palette } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { supabase } from '@/lib/supabase-client';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useToast } from '@/hooks/use-toast';
import { format, formatDistanceToNow, isToday, getMonth, getYear, parseISO, startOfMonth, isWithinInterval, endOfMonth, eachDayOfInterval, addMonths, subMonths } from 'date-fns';
import { ProgressOverTimeChart, type ProgressOverTimeData } from '@/components/progress-over-time-chart';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ProgressAnalysis } from '@/components/progress-analysis';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';


interface Goal {
  id: number;
  goal_text: string;
  is_completed: boolean;
  created_at: string;
}

interface SubjectProgress {
    subject_id: number;
    subject_name: string;
    progress_percent: number;
}

interface DashboardData {
  progress_percent: number;
  subject_progress: SubjectProgress[] | null;
  today_goals_set: number;
  today_goals_completed: number;
  today_goals: Goal[] | null;
  total_questions_logged: number;
  total_correct_questions: number;
  total_incorrect_questions: number;
  questions_last_7_days: { date: string; count: number }[];
  total_tests_completed: number;
  avg_test_score: number;
  highest_test_score: number;
  upcoming_tests: { id: number; name: string; test_date: string }[];
  progress_over_time: ProgressOverTimeData | null;
  progress_analysis: any;
}

interface AnalysisData {
    strengths: { chapter_name: string, subject_name: string, accuracy: number }[] | null;
    weaknesses: { chapter_name: string, subject_name: string, accuracy: number }[] | null;
}

const DEFAULT_COLORS = [
  "#3b82f6", "#ef4444", "#22c55e", "#f97316", "#8b5cf6", "#ec4899", "#14b8a6", "#eab308"
];

export default function StudentDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [todayGoals, setTodayGoals] = useState<Goal[]>([]);
  const [progressView, setProgressView] = useState('overall');
  const [selectedMonth, setSelectedMonth] = useState(new Date());

  const [subjectColors, setSubjectColors] = useState<Record<string, string>>({});
  const [isColorDialogOpen, setIsColorDialogOpen] = useState(false);

  useEffect(() => {
    if (data?.progress_over_time?.subjectNames) {
      const initialColors: Record<string, string> = {};
      data.progress_over_time.subjectNames.forEach((name, index) => {
        initialColors[name] = DEFAULT_COLORS[index % DEFAULT_COLORS.length];
      });
      setSubjectColors(initialColors);
    }
  }, [data?.progress_over_time?.subjectNames]);
  
  const handleColorChange = (subjectName: string, color: string) => {
    setSubjectColors(prev => ({...prev, [subjectName]: color}));
  };

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    
    const { data: dashboardData, error: overviewError } = await supabase.rpc('get_student_dashboard_overview', { p_user_id: user.id });

    if (overviewError) {
      console.error("Error fetching dashboard overview:", overviewError);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch dashboard overview.' });
    } else {
      setData(dashboardData);
      setTodayGoals(dashboardData.today_goals || []);
    }
    
    const { data: analysisRes, error: analysisError } = await supabase.rpc('get_student_analysis_data', { p_user_id: user.id });

    if(analysisError) {
        console.error("Error fetching analysis data:", analysisError);
        setAnalysisData(null);
    } else {
        setAnalysisData(analysisRes);
    }
    
    setLoading(false);
  }, [user, toast]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, fetchData]);

  const handleGoalToggle = async (goalId: number, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    setTodayGoals(currentGoals => currentGoals.map(g => g.id === goalId ? { ...g, is_completed: newStatus } : g));
    
    const { error } = await supabase
      .from('goals')
      .update({ 
        is_completed: newStatus, 
        completed_at: newStatus ? new Date().toISOString() : null 
      })
      .eq('id', goalId);
      
    if (error) {
      // Revert UI on error
      setTodayGoals(currentGoals => currentGoals.map(g => g.id === goalId ? { ...g, is_completed: currentStatus } : g));
      toast({ variant: 'destructive', title: 'Error', description: `Could not update goal status. ${error.message}`});
    } else {
       // Refetch data to ensure consistency, especially for the goal count
       await fetchData(); 
    }
  };
  
  const currentProgress = useMemo(() => {
      if (!data) return { label: 'Overall', value: 0 };
      if (progressView === 'overall') {
          return { label: 'Overall Completion', value: data.progress_percent || 0 };
      }
      const subjectData = (data.subject_progress || []).find(s => String(s.subject_id) === progressView);
      return { label: subjectData?.subject_name || 'Subject', value: subjectData?.progress_percent || 0 };
  }, [data, progressView]);

  const getProgressColor = (percentage: number) => {
      if (percentage < 33) return 'bg-red-500';
      if (percentage < 66) return 'bg-orange-500';
      return 'bg-green-500';
  };

  const completedGoalsCount = todayGoals.filter(g => g.is_completed).length;
  const totalGoalsCount = todayGoals.length;
  const goalCompletionPercent = totalGoalsCount > 0 ? (completedGoalsCount / totalGoalsCount) * 100 : 0;
  const goalData = [{ name: 'Completed', value: completedGoalsCount }, { name: 'Remaining', value: totalGoalsCount - completedGoalsCount }];
  
  const getGoalColor = () => {
      if (totalGoalsCount === 0) return 'hsl(var(--muted))';
      if (goalCompletionPercent === 100) return 'hsl(142.1 76.2% 42.2%)'; // green
      if (goalCompletionPercent > 0) return 'hsl(38.3 92.5% 56.1%)'; // orange
      return 'hsl(0 84.2% 60.2%)'; // red
  };

  const GOAL_COLORS = [getGoalColor(), 'hsl(var(--muted))'];

  const questionAccuracyData = data ? [
      { name: 'Correct', value: data.total_correct_questions || 0 },
      { name: 'Incorrect', value: data.total_incorrect_questions || 0 },
  ] : [];
  const QUESTION_COLORS = ['hsl(142.1 76.2% 42.2%)', 'hsl(0 84.2% 60.2%)'];

  const recentActivityChartData = useMemo(() => {
    if (!data?.questions_last_7_days) return [];
    
    // Ensure data is sorted by date before passing to chart
    const sortedData = [...data.questions_last_7_days].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    return sortedData.map(item => ({
      // Format date for display on the chart axis
      date: format(new Date(item.date), 'MMM dd'),
      count: item.count
    }));
  }, [data?.questions_last_7_days]);
  

  if (loading || !data) {
    return (
        <DashboardLayout userRole="student">
            <div className="grid gap-6">
                <Skeleton className="h-24 w-full" />
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-48 w-full" />
                </div>
                <div className="grid gap-6 lg:grid-cols-2">
                    <Skeleton className="h-80" />
                    <Skeleton className="h-80" />
                </div>
                 <div className="grid gap-6 lg:grid-cols-5">
                    <Skeleton className="lg:col-span-3 h-64" />
                    <Skeleton className="lg:col-span-2 h-64" />
                </div>
            </div>
        </DashboardLayout>
    )
  }

  return (
    <DashboardLayout userRole="student">
      <div className="grid gap-6">
        <Card className="bg-gradient-to-br from-primary/10 to-transparent">
          <CardHeader>
            <CardTitle className="text-3xl font-bold">Welcome back, {user?.name?.split(' ')[0]}!</CardTitle>
            <CardDescription>Here's your academic performance overview. Keep up the great work!</CardDescription>
          </CardHeader>
        </Card>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          <Card className="flex flex-col xl:col-span-2">
              <CardHeader className="pb-2 flex-row items-center justify-between">
                  <CardTitle className="text-base font-medium flex items-center gap-2"><Target className="text-primary" />Today's Goals</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col items-center justify-center">
                  {totalGoalsCount > 0 ? (
                      <div className="w-full h-full flex gap-4 items-center">
                        <div className="h-24 w-24 relative flex-shrink-0">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie data={goalData} dataKey="value" stroke="none" innerRadius="70%" outerRadius="100%">
                                {goalData.map((entry, index) => <Cell key={`cell-${index}`} fill={GOAL_COLORS[index % GOAL_COLORS.length]} />)}
                              </Pie>
                            </PieChart>
                          </ResponsiveContainer>
                          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-lg font-bold">{completedGoalsCount}</span>
                            <span className="text-xs text-muted-foreground">/{totalGoalsCount} Done</span>
                          </div>
                        </div>
                        <ScrollArea className={cn("flex-1 h-32")}>
                          <div className="space-y-2 pr-2">
                            {todayGoals.map(goal => (
                              <div key={goal.id} className="flex items-center gap-2 text-sm p-2 rounded-md bg-muted/50">
                                <Checkbox id={`goal-${goal.id}`} checked={goal.is_completed} onCheckedChange={() => handleGoalToggle(goal.id, goal.is_completed)} />
                                <label htmlFor={`goal-${goal.id}`} className={cn("flex-1", goal.is_completed && "line-through text-muted-foreground")}>{goal.goal_text}</label>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                  ) : (
                      <div className="text-center text-muted-foreground">
                          <p>You have not set any goals for today.</p>
                           <Button asChild variant="link" size="sm">
                              <Link href="/student/goal">Set some goals!</Link>
                           </Button>
                      </div>
                  )}
              </CardContent>
              <CardFooter>
                  <Button asChild variant="outline" size="sm" className="w-full whitespace-nowrap">
                      <Link href="/student/goal">Manage All Goals <ArrowRight className="ml-2 h-4 w-4" /></Link>
                  </Button>
              </CardFooter>
          </Card>
           <Card className="flex flex-col justify-between">
            <CardHeader className="pb-2 flex-row items-center justify-between">
                <CardTitle className="text-base font-medium flex items-center gap-2">
                    <BookOpen className="text-primary" />Syllabus Progress
                </CardTitle>
                <Select value={progressView} onValueChange={setProgressView}>
                    <SelectTrigger className="w-auto h-7 text-xs [&>span]:line-clamp-1 [&>span]:w-16">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="overall">Overall</SelectItem>
                        {(data.subject_progress || []).map(s => (
                            <SelectItem key={s.subject_id} value={String(s.subject_id)}>{s.subject_name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-center">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">{currentProgress.label}</span>
                    <span className="text-xl md:text-2xl font-bold">{(currentProgress.value || 0).toFixed(1)}%</span>
                </div>
                <Progress 
                    value={currentProgress.value || 0} 
                    indicatorClassName={getProgressColor(currentProgress.value || 0)}
                    className="h-3 [&>div]:bg-gradient-to-r [&>div]:from-transparent [&>div]:via-white/30 [&>div]:to-transparent"
                />
            </CardContent>
            <CardFooter>
                <Button asChild variant="outline" size="sm" className="w-full whitespace-nowrap">
                    <Link href="/student/progress">View Progress Grid <ArrowRight className="ml-2 h-4 w-4" /></Link>
                </Button>
            </CardFooter>
        </Card>
          <Card className="flex flex-col">
              <CardHeader className="pb-2 flex-row items-center justify-between"><CardTitle className="text-base font-medium flex items-center gap-2"><HelpCircle className="text-primary" />Questions Logged</CardTitle></CardHeader>
               <CardContent className="flex-1 flex items-center justify-center">
                 {(data.total_questions_logged || 0) > 0 ? (
                  <div className="w-full h-full flex gap-4 items-center">
                    <div className="h-24 w-24 relative flex-shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={questionAccuracyData} dataKey="value" stroke="none" innerRadius="70%" outerRadius="100%">
                            {questionAccuracyData.map((entry, index) => <Cell key={`cell-${index}`} fill={QUESTION_COLORS[index % QUESTION_COLORS.length]} />)}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-lg font-bold">{(data.total_questions_logged || 0).toLocaleString()}</span>
                        <span className="text-xs text-muted-foreground">Total</span>
                      </div>
                    </div>
                     <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                           <div className="h-3 w-3 rounded-full bg-green-500"/>
                           <div>
                                <p className="font-semibold">{(data.total_correct_questions || 0).toLocaleString()}</p>
                                <p className="text-xs text-muted-foreground">Correct</p>
                           </div>
                        </div>
                         <div className="flex items-center gap-2">
                           <div className="h-3 w-3 rounded-full bg-red-500"/>
                           <div>
                                <p className="font-semibold">{(data.total_incorrect_questions || 0).toLocaleString()}</p>
                                <p className="text-xs text-muted-foreground">Incorrect</p>
                           </div>
                        </div>
                     </div>
                  </div>
                 ) : (
                    <div className="text-center text-muted-foreground">
                        <p>No questions logged yet.</p>
                    </div>
                 )}
              </CardContent>
              <CardFooter><Button asChild variant="outline" size="sm" className="w-full whitespace-nowrap"><Link href="/student/questions">View Logs <ArrowRight className="ml-2 h-4 w-4" /></Link></Button></CardFooter>
          </Card>
        </div>
        
        <Card>
            <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>Syllabus Progress Over Time</CardTitle>
                        <CardDescription>Progress for {format(selectedMonth, 'MMMM yyyy')}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <Dialog open={isColorDialogOpen} onOpenChange={setIsColorDialogOpen}>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="icon" className="h-7 w-7">
                                <Palette className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Customize Subject Colors</DialogTitle>
                              <DialogDescription>
                                Pick a color for each subject to display in the chart.
                              </DialogDescription>
                            </DialogHeader>
                            <div className="py-4 space-y-4">
                                {Object.entries(subjectColors).map(([name, color]) => (
                                    <div key={name} className="flex items-center justify-between">
                                        <Label htmlFor={`color-${name}`}>{name}</Label>
                                        <Input
                                          id={`color-${name}`}
                                          type="color"
                                          value={color}
                                          onChange={(e) => handleColorChange(name, e.target.value)}
                                          className="w-16 h-8 p-1"
                                        />
                                    </div>
                                ))}
                            </div>
                          </DialogContent>
                        </Dialog>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setSelectedMonth(prev => subMonths(prev, 1))}>
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setSelectedMonth(prev => addMonths(prev, 1))}>
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <ProgressOverTimeChart data={data.progress_over_time} selectedMonth={selectedMonth} subjectColors={subjectColors} />
            </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
            <Card className="flex flex-col justify-between">
                <CardHeader className="pb-2 flex-row items-center justify-between"><CardTitle className="text-base font-medium flex items-center gap-2"><BarChart className="text-primary" />Test Performance</CardTitle></CardHeader>
                <CardContent className="flex-1 flex items-center justify-around text-center">
                    <div>
                        <div className="text-3xl md:text-4xl font-extrabold">{(data.avg_test_score || 0).toFixed(1)}%</div>
                        <p className="text-xs text-muted-foreground">Average Score ({(data.total_tests_completed || 0)} Tests)</p>
                    </div>
                     <div>
                        <div className="text-3xl md:text-4xl font-extrabold">{(data.highest_test_score || 0).toFixed(1)}%</div>
                        <p className="text-xs text-muted-foreground">Highest Score</p>
                    </div>
                </CardContent>
                <CardFooter><Button asChild variant="outline" size="sm" className="w-full whitespace-nowrap"><Link href="/student/tests">Analyze Tests <ArrowRight className="ml-2 h-4 w-4" /></Link></Button></CardFooter>
            </Card>

             <Card>
                <CardHeader>
                    <CardTitle className="text-base">Analysis</CardTitle>
                    <CardDescription>Your current strengths and areas for improvement.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <TooltipProvider>
                        <div>
                            <h3 className="text-sm font-semibold flex items-center gap-2 text-green-500">
                                <TrendingUp className="h-4 w-4"/>Strengths
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                    <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                    <p>Chapters with 80% or higher accuracy.</p>
                                    </TooltipContent>
                                </Tooltip>
                            </h3>
                            <ScrollArea className="mt-2 space-y-2 h-24">
                                {analysisData?.strengths && analysisData.strengths.length > 0 ? analysisData.strengths.map((s, index) => (
                                    <div key={index} className="p-2 rounded-md bg-muted/50 mb-2">
                                        {index === 0 && <Badge variant="secondary" className="mb-1 bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300">Top Strength</Badge>}
                                        <p className="text-sm font-medium leading-tight">{s.chapter_name}</p>
                                        <p className="text-xs text-muted-foreground">{s.subject_name}</p>
                                    </div>
                                )) : <p className="text-xs text-muted-foreground p-2">Not enough data to determine strengths.</p>}
                            </ScrollArea>
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold flex items-center gap-2 text-orange-500">
                                <TrendingDown className="h-4 w-4"/>Focus Areas
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                    <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                    <p>Chapters with less than 60% accuracy.</p>
                                    </TooltipContent>
                                </Tooltip>
                            </h3>
                             <ScrollArea className="mt-2 space-y-2 h-24">
                                {analysisData?.weaknesses && analysisData.weaknesses.length > 0 ? analysisData.weaknesses.map((w, index) => (
                                    <div key={index} className="p-2 rounded-md bg-muted/50 mb-2">
                                        {index === 0 && <Badge variant="secondary" className="mb-1 bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300">Top Focus Area</Badge>}
                                        <p className="text-sm font-medium leading-tight">{w.chapter_name}</p>
                                        <p className="text-xs text-muted-foreground">{w.subject_name}</p>
                                    </div>
                                )) : <p className="text-xs text-muted-foreground p-2">No specific focus areas identified. Keep it up!</p>}
                            </ScrollArea>
                        </div>
                    </TooltipProvider>
                </CardContent>
            </Card>
        </div>
        
        {data.progress_analysis && <ProgressAnalysis data={data.progress_analysis} />}

         <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
                <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>Questions you've logged in the last 7 days.</CardDescription>
                </CardHeader>
                <CardContent className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={recentActivityChartData}>
                           <defs><linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8} /><stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.1} /></linearGradient></defs>
                            <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false}/>
                            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false}/>
                            <RechartsTooltip cursor={{ fill: 'hsl(var(--accent))', radius: 8 }} contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)' }}/>
                            <Bar dataKey="count" fill="url(#chartGradient)" radius={[4, 4, 0, 0]} />
                        </RechartsBarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card className="lg:col-span-2">
                <CardHeader><CardTitle>Upcoming Tests</CardTitle><CardDescription>Stay prepared for what's next.</CardDescription></CardHeader>
                <CardContent>
                    {(data.upcoming_tests || []).length > 0 ? (
                        <ScrollArea className={cn((data.upcoming_tests || []).length > 3 ? "h-[230px]" : "")}>
                            <div className="space-y-4">
                              {(data.upcoming_tests || []).map(test => (
                                <div key={test.id} className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
                                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><CalendarCheck className="h-5 w-5" /></div>
                                  <div>
                                    <p className="font-semibold">{test.name}</p>
                                    <p className="text-sm text-muted-foreground">{format(new Date(test.test_date), 'EEE, MMM dd')} ({formatDistanceToNow(new Date(test.test_date), { addSuffix: true })})</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                        </ScrollArea>
                    ) : (
                        <div className="text-center text-muted-foreground py-10">
                            <p>No upcoming tests scheduled.</p>
                            <Button asChild variant="link" size="sm"><Link href="/student/tests">Schedule one now</Link></Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
    
