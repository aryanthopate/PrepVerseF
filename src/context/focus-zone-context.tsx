
"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { useAuth } from './auth-context';
import { supabase } from '@/lib/supabase-client';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface FocusZoneContextType {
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

export const FocusZoneProvider = ({ children }: { children: ReactNode }) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const router = useRouter();

    const [hours, setHours] = useState(0);
    const [minutes, setMinutes] = useState(25);
    const [seconds, setSeconds] = useState(0);
    
    const goalDurationInSeconds = useMemo(() => (hours * 3600) + (minutes * 60) + seconds, [hours, minutes, seconds]);

    const [time, setTime] = useState(goalDurationInSeconds);
    const [isActive, setIsActive] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null);
    const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
    const [selectedChapterId, setSelectedChapterId] = useState<string>('');
    
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!isActive) {
            setTime(goalDurationInSeconds);
        }
    }, [goalDurationInSeconds, isActive]);

    useEffect(() => {
        let interval: NodeJS.Timeout | null = null;
        if (isActive && !isPaused) {
            interval = setInterval(() => {
                setTime((prevTime) => {
                    if (prevTime > 0) {
                        return prevTime - 1;
                    }
                    stopTimer(true); // Timer finished
                    return 0;
                });
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isActive, isPaused]);

    const startTimer = () => {
        if (goalDurationInSeconds <= 0) {
            toast({ variant: 'destructive', title: 'Invalid duration', description: 'Please set a duration greater than 0.' });
            return;
        }
        setIsActive(true);
        setIsPaused(false);
        setSessionStartTime(new Date());
    };

    const pauseTimer = () => {
        setIsPaused(!isPaused);
    };

    const stopTimer = async (finished: boolean) => {
        if (!sessionStartTime) return;
        
        setIsSaving(true);
        const endTime = new Date();
        const durationInSeconds = Math.round((endTime.getTime() - sessionStartTime.getTime()) / 1000);
        
        if (durationInSeconds > 0) {
            try {
                const { error } = await supabase.from('study_sessions').insert({
                    user_id: user?.id,
                    start_time: sessionStartTime.toISOString(),
                    end_time: endTime.toISOString(),
                    duration: durationInSeconds,
                    goal_duration: Math.round(goalDurationInSeconds / 60),
                    subject_id: selectedSubjectId ? Number(selectedSubjectId) : null,
                    chapter_id: selectedChapterId ? Number(selectedChapterId) : null,
                });
                if (error) throw error;
                
                if (finished) {
                    toast({ title: "Session Complete!", description: "Great job! Your focus session has been logged." });
                } else {
                    toast({ title: "Session Stopped", description: "Your progress has been saved." });
                }
                
                // Navigate to the focus zone page to force a data refetch and show history.
                router.push('/student/focus-zone');

            } catch (error: any) {
                 toast({ variant: 'destructive', title: 'Error', description: 'Could not save your session.' });
            }
        }

        setIsActive(false);
        setIsPaused(false);
        setTime(goalDurationInSeconds);
        setSessionStartTime(null);
        setSelectedSubjectId('');
        setSelectedChapterId('');
        setIsSaving(false);
    };

    const value = {
        hours,
        setHours,
        minutes,
        setMinutes,
        seconds,
        setSeconds,
        time,
        isActive,
        isPaused,
        isSaving,
        goalDurationInSeconds,
        selectedSubjectId,
        setSelectedSubjectId,
        selectedChapterId,
        setSelectedChapterId,
        startTimer,
        pauseTimer,
        stopTimer,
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

    
