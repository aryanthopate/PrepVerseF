
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { CalendarClock, ArrowRight, CheckCircle } from 'lucide-react';
import { format, startOfDay, differenceInMinutes } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from './ui/scroll-area';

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

export function useTodaySchedule() {
    const { user } = useAuth();
    const [scheduleData, setScheduleData] = useState<ScheduleData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 60000); // Update every minute
        return () => clearInterval(timer);
    }, []);

    const fetchScheduleData = useCallback(async () => {
        if (!user) {
            setScheduleData(null);
            setIsLoading(false);
            return;
        }
        setIsLoading(true);
        const { data, error } = await supabase.rpc('get_schedule_data', { p_user_id: user.id });
        if (error) {
            console.error("Error fetching schedule data for hook:", error);
            setScheduleData(null);
        } else {
            setScheduleData(data);
        }
        setIsLoading(false);
    }, [user]);

    useEffect(() => {
        fetchScheduleData();
    }, [fetchScheduleData]);

    const { todaysSchedule, isNextTaskSoon } = useMemo(() => {
        if (!scheduleData) return { todaysSchedule: [], isNextTaskSoon: false };

        const todayKey = format(new Date(), 'yyyy-MM-dd');
        const todayOverrides = scheduleData.overrides.filter(ov => ov.date === todayKey);
        const schedule = (todayOverrides.length > 0 ? todayOverrides : scheduleData.templates).sort((a, b) => a.start_time.localeCompare(b.start_time));
        
        const nextTask = schedule.find(item => {
             const [hours, minutes] = item.start_time.split(':').map(Number);
             const taskStartTime = startOfDay(currentTime);
             taskStartTime.setHours(hours, minutes);
             return taskStartTime > currentTime;
        });

        let nextTaskIsSoon = false;
        if (nextTask) {
            const [hours, minutes] = nextTask.start_time.split(':').map(Number);
            const taskStartTime = startOfDay(currentTime);
            taskStartTime.setHours(hours, minutes);
            const minutesUntilNext = differenceInMinutes(taskStartTime, currentTime);
            if (minutesUntilNext > 0 && minutesUntilNext <= 15) {
                nextTaskIsSoon = true;
            }
        }
        
        return { todaysSchedule: schedule, isNextTaskSoon: nextTaskIsSoon };
    }, [scheduleData, currentTime]);

    return { scheduleData, todaysSchedule, isLoading, isNextTaskSoon, currentTime };
}


interface TodaySchedulePopoverProps {
    isNextTaskSoon: boolean;
}

export function TodaySchedulePopover({ isNextTaskSoon }: TodaySchedulePopoverProps) {
    const { todaysSchedule, isLoading, currentTime } = useTodaySchedule();

    const formatTime = (timeStr: string) => {
        const [hour, minute] = timeStr.split(':');
        const hourNum = parseInt(hour, 10);
        const ampm = hourNum >= 12 ? 'PM' : 'AM';
        const formattedHour = hourNum % 12 === 0 ? 12 : hourNum % 12;
        return `${formattedHour}:${minute} ${ampm}`;
    }
    
    const currentTimeFormatted = format(currentTime, 'HH:mm');

    const scheduleWithStatus = useMemo(() => {
        let upcomingFound = false;
        const processed = todaysSchedule.map(item => {
            const isOngoing = currentTimeFormatted >= item.start_time && currentTimeFormatted < item.end_time;
            const isUpcoming = currentTimeFormatted < item.start_time;
            const isPast = currentTimeFormatted >= item.end_time;
            let isNext = false;

            if (isUpcoming && !upcomingFound) {
                isNext = true;
                upcomingFound = true;
            }

            return { ...item, isOngoing, isUpcoming, isPast, isNext };
        });

        // Sort so that past items are at the bottom
        return processed.sort((a, b) => {
            if (a.isPast && !b.isPast) return 1;
            if (!a.isPast && b.isPast) return -1;
            return a.start_time.localeCompare(b.start_time);
        });
    }, [todaysSchedule, currentTimeFormatted]);


    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className={cn("relative rounded-full bg-secondary/50", isNextTaskSoon && "animate-wiggle")}>
                    <CalendarClock className="h-5 w-5" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80">
                <div className="grid gap-4">
                    <div className="space-y-1">
                        <h4 className="font-medium leading-none">Today's Schedule</h4>
                        <p className="text-sm text-muted-foreground">
                            Your timetable for {format(new Date(), 'MMMM dd')}.
                        </p>
                    </div>
                    <ScrollArea className="h-64">
                        <div className="grid gap-2 pr-4">
                            {isLoading ? (
                                <p className="text-sm text-muted-foreground text-center py-4">Loading schedule...</p>
                            ) : scheduleWithStatus.length > 0 ? (
                                <div className="relative border-l-2 border-border/50">
                                {scheduleWithStatus.map((item, index) => (
                                    <div
                                        key={index}
                                        className={cn(
                                            "relative grid grid-cols-1 items-start pl-6 pb-6 last:pb-2",
                                            item.isNext && isNextTaskSoon && "animate-wiggle"
                                        )}
                                    >
                                        <div className={cn(
                                            "absolute -left-[5.5px] top-1 flex h-[9px] w-[9px] rounded-full ring-4 ring-background",
                                            item.isOngoing && "bg-green-500",
                                            item.isUpcoming && "bg-orange-500",
                                            item.isPast && "bg-border"
                                        )} />

                                        {item.isPast && (
                                            <div className="absolute -left-[5.5px] top-1 flex h-[9px] w-[9px] items-center justify-center rounded-full bg-green-500 ring-4 ring-background">
                                                <CheckCircle className="h-4 w-4 text-background" strokeWidth={3}/>
                                            </div>
                                        )}

                                        <div className="grid gap-1">
                                            <p className={cn("text-xs font-medium",
                                               item.isOngoing ? "text-green-500" : item.isUpcoming ? "text-orange-500" : "text-muted-foreground",
                                            )}>
                                                {formatTime(item.start_time)} - {formatTime(item.end_time)}
                                            </p>
                                            <p className={cn("font-medium text-sm",
                                                item.isPast && "text-muted-foreground line-through"
                                            )}>
                                                {item.activity}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                                </div>
                            ) : (
                                <div className="text-center text-muted-foreground py-10">
                                    <p>No schedule set for today.</p>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                    <Button asChild size="sm" className="w-full">
                        <Link href="/student/timetable">
                            Manage Full Timetable <ArrowRight className="ml-2 h-4 w-4" />
                        </Link>
                    </Button>
                </div>
            </PopoverContent>
        </Popover>
    );
}
