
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
    position: number;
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
    position: number;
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

async function fetchProgressData(userId: string): Promise<ProgressData | null> {
    const { data: progressData, error: rpcError } = await supabase.rpc('get_user_progress', { p_user_id: userId });

    if (rpcError) {
        throw rpcError;
    }
    
    return progressData as ProgressData | null;
}

export function useProgressData(userId: string | undefined) {
    const [data, setData] = useState<ProgressData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        if (!userId) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const progressData = await fetchProgressData(userId);
            setData(progressData);
        } catch (err: any) {
            console.error("Error fetching progress data:", err);
            setError(err.message || "An unknown error occurred.");
            setData(null);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    const refetch = useCallback(async () => {
        if (!userId) return null;
        try {
             const progressData = await fetchProgressData(userId);
             setData(progressData);
             return progressData;
        } catch (err: any) {
            console.error("Error refetching progress data:", err);
            setError(err.message || "An unknown error occurred.");
            return null;
        }
    }, [userId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return { data, loading, error, setData, refetch };
}
