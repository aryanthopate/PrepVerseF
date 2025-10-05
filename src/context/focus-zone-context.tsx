
"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { useAuth } from './auth-context';
import { supabase } from '@/lib/supabase-client';
import { useToast } from '@/hooks/use-toast';

type TimerMode = 'timer' | 'stopwatch';

interface FocusZoneContextType {
    timerMode: TimerMode;
    setTimerMode: (mode: TimerMode) => void;
    hours: number;
    setHours: (h: number) => void;
    minutes: number;
    setMinutes: (m: number) => void;
    seconds: number;
    setSeconds: (s: number) => void;
    time: number;
    isActive: boolean;
    isPaused: boolean;
    isSaving: boolean;
    goalDurationInSeconds: number;
    selectedSubjectId: string;
    setSelectedSubjectId: (id: string) => void;
    selectedChapterId: string;
    setSelectedChapterId: (id: string) => void;
    startTimer: () => void;
    pauseTimer: () => void;
    stopTimer: (finished: boolean) => Promise<void>;
}

const FocusZoneContext = createContext<FocusZoneContextType | undefined>(undefined);

interface TimerState {
    goalDuration: number;
    startTime: number | null;
    pauseTime: number | null;
    accumulatedPauseDuration: number;
    isActive: boolean;
    isPaused: boolean;
    selectedSubjectId: string;
    selectedChapterId: string;
    timerMode: TimerMode;
}

