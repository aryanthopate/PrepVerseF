
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Play, Pause, Square, History, Timer, Loader2, Calendar as CalendarIcon, X as XIcon, Trash, Edit } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase-client';
import { Skeleton } from '@/components/ui/skeleton';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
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
import { format, formatDistanceToNowStrict } from 'date-fns';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { Chapter, Subject } from '@/hooks/use-progress-data';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { DateRange } from 'react-day-picker';
import { cn } from '@/lib/utils';
import { useFocusZone } from '@/context/focus-zone-context';


interface StudySession {
    id: number;
    start_time: string;
    end_time: string;
    duration: number; // in seconds
    goal_duration?: number; // in minutes
    subject_id?: number | null;
    chapter_id?: number | null;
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

    const {
        hours,
        setHours,
        minutes,
        setMinutes,
        seconds,
        setSeconds,
        time,
        isActive,
        isPaused,
        goalDurationInSeconds,
        startTimer,
        pauseTimer,
        stopTimer,
        selectedSubjectId,
        setSelectedSubjectId,
        selectedChapterId,
        setSelectedChapterId,
        isSaving,
    } = useFocusZone();
    
    // Filters
    const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
    const [subjectFilter, setSubjectFilter] = useState<string>('all');
    const [chapterFilter, setChapterFilter] = useState<string>('all');
    
    // Editing State
    const [editingSession, setEditingSession] = useState<StudySession | null>(null);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [editDuration, setEditDuration] = useState('');
    const [editSubjectId, setEditSubjectId] = useState<string | null>(null);
    const [editChapterId, setEditChapterId] = useState<string | null>(null);
    const [isEditSaving, setIsEditSaving] = useState(false);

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
    
    const displayHours = Math.floor(time / 3600);
    const displayMinutes = Math.floor((time % 3600) / 60);
    const displaySeconds = time % 60;
    const progress = goalDurationInSeconds > 0 ? ((goalDurationInSeconds - time) / goalDurationInSeconds) * 100 : 0;

     const subjectMap = useMemo(() => {
      if(!data?.subjects) return new Map<number, string>();
      return new Map(data.subjects.map(s => [s.id, s.name]));
    }, [data?.subjects]);
    
