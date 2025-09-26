
"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { Chapter, Subject } from '@/hooks/use-progress-data';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from 'lucide-react';

export interface QuestionLog {
    id: number;
    user_id: string;
    chapter_id: number;
    total_questions: number;
    correct_questions: number;
    incorrect_questions: number;
    created_at: string;
}

interface LogQuestionsDialogProps {
    subjects: Subject[];
    chapters: Chapter[];
    onLogSaved: () => void;
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    existingLog: QuestionLog | null;
    setEditingLog: (log: QuestionLog | null) => void;
}

export function LogQuestionsDialog({ 
    subjects, 
    chapters, 
    onLogSaved,
    isOpen,
    setIsOpen,
    existingLog,
    setEditingLog
}: LogQuestionsDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState(1); // 1: Select, 2: Log
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [total, setTotal] = useState<string>('');
  const [correct, setCorrect] = useState<string>('');
  const [incorrect, setIncorrect] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const resetForm = () => {
    setStep(1);
    setSelectedSubjectId('');
    setSelectedChapterId('');
    setTotal('');
    setCorrect('');
    setIncorrect('');
    setIsLoading(false);
  };
  
  useEffect(() => {
    if (isOpen) {
      if (existingLog) {
          const chapter = chapters.find(c => c.id === existingLog.chapter_id);
          if (chapter) {
              setSelectedSubjectId(String(chapter.subject_id));
              setSelectedChapterId(String(existingLog.chapter_id));
          }
          setTotal(String(existingLog.total_questions));
          setCorrect(String(existingLog.correct_questions));
          setIncorrect(String(existingLog.incorrect_questions));
          setStep(2);
      } else {
          resetForm();
      }
    }
  }, [existingLog, chapters, isOpen]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setIsOpen(false);
      setEditingLog(null);
      resetForm();
    } else {
      setIsOpen(true);
    }
  };


  const handleNumberChange = (setter: React.Dispatch<React.SetStateAction<string>>, value: string) => {
    setter(value.replace(/[^0-9]/g, ''));
  };

  useEffect(() => {
    const numTotal = parseInt(total, 10);
    const numCorrect = parseInt(correct, 10);
    const numIncorrect = parseInt(incorrect, 10);

    if (!isNaN(numTotal) && !isNaN(numCorrect)) {
        if (numTotal - numCorrect !== numIncorrect) {
            setIncorrect(Math.max(0, numTotal - numCorrect).toString());
        }
    } else if (!isNaN(numTotal) && !isNaN(numIncorrect)) {
        if (numTotal - numIncorrect !== numCorrect) {
            setCorrect(Math.max(0, numTotal - numIncorrect).toString());
        }
    } else if (!isNaN(numCorrect) && !isNaN(numIncorrect)) {
        setTotal((numCorrect + numIncorrect).toString());
    }

  }, [total, correct, incorrect]);

  const availableChapters = chapters.filter(c => c.subject_id === Number(selectedSubjectId));

  const handleContinue = () => {
    if (!selectedSubjectId || !selectedChapterId) {
      toast({ variant: 'destructive', title: "Please select a subject and chapter." });
      return;
    }
    setStep(2);
  };
  
  const handleBack = () => {
    if (!existingLog) {
      setStep(1);
    }
  }

  const handleSave = async () => {
    if (!user || !selectedChapterId) return;

    const numTotal = parseInt(total, 10);
    const numCorrect = parseInt(correct, 10);
    const numIncorrect = parseInt(incorrect, 10);

    if (isNaN(numTotal) || isNaN(numCorrect) || isNaN(numIncorrect) || numTotal <= 0) {
      toast({ variant: 'destructive', title: "Invalid input", description: "Please fill out all fields with valid numbers." });
      return;
    }

    setIsLoading(true);

    try {
      const logData = {
          user_id: user.id,
          chapter_id: Number(selectedChapterId),
          total_questions: numTotal,
          correct_questions: numCorrect,
          incorrect_questions: numIncorrect
      };

      const { error } = existingLog
        ? await supabase.from('question_logs').update(logData).eq('id', existingLog.id)
        : await supabase.from('question_logs').insert(logData);

      if (error) {
        console.error("Save error:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not save the log.' });
      } else {
        toast({ title: existingLog ? 'Log Updated' : 'Log Saved', description: 'Your progress has been recorded.' });
        onLogSaved();
        handleOpenChange(false);
      }
    } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'An unexpected error occurred.' });
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>Log New Entry</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{existingLog ? 'Edit' : 'Log'} Questions Solved</DialogTitle>
          {step === 1 && <DialogDescription>Select the subject and chapter you practiced.</DialogDescription>}
          {step === 2 && <DialogDescription>Enter the number of questions you solved for the selected chapter.</DialogDescription>}
        </DialogHeader>
        
        {step === 1 && (
            <div className="space-y-4 py-4">
                <div>
                    <Label htmlFor="subject">Subject</Label>
                    <Select value={selectedSubjectId} onValueChange={setSelectedSubjectId}>
                        <SelectTrigger id="subject"><SelectValue placeholder="Select a subject" /></SelectTrigger>
                        <SelectContent>
                            {subjects.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div>
                    <Label htmlFor="chapter">Chapter</Label>
                     <Select value={selectedChapterId} onValueChange={setSelectedChapterId} disabled={!selectedSubjectId}>
                        <SelectTrigger id="chapter"><SelectValue placeholder="Select a chapter" /></SelectTrigger>
                        <SelectContent>
                            {availableChapters.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        )}

        {step === 2 && (
            <div className="space-y-4 py-4">
                <div>
                    <Label htmlFor="total-questions">Total Questions</Label>
                    <Input id="total-questions" value={total} onChange={(e) => handleNumberChange(setTotal, e.target.value)} type="tel" />
                </div>
                 <div>
                    <Label htmlFor="correct-questions">Correct</Label>
                    <Input id="correct-questions" value={correct} onChange={(e) => handleNumberChange(setCorrect, e.target.value)} type="tel" />
                </div>
                 <div>
                    <Label htmlFor="incorrect-questions">Incorrect</Label>
                    <Input id="incorrect-questions" value={incorrect} onChange={(e) => handleNumberChange(setIncorrect, e.target.value)} type="tel" />
                </div>
            </div>
        )}

        <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between">
          <div>
            {step === 2 && (
              <Button variant="ghost" onClick={handleBack} disabled={isLoading || !!existingLog}>Back</Button>
            )}
          </div>
          <div className='flex justify-end gap-2'>
            <DialogClose asChild><Button variant="outline" disabled={isLoading}>Cancel</Button></DialogClose>
            {step === 1 ? (
              <Button onClick={handleContinue} disabled={!selectedSubjectId || !selectedChapterId}>Continue</Button>
            ) : (
              <Button onClick={handleSave} disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {existingLog ? 'Save Changes' : 'Log Progress'}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