export const FocusZoneProvider = ({ children }: { children: ReactNode }) => {
    const { user } = useAuth();
    const { toast } = useToast();

    const [timerMode, setTimerMode] = useState<TimerMode>('timer');
    const [hours, setHours] = useState(0);
    const [minutes, setMinutes] = useState(0);
    const [seconds, setSeconds] = useState(0);
    
    const goalDurationInSeconds = useMemo(() => (hours * 3600) + (minutes * 60) + seconds, [hours, minutes, seconds]);

    const [time, setTime] = useState(goalDurationInSeconds);
    const [isActive, setIsActive] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const [selectedSubjectId, setSelectedSubjectId] = useState('');
    const [selectedChapterId, setSelectedChapterId] = useState('');

    const saveStateToLocalStorage = (state: Partial<TimerState>) => {
        try {
            const currentState = JSON.parse(localStorage.getItem('focusTimerState') || '{}');
            localStorage.setItem('focusTimerState', JSON.stringify({ ...currentState, ...state }));
        } catch (error) {
            console.error("Could not save timer state to localStorage", error);
        }
    };

    useEffect(() => {
        try {
            const savedStateJSON = localStorage.getItem('focusTimerState');
            if (savedStateJSON) {
                const savedState: TimerState = JSON.parse(savedStateJSON);
                
                if (savedState.isActive && savedState.startTime) {
                    const now = Date.now();
                    const accumulatedPause = savedState.isPaused && savedState.pauseTime
                        ? savedState.accumulatedPauseDuration + (now - savedState.pauseTime)
                        : savedState.accumulatedPauseDuration;

                    const elapsed = Math.floor((now - savedState.startTime - accumulatedPause) / 1000);

                    if (savedState.timerMode === 'timer') {
                        const remainingTime = savedState.goalDuration - elapsed;
                        if (remainingTime > 0) {
                            setTime(remainingTime);
                            setHours(Math.floor(savedState.goalDuration / 3600));
                            setMinutes(Math.floor((savedState.goalDuration % 3600) / 60));
                            setSeconds(savedState.goalDuration % 60);
                        } else {
                            localStorage.removeItem('focusTimerState');
                            return;
                        }
                    } else { // stopwatch
                        setTime(elapsed);
                    }

                    setIsActive(true);
                    setIsPaused(savedState.isPaused);
                    setTimerMode(savedState.timerMode);
                    setSelectedSubjectId(savedState.selectedSubjectId || '');
                    setSelectedChapterId(savedState.selectedChapterId || '');
                }
            }
        } catch (error) {
            console.error("Could not load timer state from localStorage", error);
            localStorage.removeItem('focusTimerState');
        }
    }, []);

    useEffect(() => {
        let interval: NodeJS.Timeout | null = null;
        if (isActive && !isPaused) {
            interval = setInterval(() => {
                if (timerMode === 'timer') {
                     setTime((prevTime) => {
                        if (prevTime > 1) {
                            return prevTime - 1;
                        }
                        stopTimer(true); // Timer finished
                        return 0;
                    });
                } else { // stopwatch
                    setTime(prevTime => prevTime + 1);
                }
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isActive, isPaused, timerMode]);

    const startTimer = () => {
        if (timerMode === 'timer' && goalDurationInSeconds <= 0) {
            toast({ variant: 'destructive', title: 'Invalid duration', description: 'Please set a duration greater than 0.' });
            return;
        }
        setIsActive(true);
        setIsPaused(false);
        setTime(timerMode === 'timer' ? goalDurationInSeconds : 0);
        const startTime = Date.now();
        saveStateToLocalStorage({
            goalDuration: goalDurationInSeconds,
            startTime,
            pauseTime: null,
            accumulatedPauseDuration: 0,
            isActive: true,
            isPaused: false,
            selectedSubjectId,
            selectedChapterId,
            timerMode,
        });
    };

    const pauseTimer = () => {
        const currentlyPaused = !isPaused;
        setIsPaused(currentlyPaused);
        const savedState = JSON.parse(localStorage.getItem('focusTimerState') || '{}');
        if (currentlyPaused) {
            // Going into pause
            saveStateToLocalStorage({ pauseTime: Date.now(), isPaused: true });
        } else {
            // Resuming from pause
            const pauseDuration = Date.now() - (savedState.pauseTime || Date.now());
            const newAccumulatedPauseDuration = (savedState.accumulatedPauseDuration || 0) + pauseDuration;
            saveStateToLocalStorage({ 
                pauseTime: null, 
                isPaused: false,
                accumulatedPauseDuration: newAccumulatedPauseDuration
            });
        }
    };

    const stopTimer = async (finished: boolean) => {
        const savedState = JSON.parse(localStorage.getItem('focusTimerState') || '{}');
        if (!savedState.startTime || !isActive) return;
        
        setIsSaving(true);
        
        const now = Date.now();
        
        // If it was paused, calculate the pause duration up to this point
        const finalAccumulatedPause = savedState.isPaused && savedState.pauseTime
            ? savedState.accumulatedPauseDuration + (now - savedState.pauseTime)
            : savedState.accumulatedPauseDuration;

        const effectiveDuration = Math.round((now - savedState.startTime - finalAccumulatedPause) / 1000);

        if (user && effectiveDuration > 0) {
            try {
                const { error } = await supabase.rpc('save_study_session', {
                    p_user_id: user.id,
                    p_start_time: new Date(savedState.startTime).toISOString(),
                    p_end_time: new Date(now).toISOString(),
                    p_duration: effectiveDuration,
                    p_goal_duration: savedState.timerMode === 'timer' ? Math.round(savedState.goalDuration / 60) : null,
                    p_subject_id: savedState.selectedSubjectId ? Number(savedState.selectedSubjectId) : null,
                    p_chapter_id: savedState.selectedChapterId ? Number(savedState.selectedChapterId) : null,
                    p_timer_mode: savedState.timerMode,
                });
                if (error) throw error;
                
                if (finished) {
                    toast({ title: "Session Complete!", description: "Great job! Your focus session has been logged." });
                } else {
                    toast({ title: "Session Stopped", description: "Your progress has been saved." });
                }
                
            } catch (error: any) {
                 toast({ variant: 'destructive', title: 'Error', description: 'Could not save your session.' });
            }
        }

        setIsActive(false);
        setIsPaused(false);
        setTime(goalDurationInSeconds);
        setSelectedSubjectId('');
        setSelectedChapterId('');
        localStorage.removeItem('focusTimerState');
        setIsSaving(false);
    };

    const value = {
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
    };

    return (
        <FocusZoneContext.Provider value={value}>
            {children}
        </FocusZoneContext.Provider>
    );
};

export const useFocusZone = () => {
    const context = useContext(FocusZoneContext);
    if (context === undefined) {
        throw new Error('useFocusZone must be used within a FocusZoneProvider');
    }
    return context;
};
