
"use client";

import React, { useState, useEffect, useMemo, useTransition } from 'react';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Lightbulb, Check, Trash, Plus, Edit, X, Loader2, Calendar as CalendarIcon } from 'lucide-react';
import { format, startOfDay, isEqual, endOfMonth, eachDayOfInterval, startOfWeek, endOfWeek, differenceInDays, addDays } from 'date-fns';
import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase-client';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface Goal {
  id: number;
  goal_text: string;
  is_completed: boolean;
  created_at: string;
}

interface GoalAnalyticsData {
  all_goals: Goal[];
}

export default function GoalPage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [data, setData] = useState<GoalAnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
    
    const [newGoalText, setNewGoalText] = useState("");
    const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
    const [isPending, startTransition] = useTransition();

    const fetchData = async () => {
        if (!user) return;
        setLoading(true);
        const { data: rpcData, error } = await supabase.rpc('get_goal_analytics_data', { p_user_id: user.id });
        if (error) {
            console.error("Error fetching goal analytics:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch your goal data.' });
        } else {
            setData(rpcData);
        }
        setLoading(false);
    };

    useEffect(() => {
        if (user) {
            fetchData();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    const goalsForSelectedDate = useMemo(() => {
        if (!data) return [];
        return data.all_goals.filter(g => isEqual(startOfDay(new Date(g.created_at)), selectedDate));
    }, [data, selectedDate]);
    
    const handleAddOrUpdateGoal = async () => {
        const text = editingGoal ? editingGoal.goal_text : newGoalText;
        if (!text.trim() || !user) {
            toast({ variant: 'destructive', title: "Goal can't be empty." });
            return;
        }

        startTransition(async () => {
            if (editingGoal) {
                // Update existing goal
                const { error } = await supabase.from('goals').update({ goal_text: text.trim() }).eq('id', editingGoal.id);
                if (error) {
                    toast({ variant: 'destructive', title: "Error", description: "Could not update goal." });
                } else {
                    toast({ title: 'Goal Updated!' });
                    setEditingGoal(null);
                }
            } else {
                // Add new goal for the selected date
                const { error } = await supabase.from('goals').insert({ 
                    user_id: user.id, 
                    goal_text: text.trim(),
                    created_at: selectedDate.toISOString() 
                });

                if (error) {
                    toast({ variant: 'destructive', title: "Error", description: "Could not add goal." });
                } else {
                    setNewGoalText('');
                }
            }
            await fetchData();
        });
    };

    const handleToggleCompletion = async (goal: Goal) => {
        startTransition(async () => {
            const { error } = await supabase.from('goals')
                .update({ 
                    is_completed: !goal.is_completed,
                    completed_at: !goal.is_completed ? new Date().toISOString() : null
                })
                .eq('id', goal.id);
            
            if (error) {
                toast({ variant: 'destructive', title: "Error", description: "Could not update goal status." });
            }
            await fetchData();
        });
    };

    const handleDeleteGoal = async (goalId: number) => {
        if (!confirm("Are you sure you want to delete this goal?")) return;

        startTransition(async () => {
            const { error } = await supabase.from('goals').delete().eq('id', goalId);
            if (error) {
                toast({ variant: 'destructive', title: "Error", description: "Could not delete goal." });
            } else {
                toast({ title: 'Goal Deleted' });
            }
            await fetchData();
        });
    };
    
    const analytics = useMemo(() => {
        if (!data) return null;
        
        const goalsByDay = data.all_goals.reduce((acc, goal) => {
            const date = format(startOfDay(new Date(goal.created_at)), 'yyyy-MM-dd');
            if (!acc[date]) {
                acc[date] = { set: 0, completed: 0 };
            }
            acc[date].set++;
            if (goal.is_completed) {
                acc[date].completed++;
            }
            return acc;
        }, {} as Record<string, { set: number; completed: number }>);
        
        const chartData = Object.entries(goalsByDay)
            .map(([date, counts]) => ({ date, ...counts }))
            .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        const totalSet = data.all_goals.length;
        const totalCompleted = data.all_goals.filter(g => g.is_completed).length;
        const overallCompletionRate = totalSet > 0 ? (totalCompleted / totalSet) * 100 : 0;
        
        return { chartData, totalSet, totalCompleted, overallCompletionRate, goalsByDay };
    }, [data]);
    
    const Heatmap = () => {
        if (!analytics) return null;
    
        const monthStart = startOfWeek(startOfDay(new Date()), { weekStartsOn: 1 });
        const days = eachDayOfInterval({ start: monthStart, end: addDays(monthStart, 34) }); // 5 weeks
    
        const getStatusClass = (dayData: { set: number; completed: number } | undefined) => {
            if (!dayData || dayData.set === 0) {
                return 'bg-muted/30'; // No goals
            }
            if (dayData.completed === dayData.set) {
                return 'bg-[#22c55e]'; // All completed
            }
            if (dayData.completed > 0) {
                return 'bg-[#f97316]'; // Partial
            }
            return 'bg-[#ef4444]'; // None completed
        };
    
        return (
          <TooltipProvider>
            <div className="flex flex-col items-center">
                <div className="flex flex-wrap gap-1.5">
                    {days.map(day => {
                        const dateKey = format(day, 'yyyy-MM-dd');
                        const dayData = analytics.goalsByDay[dateKey];
                        const statusClass = getStatusClass(dayData);
                        
                        return (
                            <Tooltip key={dateKey}>
                               <TooltipTrigger asChild>
                                 <button
                                    onClick={() => setSelectedDate(day)}
                                    className={cn(
                                        "h-5 w-5 rounded-sm text-white",
                                        statusClass,
                                        isEqual(day, selectedDate) && "ring-2 ring-primary ring-offset-2 ring-offset-background"
                                    )}
                                 />
                               </TooltipTrigger>
                               <TooltipContent>
                                 <p>{format(day, 'PPP')}</p>
                                 {dayData ? (
                                     <p>{dayData.completed} of {dayData.set} goals completed</p>
                                 ) : (
                                     <p>No goals set</p>
                                 )}
                               </TooltipContent>
                            </Tooltip>
                        );
                    })}
                </div>
                 <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs">
                    <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-[#22c55e]"></div>
                        <span>All Done</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-[#f97316]"></div>
                        <span>Partial</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-[#ef4444]"></div>
                        <span>None</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-muted/50"></div>
                        <span>No Goals</span>
                    </div>
                </div>
            </div>
          </TooltipProvider>
        );
    }

    if (loading) {
        return (
            <DashboardLayout userRole="student">
                <div className="grid gap-6 md:grid-cols-3">
                    <div className="md:col-span-2 space-y-4">
                        <Skeleton className="h-48 w-full" />
                        <Skeleton className="h-64 w-full" />
                    </div>
                    <div className="space-y-4">
                        <Skeleton className="h-96 w-full" />
                    </div>
                </div>
            </DashboardLayout>
        );
    }
    
  return (
    <DashboardLayout userRole="student">
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                            <Lightbulb className="h-6 w-6 text-primary" />
                                Goals for {isEqual(selectedDate, startOfDay(new Date())) ? 'Today' : format(selectedDate, 'MMMM dd, yyyy')}
                            </CardTitle>
                            <CardDescription>
                                Set, track, and accomplish your daily targets.
                            </CardDescription>
                        </div>
                        {!isEqual(selectedDate, startOfDay(new Date())) && (
                            <Button onClick={() => setSelectedDate(startOfDay(new Date()))}>Jump to Today</Button>
                        )}
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-2 mb-4">
                        <Input 
                            placeholder="Add a new goal..."
                            value={newGoalText}
                            onChange={e => setNewGoalText(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleAddOrUpdateGoal()}
                            disabled={isPending}
                        />
                        <Button onClick={handleAddOrUpdateGoal} disabled={isPending || !newGoalText.trim()}>
                            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Add
                        </Button>
                    </div>

                    <div className="space-y-3">
                        {goalsForSelectedDate.length > 0 ? goalsForSelectedDate.map(goal => (
                            <div key={goal.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                                <Checkbox 
                                    id={`goal-${goal.id}`}
                                    checked={goal.is_completed}
                                    onCheckedChange={() => handleToggleCompletion(goal)}
                                    disabled={isPending}
                                />
                                <label htmlFor={`goal-${goal.id}`} className={cn("flex-1 text-sm", goal.is_completed && "line-through text-muted-foreground")}>
                                    {goal.goal_text}
                                </label>
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingGoal(goal)}><Edit className="h-4 w-4" /></Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                            <DialogTitle>Edit Goal</DialogTitle>
                                            <DialogDescription>Make changes to your goal below.</DialogDescription>
                                        </DialogHeader>
                                        <Textarea value={editingGoal?.goal_text || ''} onChange={e => setEditingGoal(g => g ? {...g, goal_text: e.target.value} : null)} className="min-h-[100px]" />
                                        <DialogFooter>
                                            <Button variant="outline" onClick={() => setEditingGoal(null)}>Cancel</Button>
                                            <Button onClick={handleAddOrUpdateGoal} disabled={isPending}>
                                                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                                Save Changes
                                            </Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteGoal(goal.id)} disabled={isPending}><Trash className="h-4 w-4" /></Button>
                            </div>
                        )) : (
                            <div className="text-center text-muted-foreground py-10">
                                <p>No goals set for this day.</p>
                                <p>Add one to get started!</p>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

             <Card>
                <CardHeader><CardTitle>Goal Analytics</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid gap-4 grid-cols-3 mb-6">
                    <Card>
                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total Goals Set</CardTitle></CardHeader>
                        <CardContent><p className="text-2xl font-bold">{analytics?.totalSet || 0}</p></CardContent>
                    </Card>
                     <Card>
                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total Completed</CardTitle></CardHeader>
                        <CardContent><p className="text-2xl font-bold">{analytics?.totalCompleted || 0}</p></CardContent>
                    </Card>
                     <Card>
                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Completion Rate</CardTitle></CardHeader>
                        <CardContent><p className="text-2xl font-bold">{analytics?.overallCompletionRate.toFixed(1) || 0}%</p></CardContent>
                    </Card>
                  </div>

                  <p className='text-sm font-medium text-muted-foreground mb-2'>Goals Set Over Time</p>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                         <AreaChart data={analytics?.chartData}>
                            <defs>
                                <linearGradient id="colorSet" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                </linearGradient>
                                 <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="hsl(var(--accent-foreground))" stopOpacity={0.3}/>
                                    <stop offset="95%" stopColor="hsl(var(--accent-foreground))" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false}/>
                            <RechartsTooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}/>
                            <Area type="monotone" dataKey="set" name="Set" stroke="hsl(var(--primary))" fill="url(#colorSet)" />
                            <Area type="monotone" dataKey="completed" name="Completed" stroke="hsl(var(--accent-foreground))" fill="url(#colorCompleted)" />
                        </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
            </Card>
        </div>
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>History</CardTitle>
                    <CardDescription>Select a date to view or add goals.</CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center">
                    <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={(date) => date && setSelectedDate(startOfDay(date))}
                        modifiers={{
                            allCompleted: date => {
                                const dateKey = format(date, 'yyyy-MM-dd');
                                const dayData = analytics?.goalsByDay[dateKey];
                                return dayData ? dayData.set > 0 && dayData.set === dayData.completed : false;
                            },
                            partialCompleted: date => {
                                const dateKey = format(date, 'yyyy-MM-dd');
                                const dayData = analytics?.goalsByDay[dateKey];
                                return dayData ? dayData.completed > 0 && dayData.completed < dayData.set : false;
                            },
                            noneCompleted: date => {
                                const dateKey = format(date, 'yyyy-MM-dd');
                                const dayData = analytics?.goalsByDay[dateKey];
                                return dayData ? dayData.completed === 0 && dayData.set > 0 : false;
                            }
                        }}
                        modifiersClassNames={{
                            allCompleted: 'all-completed',
                            partialCompleted: 'partial-completed',
                            noneCompleted: 'none-completed',
                        }}
                    />
                    <style>{`
                        .all-completed { background-color: #22c55e !important; color: white !important; border-radius: var(--radius-sm); }
                        .partial-completed { background-color: #f97316 !important; color: white !important; border-radius: var(--radius-sm); }
                        .none-completed { background-color: #ef4444 !important; color: white !important; border-radius: var(--radius-sm); }
                        .all-completed:hover, .partial-completed:hover, .none-completed:hover { opacity: 0.8; }
                    `}</style>
                </CardContent>
                 <CardFooter className="flex-col items-start gap-2 text-xs">
                     <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs">
                        <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full bg-[#22c55e]"></div>
                            <span>All Completed</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full bg-[#f97316]"></div>
                            <span>Partial</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full bg-[#ef4444]"></div>
                            <span>None Completed</span>
                        </div>
                    </div>
                </CardFooter>
            </Card>
            <Card>
                <CardHeader><CardTitle>Consistency</CardTitle><CardDescription>Goal completion status for the last 35 days.</CardDescription></CardHeader>
                <CardContent>
                    <Heatmap />
                </CardContent>
            </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

    