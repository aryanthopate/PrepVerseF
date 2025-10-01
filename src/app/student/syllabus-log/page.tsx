
"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Plus, Minus, BookOpen } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface RevisionChapter {
    id: number;
    name: string;
    revision_count: number;
}

interface RevisionSubject {
    id: number;
    name: string;
    chapters: RevisionChapter[] | null;
}

interface RevisionData {
    subjects: RevisionSubject[] | null;
}

export default function RevisionLogPage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [data, setData] = useState<RevisionData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchData = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        const { data, error } = await supabase.rpc('get_revision_data', { p_user_id: user.id });

        if (error) {
            console.error("Error fetching revision data:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch your revision data.' });
            setData(null);
        } else {
            setData(data);
        }
        setLoading(false);
    }, [user, toast]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [user, fetchData]);

    const handleUpdateRevision = async (chapterId: number, increment: number) => {
        if (!user) return;
        
        // Optimistic UI Update
        setData(currentData => {
            if (!currentData || !currentData.subjects) return currentData;

            const newSubjects = currentData.subjects.map(subject => {
                if (!subject.chapters) return subject;
                const newChapters = subject.chapters.map(chapter => {
                    if (chapter.id === chapterId) {
                        const newCount = Math.max(0, chapter.revision_count + increment);
                        return { ...chapter, revision_count: newCount };
                    }
                    return chapter;
                });
                return { ...subject, chapters: newChapters };
            });
            return { subjects: newSubjects };
        });

        const { error } = await supabase.rpc('update_revision_count', {
            p_user_id: user.id,
            p_chapter_id: chapterId,
            p_increment: increment
        });

        if (error) {
            toast({ variant: 'destructive', title: 'Sync Error', description: 'Failed to update revision count.' });
            // Re-fetch to revert optimistic update
            await fetchData();
        }
    };
    
    const subjectRevisionTotals = useMemo(() => {
        if (!data?.subjects) return {};
        return data.subjects.reduce((acc, subject) => {
            const total = (subject.chapters || []).reduce((sum, chapter) => sum + chapter.revision_count, 0);
            acc[subject.id] = total;
            return acc;
        }, {} as Record<number, number>);
    }, [data]);

    if (loading) {
        return (
            <DashboardLayout userRole="student">
                <div className="grid gap-6">
                   <Skeleton className="h-48 w-full" />
                   <Skeleton className="h-48 w-full" />
                   <Skeleton className="h-48 w-full" />
                </div>
            </DashboardLayout>
        );
    }
    
    if (!data?.subjects || data.subjects.length === 0) {
        return (
            <DashboardLayout userRole="student">
                <Card>
                    <CardHeader>
                        <CardTitle>Revision Log</CardTitle>
                        <CardDescription>Track the number of times you've revised each chapter.</CardDescription>
                    </CardHeader>
                    <CardContent className="text-center text-muted-foreground py-16">
                        <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
                        <p className="mt-4">No subjects or chapters found.</p>
                        <p>Please set up your subjects and chapters in the "Progress Grid" page first.</p>
                    </CardContent>
                </Card>
            </DashboardLayout>
        )
    }

    return (
        <DashboardLayout userRole="student">
            <div className="grid gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Revision Log</CardTitle>
                        <CardDescription>Track the number of times you've revised each chapter to ensure strong retention.</CardDescription>
                    </CardHeader>
                </Card>

                <Accordion type="multiple" defaultValue={data.subjects.map(s => `subject-${s.id}`)} className="w-full space-y-4">
                    {data.subjects.map(subject => (
                        <AccordionItem value={`subject-${subject.id}`} key={subject.id} className="border rounded-lg overflow-hidden">
                           <Card className="border-0">
                             <CardHeader className="p-0">
                                <AccordionTrigger className="flex justify-between items-center w-full p-6 hover:bg-muted/50 hover:no-underline">
                                    <div className="text-left">
                                        <h3 className="text-lg font-semibold">{subject.name}</h3>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-2xl font-bold">{subjectRevisionTotals[subject.id] || 0}</p>
                                        <p className="text-xs text-muted-foreground">Total Revisions</p>
                                    </div>
                                </AccordionTrigger>
                             </CardHeader>
                           </Card>
                            <AccordionContent>
                                <div className="border-t">
                                    {(subject.chapters || []).length > 0 ? (
                                        (subject.chapters || []).map(chapter => (
                                            <div key={chapter.id} className="flex items-center justify-between p-4 border-b last:border-b-0">
                                                <p className="font-medium">{chapter.name}</p>
                                                <div className="flex items-center gap-2">
                                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleUpdateRevision(chapter.id, -1)} disabled={chapter.revision_count === 0}>
                                                        <Minus className="h-4 w-4" />
                                                    </Button>
                                                    <span className="text-lg font-bold w-8 text-center">{chapter.revision_count}</span>
                                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => handleUpdateRevision(chapter.id, 1)}>
                                                        <Plus className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="p-4 text-center text-sm text-muted-foreground">No chapters found for this subject.</p>
                                    )}
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            </div>
        </DashboardLayout>
    );
}
