
"use client";

import React, { useState, useRef } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { ChevronLeft } from 'lucide-react';

interface ChapterAnalysis {
  id: number;
  name: string;
  completed_modules: string[] | null;
}

interface SubjectAnalysis {
  id: number;
  name: string;
  total_modules: number;
  completed_modules: number;
  chapters: ChapterAnalysis[] | null;
}

export interface ProgressAnalysisData {
  subjects: SubjectAnalysis[] | null;
}

interface ProgressAnalysisProps {
  data: ProgressAnalysisData;
}

export function ProgressAnalysis({ data }: ProgressAnalysisProps) {
  const [selectedSubject, setSelectedSubject] = useState<SubjectAnalysis | null>(null);

  if (!data?.subjects || data.subjects.length === 0) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Progress Analysis</CardTitle>
                <CardDescription>A detailed breakdown of your syllabus completion.</CardDescription>
            </CardHeader>
            <CardContent className="text-center text-muted-foreground py-10">
                <p>No progress data available yet.</p>
                <p>Complete items in the Progress Grid to see your analysis.</p>
            </CardContent>
        </Card>
    );
  }
  
  const completionPercentage = (subject: SubjectAnalysis) => {
    return subject.total_modules > 0 
      ? (subject.completed_modules / subject.total_modules) * 100 
      : 0;
  };

  return (
    <Card>
      <CardHeader>
        {!selectedSubject ? (
            <div>
                <CardTitle>Progress Analysis</CardTitle>
                <CardDescription>A detailed breakdown of your syllabus completion. Click a subject for details.</CardDescription>
            </div>
        ) : (
            <div className="flex items-center gap-2">
                 <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedSubject(null)}>
                    <ChevronLeft className="h-5 w-5" />
                </Button>
                <div>
                    <CardTitle>Chapters for: {selectedSubject.name}</CardTitle>
                    <CardDescription>
                        {completionPercentage(selectedSubject).toFixed(1)}% complete. Showing completed modules for each chapter.
                    </CardDescription>
                </div>
            </div>
        )}
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[250px] w-full pr-4">
            {!selectedSubject ? (
                <div className="space-y-4">
                    {data.subjects.map((subject) => (
                        <button 
                            key={subject.id} 
                            className="w-full text-left p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                            onClick={() => setSelectedSubject(subject)}
                        >
                            <div className="flex justify-between w-full items-center mb-2">
                                <span className='font-bold text-base'>{subject.name}</span>
                                <span className="text-sm font-semibold">{completionPercentage(subject).toFixed(1)}%</span>
                            </div>
                            <Progress value={completionPercentage(subject)} />
                        </button>
                    ))}
                </div>
            ) : (
                 <div className="space-y-3">
                    {(selectedSubject.chapters && selectedSubject.chapters.length > 0) ? (
                        selectedSubject.chapters.map((chapter) => (
                            <div key={chapter.id} className="p-3 rounded-md bg-muted/50">
                                <p className='font-semibold text-sm'>{chapter.name}</p>
                                {chapter.completed_modules && chapter.completed_modules.length > 0 ? (
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {chapter.completed_modules.map((moduleName, index) => (
                                            <Badge key={index} variant="secondary">{moduleName}</Badge>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-muted-foreground mt-1">No modules completed for this chapter yet.</p>
                                )}
                            </div>
                        ))
                    ) : (
                        <p className="text-sm text-muted-foreground p-3 text-center">No chapters found for this subject.</p>
                    )}
                </div>
            )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
