
"use client";

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase-client';

export interface ExamSetting {
    id: string;
    exam_name: string;
    created_at: string;
}

export interface Subject {
    id: number;
    user_id: string;
    name: string;
    created_at: string;
}

export interface Chapter {
    id: number;
    subject_id: number;
    user_id: string;
    name: string;
    created_at: string;
}

export interface Module {
    id: number;
    user_id: string;
    name: string;
    created_at: string;
}

export interface Progress {
    id: number;
    user_id: string;
    chapter_id: number;
    module_id: number;
    completed: boolean;
    created_at: string;
}

export interface ProgressData {
    exam_setting: ExamSetting | null;
    subjects: Subject[];
    chapters: Chapter[];
    modules: Module[];
    progress: Progress[];
}

export function useProgressData(userId: string | undefined) {
    const [data, setData] = useState<ProgressData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [trigger, setTrigger] = useState(0);

    const refetch = useCallback(() => {
        setTrigger(t => t + 1);
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            if (!userId) {
                setLoading(false);
                return;
            }

            setLoading(true);
            setError(null);

            try {
                const { data: progressData, error: rpcError } = await supabase.rpc('get_user_progress', { p_user_id: userId });

                if (rpcError) {
                    throw rpcError;
                }
                
                if (progressData) {
                  setData(progressData as ProgressData);
                } else {
                  setData(null);
                }

            } catch (err: any) {
                console.error("Error fetching progress data:", err);
                setError(err.message || "An unknown error occurred.");
                setData(null);
            } finally {
                setLoading(false);
            }
        };
        
        fetchData();
    }, [userId, trigger]);

    useEffect(() => {
        if (!userId) return;

        const channel = supabase.channel(`progress-data-changes-for-${userId}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'subjects' }, () => refetch())
            .on('postgres_changes', { event: '*', schema: 'public', table: 'chapters' }, () => refetch())
            .on('postgres_changes', { event: '*', schema: 'public', table: 'modules' }, () => refetch())
            .on('postgres_changes', { event: '*', schema: 'public', table: 'progress' }, () => refetch())
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [userId, refetch]);


    const handleSetData = (newData: ProgressData) => {
        setData(newData);
    }

    return { data, loading, error, refetch, setData: handleSetData };
}
