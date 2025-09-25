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
import { X } from 'lucide-react';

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

// Custom DialogContent that allows hiding the close button
const DialogContent = React.forwardRef<
  React.ElementRef<typeof OriginalDialogContent>,
  React.ComponentPropsWithoutRef<typeof OriginalDialogContent> & { hideCloseButton?: boolean }
>(({ children, hideCloseButton, ...props }, ref) => (
  <OriginalDialogContent {...props} ref={ref}>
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
    const [selectedExam, setSelectedExam] = useState<string | null>(null);
    const [customExamName, setCustomExamName] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSetup = async () => {
        if (!user || (!selectedExam && !customExamName.trim())) {
            toast({ variant: 'destructive', title: "Please select or enter an exam name."});
            return;
        }
        setIsLoading(true);

        const examName = customExamName.trim() || selectedExam!;
        
        try {
            // Use a transaction to ensure all or nothing
            const { data, error } = await supabase.rpc('setup_user_exam', {
                p_user_id: user.id,
                p_exam_name: examName,
                p_subjects: examSubjectMap[examName] || [],
                p_modules: defaultModules
            });

            if (error) throw error;
            
            // After setup, fetch the initial data
            const { data: progressData, error: rpcError } = await supabase.rpc('get_user_progress', { p_user_id: user.id });
            if (rpcError) throw rpcError;

            onSetupComplete(progressData);

            toast({ title: "Setup Complete!", description: `Your tracker for ${examName} is ready.` });
        } catch (err: any) {
            console.error("Setup failed:", err);
            toast({ variant: 'destructive', title: "Setup Failed", description: err.message });
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <Dialog open={true} onOpenChange={() => {}}>
            <DialogContent className="max-w-lg" hideCloseButton={true}>
                <DialogHeader>
                    <DialogTitle className="text-2xl">Welcome to Your Progress Tracker!</DialogTitle>
                    <DialogDescription>Let's set up your tracker. Which exam are you preparing for?</DialogDescription>
                </DialogHeader>
                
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

                <DialogFooter>
                    <Button onClick={handleSetup} disabled={isLoading} className="w-full">
                        {isLoading ? "Setting up..." : "Continue"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
