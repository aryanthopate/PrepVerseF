"use client";

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import {
  Dialog,
  DialogContent as OriginalDialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { ProgressData } from '@/hooks/use-progress-data';
import { X, Loader2 } from 'lucide-react';
import { Badge } from './ui/badge';
import { generateChaptersAction } from '@/app/actions/generate-chapters';

const popularExams = ["JEE", "NEET", "UPSC", "GATE", "CAT"];
const defaultModules = ["Notes", "Short Notes", "Questions", "Revision"];

const examSubjectMap: Record<string, string[]> = {
    "JEE": ["Physics", "Chemistry", "Mathematics"],
    "NEET": ["Physics", "Chemistry", "Biology"],
    "UPSC": ["History", "Geography", "Polity", "Economy", "Science & Tech"],
    "GATE": ["Core Engineering Subject", "Engineering Mathematics", "General Aptitude"],
    "CAT": ["Quantitative Aptitude", "Verbal Ability & Reading Comprehension", "Data Interpretation & Logical Reasoning"]
};

interface ExamSetupDialogProps {
    onSetupComplete: (data: ProgressData) => void;
}

const DialogContent = React.forwardRef<
  React.ElementRef<typeof OriginalDialogContent>,
  React.ComponentPropsWithoutRef<typeof OriginalDialogContent> & { hideCloseButton?: boolean }
>(({ children, hideCloseButton, ...props }, ref) => (
  <OriginalDialogContent {...props} ref={ref} onInteractOutside={(e) => e.preventDefault()}>
    {children}
    {!hideCloseButton && (
      <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </DialogClose>
    )}
  </OriginalDialogContent>
));
DialogContent.displayName = "DialogContent";

export function ExamSetupDialog({ onSetupComplete }: ExamSetupDialogProps) {
    const { user } = useAuth();
    const { toast } = useToast();
    const [step, setStep] = useState(1); // 1: Select Exam, 2: Enter Subjects, 3: Confirm
    const [selectedExam, setSelectedExam] = useState<string | null>(null);
    const [customExamName, setCustomExamName] = useState('');
    const [subjects, setSubjects] = useState<string[]>([]);
    const [currentSubject, setCurrentSubject] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const examName = customExamName.trim() || selectedExam!;

    const handleNextStep = async () => {
        if (!examName) {
            toast({ variant: 'destructive', title: "Please select or enter an exam name."});
            return;
        }

        if (examSubjectMap[examName]) {
            await handleSetup(examSubjectMap[examName]);
        } else {
            setStep(2);
        }
    };
    
    const handleAddSubject = () => {
      if (currentSubject.trim()) {
        setSubjects([...subjects, currentSubject.trim()]);
        setCurrentSubject('');
      }
    };
    
    const handleRemoveSubject = (sub: string) => {
      setSubjects(subjects.filter(s => s !== sub));
    };

    const handleSubjectSetup = async () => {
      if (subjects.length === 0) {
        toast({ variant: 'destructive', title: "Please add at least one subject."});
        return;
      }
      await handleSetup(subjects);
    };

    const handleSetup = async (finalSubjects: string[]) => {
        if (!user) return;
        setIsLoading(true);

        try {
            await supabase.rpc('setup_user_exam', {
                p_user_id: user.id,
                p_exam_name: examName,
                p_subjects: finalSubjects,
                p_modules: defaultModules
            });

            // AI Chapter Generation
            toast({ title: "Generating Chapters with AI...", description: "This may take a moment." });
            const aiChapters = await generateChaptersAction({ examName, subjects: finalSubjects });

            // Fetch newly created subject IDs
            const { data: subjectData, error: subjectError } = await supabase
                .from('subjects')
                .select('id, name')
                .eq('user_id', user.id)
                .in('name', finalSubjects);

            if (subjectError) throw subjectError;

            const chapterInsertPayload = aiChapters.subjects.flatMap(subjectWithChapters => {
                const dbSubject = subjectData.find(s => s.name === subjectWithChapters.subject);
                if (!dbSubject) return [];
                return subjectWithChapters.chapters.map(chapter => ({
                    user_id: user.id,
                    subject_id: dbSubject.id,
                    name: chapter.chapterName
                }));
            });
            
            if (chapterInsertPayload.length > 0) {
                const { error: chapterError } = await supabase.from('chapters').insert(chapterInsertPayload);
                if (chapterError) {
                    console.warn("AI chapter insertion had some issues (some may exist already):", chapterError);
                }
            }
            
            // After setup, fetch the initial data
            const { data: progressData, error: rpcError } = await supabase.rpc('get_user_progress', { p_user_id: user.id });
            if (rpcError) throw rpcError;

            if (progressData) {
                onSetupComplete(progressData);
            }

            toast({ title: "Setup Complete!", description: `Your tracker for ${examName} is ready.` });
        } catch (err: any) {
            console.error("Setup failed:", err);
            toast({ variant: 'destructive', title: "Setup Failed", description: err.message });
            setStep(1); // Go back to the start on failure
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <Dialog open={true} onOpenChange={() => {}}>
            <DialogContent className="max-w-lg" hideCloseButton={true}>
                <DialogHeader>
                    <DialogTitle className="text-2xl">Welcome to Your Progress Tracker!</DialogTitle>
                    {step === 1 && <DialogDescription>Let's set up your tracker. Which exam are you preparing for?</DialogDescription>}
                    {step === 2 && <DialogDescription>We couldn't recognize that exam. Please add the subjects you want to track for '{examName}'.</DialogDescription>}
                </DialogHeader>
                
                {step === 1 && (
                    <div className="py-4 space-y-4">
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {popularExams.map(exam => (
                                <Button 
                                    key={exam}
                                    variant={selectedExam === exam ? "default" : "outline"}
                                    onClick={() => { setSelectedExam(exam); setCustomExamName(''); }}
                                >
                                    {exam}
                                </Button>
                            ))}
                        </div>
                        <div>
                            <p className="text-sm text-center text-muted-foreground my-2">Or specify your own</p>
                            <Input 
                                placeholder="e.g., MPSC, Class 12 Boards"
                                value={customExamName}
                                onChange={(e) => {
                                    setCustomExamName(e.target.value);
                                    setSelectedExam(null);
                                }}
                            />
                        </div>
                    </div>
                )}
                
                {step === 2 && (
                    <div className="py-4 space-y-4">
                        <div className='flex gap-2'>
                           <Input 
                                placeholder="e.g., General Science"
                                value={currentSubject}
                                onChange={(e) => setCurrentSubject(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddSubject()}
                            />
                            <Button onClick={handleAddSubject}>Add</Button>
                        </div>
                        <div className='flex flex-wrap gap-2'>
                          {subjects.map(sub => (
                            <Badge key={sub} variant="secondary" className="flex items-center gap-1">
                              {sub}
                              <button onClick={() => handleRemoveSubject(sub)}>
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                    </div>
                )}


                <DialogFooter>
                    {step === 1 && (
                        <Button onClick={handleNextStep} disabled={isLoading || !examName} className="w-full">
                            {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Setting up...</> : "Continue"}
                        </Button>
                    )}
                     {step === 2 && (
                        <Button onClick={handleSubjectSetup} disabled={isLoading || subjects.length === 0} className="w-full">
                           {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating & Saving...</> : "Finish Setup"}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
