
"use client";
import React, { useState, useEffect } from 'react';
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
import { ArrowRight, BarChart, CheckCircle, HelpCircle, Target, BookOpen, CalendarCheck } from "lucide-react";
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
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useToast } from '@/hooks/use-toast';
import { format, formatDistanceToNow, startOfDay, eachDayOfInterval, endOfDay } from 'date-fns';
import { ProgressAnalysis, type ProgressAnalysisData } from '@/components/progress-analysis';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';

interface Goal {
  id: number;
  goal_text: string;
  is_completed: boolean;
}

interface DashboardData {
  progress_percent: number;
  today_goals_set: number;
  today_goals_completed: number;
  today_goals: Goal[] | null;
  total_questions_logged: number;
  questions_last_7_days: { date: string; count: number }[];
  total_tests_completed: number;
  avg_test_score: number;
  upcoming_tests: { id: number; name: string; test_date: string }[];
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [analysisData, setAnalysisData] = useState<ProgressAnalysisData | null>(null);
  const [loading, setLoading] = useState(true);

  const [todayGoals, setTodayGoals] = useState<Goal[]>([]);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    
    const [overviewRes, analysisRes, questionsLogRes] = await Promise.all([
      supabase.rpc('get_student_dashboard_overview', { p_user_id: user.id }),
      supabase.rpc('get_progress_analysis_data', { p_user_id: user.id }),
      supabase
        .from('question_logs')
        .select('total_questions, created_at')
        .eq('user_id', user.id)
        .gte('created_at', startOfDay(new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)).toISOString())
        .lte('created_at', endOfDay(new Date()).toISOString())
    ]);

    const { data: dashboardData, error: overviewError } = overviewRes;
    const { data: progressAnalysisData, error: analysisError } = analysisRes;
    const { data: questionsLogData, error: questionsLogError } = questionsLogRes;

    if (overviewError || analysisError || questionsLogError) {
      console.error("Error fetching dashboard data:", overviewError || analysisError || questionsLogError);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch dashboard overview.' });
      setLoading(false);
      return;
    }

    // Manually process question logs to create 7-day chart data
    const dateRange = eachDayOfInterval({
        start: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
        end: new Date()
    });

    const questions_last_7_days = dateRange.map(date => {
        const dateString = format(date, 'MMM d');
        const logsForDay = (questionsLogData || []).filter(log => format(new Date(log.created_at), 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd'));
        const count = logsForDay.reduce((sum, log) => sum + log.total_questions, 0);
        return { date: dateString, count };
    });

    const finalDashboardData = { ...dashboardData, questions_last_7_days };

    setData(finalDashboardData);
    setTodayGoals(finalDashboardData.today_goals || []);
    setAnalysisData(progressAnalysisData);
    setLoading(false);
  }

  useEffect(() => {
    if (user) {
      fetchData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleGoalToggle = async (goalId: number, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    
    // Optimistic UI update
    setTodayGoals(currentGoals => currentGoals.map(g => g.id === goalId ? { ...g, is_completed: newStatus } : g));
    
    const { error } = await supabase
      .from('goals')
      .update({ is_completed: newStatus, completed_at: newStatus ? new Date().toISOString() : null })
      .eq('id', goalId);
      
    if (error) {
      // Revert on error
      setTodayGoals(currentGoals => currentGoals.map(g => g.id === goalId ? { ...g, is_completed: currentStatus } : g));
      toast({ variant: 'destructive', title: 'Error', description: 'Could not update goal status.'});
    } else {
      await fetchData(); // Refetch all data to ensure consistency
    }
  };

  const completedGoalsCount = todayGoals.filter(g => g.is_completed).length;
  const totalGoalsCount = todayGoals.length;
  const goalCompletionPercent = totalGoalsCount > 0 ? (completedGoalsCount / totalGoalsCount) * 100 : 0;
  
  const goalData = [
    { name: 'Completed', value: completedGoalsCount },
    { name: 'Remaining', value: totalGoalsCount - completedGoalsCount },
  ];
  const GOAL_COLORS = ['hsl(var(--primary))', 'hsl(var(--muted))'];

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
                <div className="grid gap-6 lg:grid-cols-5">
                    <Skeleton className="lg:col-span-3 h-64" />
                    <Skeleton className="lg:col-span-2 h-64" />
                </div>
                <Skeleton className="h-80 w-full" />
            </div>
        </DashboardLayout>
    )
  }

  const upcomingTestsContent = (
    <div className="space-y-4">
      {data.upcoming_tests.map(test => (
        <div key={test.id} className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold">{test.name}</p>
            <p className="text-sm text-muted-foreground">
              {format(new Date(test.test_date), 'EEE, MMM dd')} ({formatDistanceToNow(new Date(test.test_date), { addSuffix: true })})
            </p>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <DashboardLayout userRole="student">
      <div className="grid gap-6">
        <Card className="bg-gradient-to-br from-primary/10 to-transparent">
          <CardHeader>
            <CardTitle className="text-3xl font-bold">Welcome back, {user?.name?.split(' ')[0]}!</CardTitle>
            <CardDescription>
              Here's your academic performance overview. Keep up the great work!
            </CardDescription>
          </CardHeader>
        </Card>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="flex flex-col">
              <CardHeader className="pb-2 flex-row items-center justify-between">
                  <CardTitle className="text-base font-medium flex items-center gap-2"><Target className="text-primary" />Today's Goals</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col items-center justify-center">
                  {totalGoalsCount > 0 ? (
                      <div className="w-full h-full flex gap-4">
                        <div className="h-28 w-28 relative flex-shrink-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={goalData} dataKey="value" stroke="none" innerRadius="75%" outerRadius="100%">
                                        {goalData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={GOAL_COLORS[index % GOAL_COLORS.length]} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                             <div className="absolute inset-0 flex flex-col items-center justify-center">
                                  <span className="text-2xl font-bold">{completedGoalsCount}</span>
                                  <span className="text-xs text-muted-foreground">/{totalGoalsCount} Done</span>
                              </div>
                        </div>
                        <ScrollArea className={cn("flex-1", todayGoals.length > 2 ? "h-28" : "")}>
                          <div className="space-y-2 pr-2">
                            {todayGoals.map(goal => (
                              <div key={goal.id} className="flex items-center gap-2 text-sm p-2 rounded-md bg-muted/50">
                                <Checkbox 
                                  id={`goal-${goal.id}`} 
                                  checked={goal.is_completed} 
                                  onCheckedChange={() => handleGoalToggle(goal.id, goal.is_completed)}
                                />
                                <label htmlFor={`goal-${goal.id}`} className={cn("flex-1", goal.is_completed && "line-through text-muted-foreground")}>
                                  {goal.goal_text}
                                </label>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                  ) : (
                      <div className="text-center text-muted-foreground">
                          <p>No goals set for today.</p>
                      </div>
                  )}
              </CardContent>
              <CardFooter>
                  <Button asChild variant="outline" size="sm" className="w-full whitespace-nowrap">
                      <Link href="/student/goal">
                          Manage Goals <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                  </Button>
              </CardFooter>
          </Card>
           <Card className="flex flex-col justify-between">
              <CardHeader className="pb-2 flex-row items-center justify-between">
                  <CardTitle className="text-base font-medium flex items-center gap-2"><BookOpen className="text-primary" />Syllabus Progress</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-center">
                   <div className="flex items-center justify-between mb-2">
                     <span className="text-sm text-muted-foreground">Overall Completion</span>
                     <span className="text-xl md:text-2xl font-bold">{data.progress_percent.toFixed(1)}%</span>
                   </div>
                   <Progress value={data.progress_percent} />
              </CardContent>
              <CardFooter>
                   <Button asChild variant="outline" size="sm" className="w-full whitespace-nowrap">
                      <Link href="/student/progress">
                          View Progress Grid <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                  </Button>
              </CardFooter>
          </Card>
          <Card className="flex flex-col justify-between">
              <CardHeader className="pb-2 flex-row items-center justify-between">
                  <CardTitle className="text-base font-medium flex items-center gap-2"><HelpCircle className="text-primary" />Questions Logged</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-center text-center">
                   <div className="text-3xl md:text-4xl font-extrabold">{data.total_questions_logged.toLocaleString()}</div>
                   <p className="text-xs text-muted-foreground">Total Questions</p>
              </CardContent>
              <CardFooter>
                  <Button asChild variant="outline" size="sm" className="w-full whitespace-nowrap">
                      <Link href="/student/questions">
                          View Logs <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                  </Button>
              </CardFooter>
          </Card>
          <Card className="flex flex-col justify-between">
              <CardHeader className="pb-2 flex-row items-center justify-between">
                  <CardTitle className="text-base font-medium flex items-center gap-2"><BarChart className="text-primary" />Test Performance</CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-center text-center">
                   <div className="text-3xl md:text-4xl font-extrabold">{data.avg_test_score.toFixed(1)}%</div>
                   <p className="text-xs text-muted-foreground">Average Score ({data.total_tests_completed} Tests)</p>
              </CardContent>
              <CardFooter>
                  <Button asChild variant="outline" size="sm" className="w-full whitespace-nowrap">
                      <Link href="/student/tests">
                          Analyze Tests <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                  </Button>
              </CardFooter>
          </Card>
        </div>

        {analysisData && <ProgressAnalysis data={analysisData} />}

         <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
                <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>Questions you've logged in the last 7 days.</CardDescription>
                </CardHeader>
                <CardContent className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={data.questions_last_7_days}>
                           <defs>
                                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8} />
                                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.1} />
                                </linearGradient>
                            </defs>
                            <XAxis
                                dataKey="date"
                                stroke="hsl(var(--muted-foreground))"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                            />
                            <YAxis
                                stroke="hsl(var(--muted-foreground))"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                                allowDecimals={false}
                            />
                            <Tooltip
                                cursor={{ fill: 'hsl(var(--accent))', radius: 8 }}
                                contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)' }}
                            />
                            <Bar dataKey="count" fill="url(#chartGradient)" radius={[4, 4, 0, 0]} />
                        </RechartsBarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

             <Card className="lg:col-span-2">
                <CardHeader>
                    <CardTitle>Upcoming Tests</CardTitle>
                    <CardDescription>Stay prepared for what's next.</CardDescription>
                </CardHeader>
                <CardContent>
                    {data.upcoming_tests.length > 0 ? (
                        data.upcoming_tests.length > 3 ? (
                          <ScrollArea className="h-[230px] pr-4">
                              {upcomingTestsContent}
                          </ScrollArea>
                        ) : (
                          upcomingTestsContent
                        )
                    ) : (
                        <div className="text-center text-muted-foreground py-10">
                            <p>No upcoming tests scheduled.</p>
                            <Button asChild variant="link" size="sm">
                                <Link href="/student/tests">Schedule one now</Link>
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
