
"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Calendar as CalendarIcon, Clock, Plus, Trash, Edit, Save, X } from 'lucide-react';
import { format, startOfDay } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

interface ScheduleItem {
    id?: number;
    start_time: string;
    end_time: string;
    activity: string;
}

interface ScheduleData {
    templates: ScheduleItem[];
    overrides: (ScheduleItem & { date: string })[];
}

const TimeDisplay = ({ timeStr }: { timeStr: string }) => {
    if (!timeStr) return null;
    const [hour, minute] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(hour, minute);
    return <span className="font-mono text-sm">{format(date, 'h:mm a')}</span>;
};


export default function TimetablePage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [data, setData] = useState<ScheduleData | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
    const [isEditingDefault, setIsEditingDefault] = useState(false);
    const [isEditingOverride, setIsEditingOverride] = useState(false);

    const [defaultSchedule, setDefaultSchedule] = useState<ScheduleItem[]>([]);
    const [overrideSchedule, setOverrideSchedule] = useState<ScheduleItem[]>([]);

    const fetchData = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        const { data: scheduleData, error } = await supabase.rpc('get_schedule_data', { p_user_id: user.id });
        if (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch schedule data.' });
            setData(null);
        } else {
            setData(scheduleData);
        }
        setLoading(false);
    }, [user, toast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);
    
    const scheduleForSelectedDate = useMemo(() => {
        if (!data) return [];
        const dateKey = format(selectedDate, 'yyyy-MM-dd');
        const dayOverrides = data.overrides.filter(ov => ov.date === dateKey);

        if (dayOverrides.length > 0) {
            return dayOverrides.sort((a, b) => a.start_time.localeCompare(b.start_time));
        }
        return data.templates.sort((a, b) => a.start_time.localeCompare(b.start_time));
    }, [data, selectedDate]);

    useEffect(() => {
        if (data) {
            setDefaultSchedule(data.templates.map(t => ({...t})));
        }
    }, [data, isEditingDefault]);
    
    useEffect(() => {
        setOverrideSchedule(scheduleForSelectedDate.map(t => ({...t})));
    }, [scheduleForSelectedDate, isEditingOverride]);
    
    const handleUpdateItem = (index: number, field: keyof ScheduleItem, value: string, type: 'default' | 'override') => {
        const schedule = type === 'default' ? defaultSchedule : overrideSchedule;
        const setSchedule = type === 'default' ? setDefaultSchedule : setOverrideSchedule;
        const updatedSchedule = [...schedule];
        updatedSchedule[index] = { ...updatedSchedule[index], [field]: value };
        setSchedule(updatedSchedule);
    };

    const handleAddItem = (type: 'default' | 'override') => {
        const schedule = type === 'default' ? defaultSchedule : overrideSchedule;
        const setSchedule = type === 'default' ? setDefaultSchedule : setOverrideSchedule;
        setSchedule([...schedule, { start_time: '09:00', end_time: '10:00', activity: '' }]);
    };
    
    const handleRemoveItem = (index: number, type: 'default' | 'override') => {
        const schedule = type === 'default' ? defaultSchedule : overrideSchedule;
        const setSchedule = type === 'default' ? setDefaultSchedule : setOverrideSchedule;
        setSchedule(schedule.filter((_, i) => i !== index));
    };
    
    const handleSaveChanges = async (type: 'default' | 'override') => {
        if (!user) return;
        setLoading(true);

        const scheduleToSave = type === 'default' ? defaultSchedule : overrideSchedule;
        
        try {
            if (type === 'default') {
                const { error } = await supabase.rpc('save_schedule_template', {
                    p_user_id: user.id,
                    p_items: scheduleToSave
                });
                if (error) throw error;
                setIsEditingDefault(false);
            } else {
                 const { error } = await supabase.rpc('save_schedule_overrides_for_day', {
                    p_user_id: user.id,
                    p_date: format(selectedDate, 'yyyy-MM-dd'),
                    p_items: scheduleToSave
                });
                if (error) throw error;
                setIsEditingOverride(false);
            }
            toast({ title: 'Schedule Saved!' });
            await fetchData();
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Save Failed', description: error.message });
        } finally {
            setLoading(false);
        }
    };
    
    const renderSchedule = (schedule: ScheduleItem[], isEditing: boolean, type: 'default' | 'override') => (
        <div className="space-y-3">
            {isEditing && (
                <p className="text-xs text-muted-foreground text-center bg-muted p-2 rounded-md">
                    Please enter time in 24-hour format (e.g., 14:00 for 2 PM).
                </p>
            )}
            {schedule.map((item, index) => (
                <div key={index} className="flex flex-col sm:flex-row items-center gap-2 p-2 rounded-md bg-muted/50">
                    {isEditing ? (
                        <div className="flex items-center gap-2">
                           <Input type="time" value={item.start_time} onChange={(e) => handleUpdateItem(index, 'start_time', e.target.value, type)} className="w-28 bg-background"/>
                           <span className="text-muted-foreground">-</span>
                           <Input type="time" value={item.end_time} onChange={(e) => handleUpdateItem(index, 'end_time', e.target.value, type)} className="w-28 bg-background"/>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 font-medium sm:w-56 justify-center">
                           <TimeDisplay timeStr={item.start_time} />
                           <span>-</span>
                           <TimeDisplay timeStr={item.end_time} />
                        </div>
                    )}
                    <Input placeholder="Activity..." value={item.activity} onChange={(e) => handleUpdateItem(index, 'activity', e.target.value, type)} readOnly={!isEditing} className="bg-background read-only:border-transparent read-only:px-2 read-only:font-medium flex-1"/>
                    {isEditing && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleRemoveItem(index, type)}>
                            <Trash className="h-4 w-4"/>
                        </Button>
                    )}
                </div>
            ))}
            {schedule.length === 0 && !isEditing && (
                <div className="text-center py-10 text-muted-foreground">
                    <p>No schedule set. {isEditingOverride ? "It's following the default template." : ""}</p>
                </div>
            )}
             {isEditing && (
                <Button variant="outline" size="sm" onClick={() => handleAddItem(type)}>
                    <Plus className="h-4 w-4 mr-2"/> Add Time Slot
                </Button>
            )}
        </div>
    );

    const CalendarView = () => (
        <Card>
            <CardHeader>
            <CardTitle>Select a Date</CardTitle>
            <CardDescription>View or edit the schedule for a specific day.</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center">
            <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(startOfDay(date))}
            />
            </CardContent>
        </Card>
    );

    if (loading && !data) {
        return <DashboardLayout userRole="student"><Skeleton className="h-[500px] w-full" /></DashboardLayout>;
    }

    return (
        <DashboardLayout userRole="student">
            <div className="flex justify-end mb-4 lg:hidden">
                 <Sheet>
                    <SheetTrigger asChild>
                         <Button variant="outline">
                            <CalendarIcon className="h-4 w-4 mr-2"/>
                            View Calendar
                        </Button>
                    </SheetTrigger>
                    <SheetContent>
                        <CalendarView />
                    </SheetContent>
                </Sheet>
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Default Daily Schedule</CardTitle>
                            <CardDescription>This is your standard timetable for every day unless you set a specific override.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {renderSchedule(isEditingDefault ? defaultSchedule : (data?.templates || []), isEditingDefault, 'default')}
                        </CardContent>
                        <CardContent>
                            {!isEditingDefault ? (
                                <Button onClick={() => setIsEditingDefault(true)}><Edit className="h-4 w-4 mr-2"/> Edit Default Schedule</Button>
                            ) : (
                                <div className="flex gap-2">
                                    <Button onClick={() => handleSaveChanges('default')} disabled={loading}>
                                        {loading ? <><Save className="h-4 w-4 mr-2 animate-spin"/> Saving...</> : <><Save className="h-4 w-4 mr-2"/> Save Changes</>}
                                    </Button>
                                    <Button variant="outline" onClick={() => setIsEditingDefault(false)}><X className="h-4 w-4 mr-2"/> Cancel</Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Schedule for {format(selectedDate, 'PPP')}</CardTitle>
                            <CardDescription>
                               {scheduleForSelectedDate.length > 0 && data?.overrides.some(ov => ov.date === format(selectedDate, 'yyyy-MM-dd'))
                                ? "This day has a specific schedule."
                                : "This day is following the default schedule. Edit to create an override."
                               }
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {renderSchedule(isEditingOverride ? overrideSchedule : scheduleForSelectedDate, isEditingOverride, 'override')}
                        </CardContent>
                         <CardContent>
                            {!isEditingOverride ? (
                                <Button onClick={() => setIsEditingOverride(true)}><Edit className="h-4 w-4 mr-2"/> Edit This Day's Schedule</Button>
                            ) : (
                                <div className="flex gap-2">
                                    <Button onClick={() => handleSaveChanges('override')} disabled={loading}>
                                       {loading ? <><Save className="h-4 w-4 mr-2 animate-spin"/> Saving...</> : <><Save className="h-4 w-4 mr-2"/> Save Override</>}
                                    </Button>
                                    <Button variant="outline" onClick={() => setIsEditingOverride(false)}><X className="h-4 w-4 mr-2"/> Cancel</Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
                <div className="hidden lg:block space-y-6">
                    <CalendarView />
                </div>
            </div>
        </DashboardLayout>
    );
}
