
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useFocusZone } from '@/context/focus-zone-context';
import { Chapter, Subject } from '@/hooks/use-progress-data';
import { Play, Pause, Square, Loader2, Timer as TimerIcon } from 'lucide-react';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface FocusZoneTimerProps {
    subjects: Subject[];
    chapters: Chapter[];
    onSessionSave: () => void;
}

export function FocusZoneTimer({ subjects, chapters, onSessionSave }: FocusZoneTimerProps) {
    const {
        timerMode, setTimerMode,
        hours, setHours,
        minutes, setMinutes,
        seconds, setSeconds,
        time,
        isActive, isPaused, isSaving,
        goalDurationInSeconds,
        selectedSubjectId, setSelectedSubjectId,
        selectedChapterId, setSelectedChapterId,
        startTimer, pauseTimer, stopTimer
    } = useFocusZone();
    
    useEffect(() => {
        if (!isSaving && isActive) {
            // When a save completes, this triggers a refetch on the parent page.
            onSessionSave();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isSaving]);

    const handleTimeChange = (setter: (val: number) => void, value: string, max: number) => {
        const num = parseInt(value, 10);
        if (isNaN(num) || num < 0) {
            setter(0);
        } else if (num > max) {
            setter(max);
        } else {
            setter(num);
        }
    };
    
    const displayHours = Math.floor(time / 3600);
    const displayMinutes = Math.floor((time % 3600) / 60);
    const displaySeconds = time % 60;
    
    const progress = useMemo(() => {
        if (timerMode === 'stopwatch' || goalDurationInSeconds === 0) return 0;
        return ((goalDurationInSeconds - time) / goalDurationInSeconds) * 100;
    }, [time, goalDurationInSeconds, timerMode]);
    
    const availableChapters = useMemo(() => {
        if (!selectedSubjectId) return [];
        return chapters.filter(c => String(c.subject_id) === selectedSubjectId);
    }, [chapters, selectedSubjectId]);

    const handleTabChange = (value: string) => {
        if (isActive) return;
        setTimerMode(value as 'timer' | 'stopwatch');
    }

    return (
        <>
            <Tabs value={timerMode} onValueChange={handleTabChange} className="w-full max-w-sm">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="timer" disabled={isActive}>Timer</TabsTrigger>
                    <TabsTrigger value="stopwatch" disabled={isActive}>Stopwatch</TabsTrigger>
                </TabsList>
                <TabsContent value="timer">
                     <div className="space-y-1 text-center mt-4">
                        <Label>Set Duration</Label>
                        <div className="grid grid-cols-3 gap-2 items-center">
                            <Input
                                id="hours"
                                type="number"
                                value={String(hours).padStart(2, '0')}
                                onChange={(e) => handleTimeChange(setHours, e.target.value, 99)}
                                disabled={isActive}
                                className="text-center text-lg h-12"
                            />
                            <span className="text-2xl font-bold">:</span>
                             <Input
                                id="minutes"
                                type="number"
                                value={String(minutes).padStart(2, '0')}
                                onChange={(e) => handleTimeChange(setMinutes, e.target.value, 59)}
                                disabled={isActive}
                                className="text-center text-lg h-12"
                            />
                        </div>
                    </div>
                </TabsContent>
                <TabsContent value="stopwatch">
                    <div className="text-center text-muted-foreground pt-8 pb-4">
                        <p>Timer will count up from 00:00:00.</p>
                    </div>
                </TabsContent>
            </Tabs>
            
            <div className="relative w-60 h-60 flex-shrink-0 my-8">
                <CircularProgressbar
                    value={timerMode === 'timer' ? progress : 0}
                    text={`${String(displayHours).padStart(2, '0')}:${String(displayMinutes).padStart(2, '0')}:${String(displaySeconds).padStart(2, '0')}`}
                    strokeWidth={6}
                    styles={buildStyles({
                        textColor: 'hsl(var(--foreground))',
                        pathColor: timerMode === 'timer' ? 'hsl(var(--primary))' : 'hsl(var(--muted))',
                        trailColor: 'hsl(var(--muted))',
                        textSize: '16px'
                    })}
                />
            </div>
               
            <div className="space-y-4 w-full max-w-sm">
                 <div className="space-y-2">
                    <Label>Subject (Optional)</Label>
                    <Select value={selectedSubjectId} onValueChange={(val) => {setSelectedSubjectId(val === 'none' ? '' : val); setSelectedChapterId('');}} disabled={isActive}>
                        <SelectTrigger><SelectValue placeholder="Select Subject" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            {subjects.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label>Chapter (Optional)</Label>
                    <Select value={selectedChapterId} onValueChange={(val) => setSelectedChapterId(val === 'none' ? '' : val)} disabled={isActive || !selectedSubjectId}>
                        <SelectTrigger><SelectValue placeholder="Select Chapter" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            {availableChapters.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>


            <div className="flex items-center gap-4 mt-8">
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
        </>
    );
}