    const chapterMap = useMemo(() => {
      if (!data?.chapters) return new Map<number, {name: string, subjectId: number}>();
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
    
    const availableChapters = useMemo(() => {
        if (!selectedSubjectId) return [];
        return (data?.chapters || []).filter(c => c.subject_id === Number(selectedSubjectId));
    }, [data?.chapters, selectedSubjectId]);
    
    const editAvailableChapters = useMemo(() => {
        if (!editSubjectId) return [];
        return (data?.chapters || []).filter(c => c.subject_id === Number(editSubjectId));
    }, [data?.chapters, editSubjectId]);
    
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
        
        return logs.sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime());
    }, [data?.sessions, dateRange, subjectFilter, chapterFilter]);
    
    const handleTimeChange = (setter: React.Dispatch<React.SetStateAction<number>>, value: string, max: number) => {
        const num = parseInt(value, 10);
        if (isNaN(num) || num < 0) {
            setter(0);
        } else if (num > max) {
            setter(max);
        } else {
            setter(num);
        }
    };

    return (
        <DashboardLayout userRole="student">
            <div className="grid gap-6">
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Timer className="h-6 w-6 text-primary" />
                                Focus Zone
                            </CardTitle>
                            <CardDescription>Set a timer, eliminate distractions, and get to work.</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col items-center justify-center gap-8 py-10">
                            <div className="w-60 h-60">
                                <CircularProgressbar
                                    value={progress}
                                    text={`${String(displayHours).padStart(2, '0')}:${String(displayMinutes).padStart(2, '0')}:${String(displaySeconds).padStart(2, '0')}`}
                                    strokeWidth={6}
                                    styles={buildStyles({
                                        textColor: 'hsl(var(--foreground))',
                                        pathColor: 'hsl(var(--primary))',
                                        trailColor: 'hsl(var(--muted))',
                                        textSize: '16px'
                                    })}
                                />
                            </div>

                            <div className="flex items-center gap-4">
                                {!isActive ? (
                                    <Button size="lg" onClick={startTimer} disabled={isSaving}>
                                        <Play className="h-5 w-5 mr-2" /> Start
                                    </Button>
                                ) : (
                                    <>
                                        <Button size="lg" variant="outline" onClick={pauseTimer} disabled={isSaving}>
                                            {isPaused ? <Play className="h-5 w-5 mr-2" /> : <Pause className="h-5 w-5 mr-2" />}
                                            {isPaused ? 'Resume' : 'Pause'}
                                        </Button>
                                        <Button size="lg" variant="destructive" onClick={() => stopTimer(false)} disabled={isSaving}>
                                            {isSaving ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <Square className="h-5 w-5 mr-2" />}
                                            Stop & Save
                                        </Button>
                                    </>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Session Details</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <Label>Set Duration</Label>
                                    <div className="grid grid-cols-3 gap-2 mt-2">
                                        <div className='space-y-1'>
                                            <Label htmlFor="hours" className="text-xs text-muted-foreground">Hours</Label>
                                            <Input
                                                id="hours"
                                                type="number"
                                                value={hours}
                                                onChange={(e) => handleTimeChange(setHours, e.target.value, 99)}
                                                disabled={isActive}
                                            />
                                        </div>
                                         <div className='space-y-1'>
                                            <Label htmlFor="minutes" className="text-xs text-muted-foreground">Minutes</Label>
                                            <Input
                                                id="minutes"
                                                type="number"
                                                value={minutes}
                                                onChange={(e) => handleTimeChange(setMinutes, e.target.value, 59)}
                                                disabled={isActive}
                                            />
                                        </div>
                                         <div className='space-y-1'>
                                            <Label htmlFor="seconds" className="text-xs text-muted-foreground">Seconds</Label>
                                            <Input
                                                id="seconds"
                                                type="number"
                                                value={seconds}
                                                onChange={(e) => handleTimeChange(setSeconds, e.target.value, 59)}
                                                disabled={isActive}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label>Subject (Optional)</Label>
                                    <Select value={selectedSubjectId} onValueChange={setSelectedSubjectId} disabled={isActive}>
                                        <SelectTrigger><SelectValue placeholder="Select Subject" /></SelectTrigger>
                                        <SelectContent>
                                            {(data?.subjects || []).map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Chapter (Optional)</Label>
                                    <Select value={selectedChapterId} onValueChange={setSelectedChapterId} disabled={isActive || !selectedSubjectId}>
                                        <SelectTrigger><SelectValue placeholder="Select Chapter" /></SelectTrigger>
                                        <SelectContent>
                                            {availableChapters.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
                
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
                                {(dateRange || subjectFilter !== 'all' || chapterFilter !== 'all') && (
                                    <Button variant="ghost" size="sm" onClick={() => { setDateRange(undefined); setSubjectFilter('all'); setChapterFilter('all'); }}>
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
                                        <TableHead>Duration</TableHead>
                                        <TableHead>Subject</TableHead>
                                        <TableHead>Chapter</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {loading ? (
                                        <TableRow><TableCell colSpan={5} className="h-24 text-center">Loading history...</TableCell></TableRow>
                                    ) : filteredLogs.length > 0 ? filteredLogs.map(session => (
                                        <TableRow key={session.id}>
                                            <TableCell className="font-medium">
                                                {format(new Date(session.start_time), 'MMM dd, yyyy, hh:mm a')}
                                            </TableCell>
                                            <TableCell>
                                                {`${Math.floor(session.duration / 3600)} hr ${Math.floor((session.duration % 3600) / 60)} min`}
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
                                            <TableCell colSpan={5} className="h-24 text-center">
                                                No sessions found for the selected filters.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </CardContent>
                </Card>
                
                <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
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
                                <Label>Subject (Optional)</Label>
                                <Select value={editSubjectId || ''} onValueChange={(val) => { setEditSubjectId(val); setEditChapterId(null); }} disabled={isEditSaving}>
                                    <SelectTrigger><SelectValue placeholder="Select Subject" /></SelectTrigger>
                                    <SelectContent>
                                        {(data?.subjects || []).map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Chapter (Optional)</Label>
                                <Select value={editChapterId || ''} onValueChange={(val) => setEditChapterId(val)} disabled={isEditSaving || !editSubjectId}>
                                    <SelectTrigger><SelectValue placeholder="Select Chapter" /></SelectTrigger>
                                    <SelectContent>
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
        </DashboardLayout>
    );
}

    
