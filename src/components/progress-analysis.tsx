
"use client";

import React, { useState, useRef } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';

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
  const [accordionState, setAccordionState] = useState<string[]>([]);
  const itemRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());

  if (!data?.subjects || data.subjects.length === 0) {
    return null; // Don't render the card if there's no data
  }

  const handleAccordionChange = (newValues: string[]) => {
    // Find the item that was just added
    if (newValues.length > accordionState.length) {
      const newlyOpenedItem = newValues.find(value => !accordionState.includes(value));
      if (newlyOpenedItem) {
        setTimeout(() => {
          const element = itemRefs.current.get(newlyOpenedItem);
          element?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 100); // Small delay to allow for render
      }
    }
    setAccordionState(newValues);
  };
  
  const toggleAll = () => {
    if (accordionState.length === data.subjects?.length) {
      setAccordionState([]);
    } else {
      setAccordionState(data.subjects?.map(s => `subject-${s.id}`) || []);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
                <CardTitle>Progress Analysis</CardTitle>
                <CardDescription>A detailed breakdown of your syllabus completion.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={toggleAll}>
                {accordionState.length === data.subjects.length ? "Collapse All" : "Expand All"}
            </Button>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-[400px] pr-4">
            <Accordion type="multiple" value={accordionState} onValueChange={handleAccordionChange} className="w-full space-y-2">
            {data.subjects.map((subject) => {
                const completionPercentage = subject.total_modules > 0 ? (subject.completed_modules / subject.total_modules) * 100 : 0;
                const itemValue = `subject-${subject.id}`;

                return (
                <AccordionItem 
                    value={itemValue} 
                    key={subject.id} 
                    className="border-b-0"
                    ref={el => itemRefs.current.set(itemValue, el)}
                >
                    <div className="p-4 rounded-lg bg-muted/50">
                    <AccordionTrigger className="py-0 hover:no-underline">
                        <div className="flex flex-col w-full text-left">
                            <div className="flex justify-between w-full items-center mb-2">
                                <span className='font-bold text-base'>{subject.name}</span>
                                <span className="text-sm font-semibold">{completionPercentage.toFixed(1)}%</span>
                            </div>
                            <Progress value={completionPercentage} />
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-4">
                        <div className="space-y-3 pl-4 border-l-2 ml-2">
                        {(subject.chapters || []).map((chapter) => (
                            chapter.completed_modules && chapter.completed_modules.length > 0 ? (
                                <div key={chapter.id} className="p-3 rounded-md bg-background">
                                    <p className='font-semibold text-sm'>{chapter.name}</p>
                                    <div className="flex flex-wrap gap-2 mt-2">
                                        {chapter.completed_modules.map((moduleName, index) => (
                                            <Badge key={index} variant="secondary">{moduleName}</Badge>
                                        ))}
                                    </div>
                                </div>
                            ) : null
                        ))}
                        {(!subject.chapters || subject.chapters.every(c => !c.completed_modules || c.completed_modules.length === 0)) && (
                             <p className="text-sm text-muted-foreground p-3">No modules completed for this subject yet.</p>
                        )}
                        </div>
                    </AccordionContent>
                    </div>
                </AccordionItem>
                );
            })}
            </Accordion>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
