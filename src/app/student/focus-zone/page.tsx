
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Play, Pause, Square, History, Timer, Loader2, Calendar as CalendarIcon, X as XIcon, Trash, Edit, Brain } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { ScrollArea } from '@/components/ui/scroll-area';
import { format, formatDistanceToNowStrict, isToday } from 'date-fns';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { Chapter, Subject } from '@/hooks/use-progress-data';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { DateRange } from 'react-day-picker';
import { cn } from '@/lib/utils';
import { FocusZoneTimer } from '@/components/focus-zone-timer';
import { Badge } from '@/components/ui/badge';
import { useFocusZone } from '@/context/focus-zone-context';
import { Separator } from '@/components/ui/separator';

interface StudySession {
    id: number;
    start_time: string;
    end_time: string;
    duration: number; // in seconds
    goal_duration?: number; // in minutes
    subject_id?: number | null;
    chapter_id?: number | null;
    timer_mode: 'timer' | 'stopwatch';
}

interface FocusZoneData {
    sessions: StudySession[];
    subjects: Subject[] | null;
    chapters: Chapter[] | null;
}

export default function FocusZonePage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [data, setData] = useState<FocusZoneData | null>(null);
    const [loading, setLoading] = useState(true);
    
    // Filters
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
    const [subjectFilter, setSubjectFilter] = useState<string>('all');
    const [chapterFilter, setChapterFilter] = useState<string>('all');
    const [typeFilter, setTypeFilter] = useState<string>('all');
    
    // Editing State
    const [editingSession, setEditingSession] = useState<StudySession | null>(null);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [editDuration, setEditDuration] = useState('');
    const [editSubjectId, setEditSubjectId] = useState<string | null>(null);
    const [editChapterId, setEditChapterId] = useState<string | null>(null);
    const [editTimerMode, setEditTimerMode] = useState<'timer' | 'stopwatch'>('timer');
    const [isEditSaving, setIsEditSaving] = useState(false);

    // Focus Zone Context
    const {
        isActive,
        selectedSubjectId, setSelectedSubjectId,
        selectedChapterId, setSelectedChapterId,
    } = useFocusZone();

    const fetchData = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        const { data, error } = await supabase.rpc('get_focus_zone_data', { p_user_id: user.id });
        if (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch your session history.' });
        } else {
            setData(data);
        }
        setLoading(false);
    }, [user, toast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);
    
    useEffect(() => {
      if (editingSession) {
        setEditDuration(Math.round(editingSession.duration / 60).toString()); // to minutes
        setEditSubjectId(editingSession.subject_id ? String(editingSession.subject_id) : null);
        setEditChapterId(editingSession.chapter_id ? String(editingSession.chapter_id) : null);
        setEditTimerMode(editingSession.timer_mode);
        setIsEditDialogOpen(true);
      } else {
        setIsEditDialogOpen(false);
      }
    }, [editingSession]);


    const handleDeleteSession = async (sessionId: number) => {
        if (!user) return;
        
        try {
            const { error } = await supabase.rpc('delete_study_session', {
                p_session_id: sessionId,
                p_user_id: user.id
            });
            if (error) throw error;
            toast({ title: "Session Deleted", description: "The study session has been removed from your history." });
            await fetchData();
        } catch (error: any) {
            toast({ variant: 'destructive', title: "Error", description: `Could not delete session. ${error.message}` });
        }
    };
    
    const handleSaveChanges = async () => {
      if (!editingSession || !user) return;
      
      const durationInSeconds = Number(editDuration) * 60;
      if (isNaN(durationInSeconds) || durationInSeconds <= 0) {
        toast({ variant: 'destructive', title: 'Invalid Duration', description: 'Please enter a valid duration in minutes.' });
        return;
      }
      
      setIsEditSaving(true);
      try {
        const { error } = await supabase.rpc('update_study_session', {
          p_session_id: editingSession.id,
          p_user_id: user.id,
          p_duration: durationInSeconds,
          p_subject_id: editSubjectId ? Number(editSubjectId) : null,
          p_chapter_id: editChapterId ? Number(editChapterId) : null,
          p_timer_mode: editTimerMode,
        });
        if (error) throw error;
        toast({ title: "Session Updated" });
        setEditingSession(null);
        await fetchData();
      } catch (error: any) {
        toast({ variant: 'destructive', title: 'Update Failed', description: error.message });
      } finally {
        setIsEditSaving(false);
      }
    };
    
    const subjectMap = useMemo(() => {
      if(!data?.subjects) return new Map<number, string>();
      return new Map(data.subjects.map(s => [s.id, s.name]));
    }, [data?.subjects]);
    
    const chapterMap = useMemo(() => {
      if (!data?.chapters) return new Map<number, {name: string, subject_id: number}>();
      return new Map(data.chapters.map(c => [c.id, { name: c.name, subject_id: c.subject_id }]));
    }, [data?.chapters]);
    
    const chartData = useMemo(() => {
        if (!data?.sessions) return [];
        
        const sessionsByDay = data.sessions.reduce((acc, session) => {
            const date = format(new Date(session.start_time), 'yyyy-MM-dd');
            if (!acc[date]) {
                acc[date] = 0;
            }
            acc[date] += session.duration / 60; // convert to minutes
            return acc;
        }, {} as Record<string, number>);
        
        return Object.entries(sessionsByDay)
            .map(([date, totalMinutes]) => ({ date, totalMinutes: Math.round(totalMinutes) }))
            .sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime())
            .slice(-30); // Last 30 days
            
    }, [data]);
    
    const editAvailableChapters = useMemo(() => {
        if (!editSubjectId) return [];
        return (data?.chapters || []).filter(c => c.subject_id === Number(editSubjectId));
    }, [data?.chapters, editSubjectId]);

    const contextAvailableChapters = useMemo(() => {
        if (!selectedSubjectId) return [];
        return (data?.chapters || []).filter(c => String(c.subject_id) === selectedSubjectId);
    }, [data?.chapters, selectedSubjectId]);
    
    const filterAvailableChapters = useMemo(() => {
        if (subjectFilter === 'all') return [];
        return (data?.chapters || []).filter(c => c.subject_id === Number(subjectFilter));
    }, [data?.chapters, subjectFilter]);

    const filteredLogs = useMemo(() => {
        if (!data?.sessions) return [];

        let logs = data.sessions;
        
        if (dateRange?.from) {
            logs = logs.filter(log => {
                const logDate = new Date(log.start_time);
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
            logs = logs.filter(log => log.subject_id === subjectId);
        }
        
        if(chapterFilter !== 'all') {
            const chapterId = Number(chapterFilter);
            logs = logs.filter(log => log.chapter_id === chapterId);
        }

        if (typeFilter !== 'all') {
          logs = logs.filter(log => log.timer_mode === typeFilter);
        }
        
        return logs.sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());
    }, [data?.sessions, dateRange, subjectFilter, chapterFilter, typeFilter]);

    const todaysSessions = useMemo(() => {
        if (!data?.sessions) return [];
        return data.sessions.filter(session => isToday(new Date(session.start_time)))
            .sort((a,b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());
    }, [data?.sessions]);

    const totalTimeToday = useMemo(() => {
        const totalSeconds = todaysSessions.reduce((sum, session) => sum + session.duration, 0);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        return { hours, minutes };
    }, [todaysSessions]);

    return (
        <DashboardLayout userRole="student">
            <Card className="border p-6">
                <div className="grid gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Timer className="h-6 w-6 text-primary" />
                                Focus Zone
                            </CardTitle>
                            <CardDescription>Set a timer, eliminate distractions, and get to work.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid lg:grid-cols-2 gap-8">
                            <FocusZoneTimer onSessionSave={fetchData} />
                            <Card className="bg-muted/50">
                                <CardHeader>
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                            <Brain className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <CardTitle className="text-xl">Configure Your Focus</CardTitle>
                                            <p className="text-sm text-muted-foreground">{format(new Date(), 'PPPP')}</p>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Subject (Optional)</Label>
                                        <p className="text-xs text-muted-foreground">Select a subject to tag this session.</p>
                                        <Select value={selectedSubjectId} onValueChange={(val) => {setSelectedSubjectId(val === 'none' ? '' : val); setSelectedChapterId('');}} disabled={isActive}>
                                            <SelectTrigger><SelectValue placeholder="Select Subject" /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">None</SelectItem>
                                                {(data?.subjects || []).map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Chapter (Optional)</Label>
                                        <p className="text-xs text-muted-foreground">Select a specific chapter.</p>
                                        <Select value={selectedChapterId} onValueChange={(val) => setSelectedChapterId(val === 'none' ? '' : val)} disabled={isActive || !selectedSubjectId}>
                                            <SelectTrigger><SelectValue placeholder="Select Chapter" /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">None</SelectItem>
                                                {contextAvailableChapters.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <Separator className="my-4" />
                                    <div>
                                        <div className="flex justify-between items-baseline mb-2">
                                            <h4 className="font-semibold text-sm">Today's Sessions</h4>
                                            <p className="text-sm text-muted-foreground font-medium">
                                                Total: {totalTimeToday.hours > 0 && `${totalTimeToday.hours}h `}{totalTimeToday.minutes}m
                                            </p>
                                        </div>
                                        <ScrollArea className="h-28">
                                            <div className="space-y-2 pr-4">
                                                {todaysSessions.length > 0 ? todaysSessions.map(session => {
                                                    const chapter = session.chapter_id ? chapterMap.get(session.chapter_id) : null;
                                                    const subject = chapter ? subjectMap.get(chapter.subject_id) : session.subject_id ? subjectMap.get(session.subject_id) : null;
                                                    
                                                    const sessionHours = Math.floor(session.duration / 3600);
                                                    const sessionMinutes = Math.floor((session.duration % 3600) / 60);

                                                    return (
                                                        <div key={session.id} className="text-xs p-2 rounded-md bg-background/50 flex justify-between items-center">
                                                            <div>
                                                                <p className="font-semibold capitalize">{subject ? `${subject}${chapter ? `: ${chapter.name}` : ''}` : 'General Focus'}</p>
                                                                <Badge variant={session.timer_mode === 'timer' ? 'default' : 'secondary'} className="capitalize mt-1 text-[10px] h-4">{session.timer_mode}</Badge>
                                                            </div>
                                                            <p className="font-mono font-medium">
                                                                {sessionHours > 0 && `${sessionHours}h `}{sessionMinutes}m
                                                            </p>
                                                        </div>
                                                    )
                                                }) : (
                                                    <div className="text-center text-xs text-muted-foreground pt-8">
                                                        <p>No sessions logged today.</p>
                                                    </div>
                                                )}
                                            </div>
                                        </ScrollArea>
                                    </div>
                                </CardContent>
                            </Card>
                        </CardContent>
                    </Card>
                    
                    <Card className="lg:col-span-3">
                        <CardHeader>
                            <CardTitle>Focus Trend</CardTitle>
                            <CardDescription>Your total focus time (in minutes) over the last 30 days.</CardDescription>
                        </CardHeader>
                        <CardContent className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={chartData}>
                                    <defs>
                                        <linearGradient id="colorFocus" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                    <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(str) => format(new Date(str), 'MMM d')} />
                                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} unit="m" />
                                    <RechartsTooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}/>
                                    <Area type="monotone" dataKey="totalMinutes" name="Minutes" stroke="hsl(var(--primary))" fill="url(#colorFocus)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                    
                    <Card>
                        <CardHeader>
                            <div className='flex flex-wrap items-center justify-between gap-4'>
                                <div>
                                    <CardTitle>Session History</CardTitle>
                                    <CardDescription>A detailed log of all your focus sessions.</CardDescription>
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
                                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                                        <SelectTrigger className="w-[150px]">
                                            <SelectValue placeholder="Filter by type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Types</SelectItem>
                                            <SelectItem value="timer">Timer</SelectItem>
                                            <SelectItem value="stopwatch">Stopwatch</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Select value={subjectFilter} onValueChange={(value) => { setSubjectFilter(value); setChapterFilter('all'); }}>
                                        <SelectTrigger className="w-[180px]">
                                            <SelectValue placeholder="Filter by subject" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Subjects</SelectItem>
                                            {(data?.subjects || []).map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <Select value={chapterFilter} onValueChange={setChapterFilter} disabled={subjectFilter === 'all'}>
                                        <SelectTrigger className="w-[180px]">
                                            <SelectValue placeholder="Filter by chapter" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Chapters</SelectItem>
                                            {filterAvailableChapters.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    {(dateRange || subjectFilter !== 'all' || chapterFilter !== 'all' || typeFilter !== 'all') && (
                                        <Button variant="ghost" size="sm" onClick={() => { setDateRange(undefined); setSubjectFilter('all'); setChapterFilter('all'); setTypeFilter('all'); }}>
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
                                            <TableHead>Type</TableHead>
                                            <TableHead>Duration</TableHead>
                                            <TableHead>Subject</TableHead>
                                            <TableHead>Chapter</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loading ? (
                                            <TableRow><TableCell colSpan={6} className="h-24 text-center">Loading history...</TableCell></TableRow>
                                        ) : filteredLogs.length > 0 ? filteredLogs.map(session => (
                                            <TableRow key={session.id}>
                                                <TableCell className="font-medium">
                                                    {format(new Date(session.start_time), 'MMM dd, yyyy, hh:mm a')}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant={session.timer_mode === 'timer' ? 'default' : 'secondary'} className="capitalize">{session.timer_mode}</Badge>
                                                </TableCell>
                                                <TableCell>
                                                    {`${Math.floor(session.duration / 3600)}h ${Math.floor((session.duration % 3600) / 60)}m`}
                                                </TableCell>
                                                <TableCell>{session.subject_id ? subjectMap.get(session.subject_id) : '-'}</TableCell>
                                                <TableCell>{session.chapter_id ? chapterMap.get(session.chapter_id)?.name : '-'}</TableCell>
                                                <TableCell className="text-right">
                                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingSession(session)}>
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                                                <Trash className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    This action cannot be undone. This will permanently delete this study session from your history.
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleDeleteSession(session.id)}>Delete</AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </TableCell>
                                            </TableRow>
                                        )) : (
                                            <TableRow>
                                                <TableCell colSpan={6} className="h-24 text-center">
                                                    No sessions found for the selected filters.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                    
                    <Dialog open={isEditDialogOpen} onOpenChange={(isOpen) => {
                        setIsEditDialogOpen(isOpen);
                        if (!isOpen) {
                            setEditingSession(null);
                        }
                    }}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Edit Study Session</DialogTitle>
                                <DialogDescription>
                                    Update the details for your study session on {editingSession ? format(new Date(editingSession.start_time), 'PPP') : ''}.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                    <Label htmlFor="edit-duration">Duration (in minutes)</Label>
                                    <Input 
                                        id="edit-duration"
                                        type="number"
                                        value={editDuration}
                                        onChange={(e) => setEditDuration(e.target.value)}
                                        disabled={isEditSaving}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Type</Label>
                                    <Select value={editTimerMode} onValueChange={(val) => setEditTimerMode(val as 'timer' | 'stopwatch')} disabled={isEditSaving}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="timer">Timer</SelectItem>
                                            <SelectItem value="stopwatch">Stopwatch</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Subject (Optional)</Label>
                                    <Select value={editSubjectId || ''} onValueChange={(val) => { setEditSubjectId(val === 'none' ? null : val); setEditChapterId(null); }} disabled={isEditSaving}>
                                        <SelectTrigger><SelectValue placeholder="Select Subject" /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">None</SelectItem>
                                            {(data?.subjects || []).map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Chapter (Optional)</Label>
                                    <Select value={editChapterId || ''} onValueChange={(val) => setEditChapterId(val === 'none' ? null : val)} disabled={isEditSaving || !editSubjectId}>
                                        <SelectTrigger><SelectValue placeholder="Select Chapter" /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">None</SelectItem>
                                            {editAvailableChapters.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" onClick={() => setEditingSession(null)}>Cancel</Button>
                                <Button onClick={handleSaveChanges} disabled={isEditSaving}>
                                    {isEditSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                    Save Changes
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </Card>
        </DashboardLayout>
    );
}

    
