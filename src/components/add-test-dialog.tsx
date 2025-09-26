
"use client";
import React, { useState, useEffect, useMemo } from 'react';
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
import { Loader2, ArrowRight, Calendar as CalendarIcon, Check, ChevronsUpDown } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Badge } from './ui/badge';
import { Switch } from './ui/switch';
import { TestCategory } from '@/app/student/tests/page';


export interface TestResult {
    id: number;
    user_id: string;
    name: string;
    category_id?: number | null;
    category?: { id: number; name: string; } | null;
    test_date: string;
    test_type: 'full_syllabus' | 'partial_syllabus' | 'subject_wise' | 'chapter_wise';
    subjects?: number[];
    chapters?: number[];
    total_marks: number;
    marks_for_correct: number;
    negative_marks: number;
    correct_questions: number;
    incorrect_questions: number;
    unattempted_questions: number;
    total_marks_obtained: number;
    status: 'completed' | 'scheduled';
}

interface AddTestDialogProps {
    subjects: Subject[];
    chapters: Chapter[];
    categories: TestCategory[];
    onTestSaved: () => void;
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    existingTest: TestResult | null;
    setEditingTest: (test: TestResult | null) => void;
}

type TestType = 'full_syllabus' | 'partial_syllabus' | 'subject_wise' | 'chapter_wise';

const testTypeDescriptions = {
    full_syllabus: "Covers the entire syllabus for your exam.",
    partial_syllabus: "Covers a specific portion of the syllabus.",
    subject_wise: "Focuses on one or more specific subjects.",
    chapter_wise: "Focuses on specific chapters within subjects.",
}

export function AddTestDialog({ 
    subjects, 
    chapters, 
    categories,
    onTestSaved,
    isOpen,
    setIsOpen,
    existingTest,
    setEditingTest
}: AddTestDialogProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  
  // State for all steps
  const [step, setStep] = useState(1);
  const [testType, setTestType] = useState<TestType | null>(null);
  const [testName, setTestName] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>('');
  const [testDate, setTestDate] = useState<Date | undefined>(new Date());
  
  const [selectedSubjects, setSelectedSubjects] = useState<number[]>([]);
  const [selectedChapters, setSelectedChapters] = useState<number[]>([]);
  
  const [totalMarks, setTotalMarks] = useState('300');
  const [marksForCorrect, setMarksForCorrect] = useState('4');
  const [negativeMarks, setNegativeMarks] = useState('1');
  
  const [correctQuestions, setCorrectQuestions] = useState('');
  const [incorrectQuestions, setIncorrectQuestions] = useState('');
  const [unattemptedQuestions, setUnattemptedQuestions] = useState('');
  const [totalQuestions, setTotalQuestions] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [isScheduled, setIsScheduled] = useState(false);
  const [isUpdatingScheduled, setIsUpdatingScheduled] = useState(false);
  

  const resetState = () => {
    setStep(1);
    setTestType(null);
    setTestName('');
    setCategoryId('');
    setTestDate(new Date());
    setSelectedSubjects([]);
    setSelectedChapters([]);
    setTotalMarks('300');
    setMarksForCorrect('4');
    setNegativeMarks('1');
    setCorrectQuestions('');
    setIncorrectQuestions('');
    setUnattemptedQuestions('');
    setTotalQuestions('');
    setIsScheduled(false);
    setIsUpdatingScheduled(false);
    setIsLoading(false);
  }

  useEffect(() => {
    if (isOpen) {
      if (existingTest) {
          setIsUpdatingScheduled(existingTest.status === 'scheduled');
          setTestType(existingTest.test_type);
          setTestName(existingTest.name);
          setCategoryId(existingTest.category_id ? String(existingTest.category_id) : '');
          setTestDate(new Date(existingTest.test_date));
          setSelectedSubjects(existingTest.subjects || []);
          setSelectedChapters(existingTest.chapters || []);
          setTotalMarks(String(existingTest.total_marks));
          setMarksForCorrect(String(existingTest.marks_for_correct));
          setNegativeMarks(String(existingTest.negative_marks));
          
          if (existingTest.status === 'completed') {
              const correct = existingTest.correct_questions || 0;
              const incorrect = existingTest.incorrect_questions || 0;
              const unattempted = existingTest.unattempted_questions || 0;
              setCorrectQuestions(String(correct));
              setIncorrectQuestions(String(incorrect));
              setUnattemptedQuestions(String(unattempted));
              setTotalQuestions(String(correct + incorrect + unattempted));
              setIsScheduled(false); 
          } else {
            setIsScheduled(true);
          }

          setStep(2);
      } else {
          resetState();
      }
    }
  }, [existingTest, isOpen]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setIsOpen(false);
      setEditingTest(null);
      resetState();
    } else {
      setIsOpen(true);
    }
  };

  const handleNumberChange = (setter: React.Dispatch<React.SetStateAction<string>>, value: string, allowDecimal = false) => {
    const regex = allowDecimal ? /[^0-9.]/g : /[^0-9]/g;
    setter(value.replace(regex, ''));
  };

  useEffect(() => {
    const numCorrect = parseInt(correctQuestions, 10);
    const numIncorrect = parseInt(incorrectQuestions, 10);
    const numUnattempted = parseInt(unattemptedQuestions, 10);

    if (!isNaN(numCorrect) && !isNaN(numIncorrect) && !isNaN(numUnattempted)) {
        setTotalQuestions(String(numCorrect + numIncorrect + numUnattempted));
    }
  }, [correctQuestions, incorrectQuestions, unattemptedQuestions]);

  const calculatedTotalScore = useMemo(() => {
    const numCorrect = parseInt(correctQuestions, 10);
    const numIncorrect = parseInt(incorrectQuestions, 10);
    const marksCorrect = parseFloat(marksForCorrect);
    const marksIncorrect = parseFloat(negativeMarks);

    if (!isNaN(numCorrect) && !isNaN(numIncorrect) && !isNaN(marksCorrect) && !isNaN(marksIncorrect)) {
        return ((numCorrect * marksCorrect) - (numIncorrect * marksIncorrect)).toFixed(2);
    }
    return '';
  }, [correctQuestions, incorrectQuestions, marksForCorrect, negativeMarks]);


  const handleSave = async () => {
    if (!user || !testType || !testName || !testDate) {
        toast({ variant: 'destructive', title: "Missing Information", description: "Please fill out all required fields."});
        return;
    }

    const finalTotalMarks = parseFloat(totalMarks);
    const finalMarksCorrect = parseFloat(marksForCorrect);
    const finalNegativeMarks = parseFloat(negativeMarks);

    if (isNaN(finalTotalMarks) || isNaN(finalMarksCorrect) || isNaN(finalNegativeMarks)) {
      toast({ variant: 'destructive', title: 'Invalid marks', description: 'Please enter valid numbers for marking scheme.' });
      return;
    }

    setIsLoading(true);

    try {
      if (existingTest) {
        // Logic for UPDATING an existing test
        const numCorrect = parseInt(correctQuestions, 10);
        const numIncorrect = parseInt(incorrectQuestions, 10);
        const numUnattempted = parseInt(unattemptedQuestions, 10);
        
        let isCompletingScheduledTest = existingTest.status === 'scheduled' && !isScheduled;

        if (isCompletingScheduledTest && (isNaN(numCorrect) || isNaN(numIncorrect) || isNaN(numUnattempted))) {
          toast({ variant: 'destructive', title: 'Invalid numbers', description: 'Please enter valid numbers for all question fields to complete the test.' });
          setIsLoading(false);
          return;
        }
        
        const { error } = await supabase.rpc('update_test_result', {
          p_test_id: existingTest.id,
          p_name: testName,
          p_category_id: categoryId ? Number(categoryId) : null,
          p_test_date: testDate.toISOString(),
          p_total_marks: finalTotalMarks,
          p_marks_for_correct: finalMarksCorrect,
          p_negative_marks: finalNegativeMarks,
          p_correct_questions: isCompletingScheduledTest ? numCorrect : existingTest.correct_questions,
          p_incorrect_questions: isCompletingScheduledTest ? numIncorrect : existingTest.incorrect_questions,
          p_unattempted_questions: isCompletingScheduledTest ? numUnattempted : existingTest.unattempted_questions,
          p_status: isCompletingScheduledTest ? 'completed' : existingTest.status
        });

        if (error) {
          console.error("Update error:", error);
          toast({ variant: 'destructive', title: 'Error', description: `Could not update the test. ${error.message}` });
        } else {
          toast({ title: 'Test Updated' });
          onTestSaved();
          handleOpenChange(false);
        }

      } else {
        // Logic for CREATING a new test
        let newTestData: Omit<TestResult, 'id' | 'user_id' | 'category'>;

        if (isScheduled) {
            newTestData = {
                name: testName,
                category_id: categoryId ? Number(categoryId) : null,
                test_date: testDate.toISOString(),
                test_type: testType,
                subjects: selectedSubjects,
                chapters: selectedChapters,
                total_marks: finalTotalMarks,
                marks_for_correct: finalMarksCorrect,
                negative_marks: finalNegativeMarks,
                correct_questions: 0, 
                incorrect_questions: 0,
                unattempted_questions: 0,
                total_marks_obtained: 0,
                status: 'scheduled',
            };
        } else {
            const numCorrect = parseInt(correctQuestions, 10);
            const numIncorrect = parseInt(incorrectQuestions, 10);
            const numUnattempted = parseInt(unattemptedQuestions, 10);
            
            if (isNaN(numCorrect) || isNaN(numIncorrect) || isNaN(numUnattempted)) {
                toast({ variant: 'destructive', title: 'Invalid numbers', description: 'Please enter valid numbers for all question fields.' });
                setIsLoading(false);
                return;
            }
            const totalObtained = parseFloat(calculatedTotalScore);

            newTestData = {
                name: testName,
                category_id: categoryId ? Number(categoryId) : null,
                test_date: testDate.toISOString(),
                test_type: testType,
                subjects: selectedSubjects,
                chapters: selectedChapters,
                total_marks: finalTotalMarks,
                marks_for_correct: finalMarksCorrect,
                negative_marks: finalNegativeMarks,
                correct_questions: numCorrect,
                incorrect_questions: numIncorrect,
                unattempted_questions: numUnattempted,
                total_marks_obtained: totalObtained,
                status: 'completed'
            };
        }

        const { error } = await supabase.from('test_results').insert({ ...newTestData, user_id: user.id });
        
        if (error) {
          console.error("Save error:", error);
          toast({ variant: 'destructive', title: 'Error', description: `Could not save the test. ${error.message}` });
        } else {
          toast({ title: 'Test Saved' });
          onTestSaved();
          handleOpenChange(false);
        }
      }
    } catch(e) {
      toast({ variant: 'destructive', title: 'Error', description: 'An unexpected error occurred.' });
    } finally {
      setIsLoading(false);
    }
  };
  
  const availableChapters = useMemo(() => {
    if (selectedSubjects.length === 0) return chapters;
    return chapters.filter(c => selectedSubjects.includes(c.subject_id));
  }, [chapters, selectedSubjects]);

  const renderStepContent = () => {
    switch (step) {
      case 1: // Select Test Type
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
            {Object.keys(testTypeDescriptions).map((key) => (
              <Card 
                key={key} 
                className={cn(
                  "cursor-pointer hover:border-primary transition-all",
                  testType === key && "border-primary ring-2 ring-primary"
                )}
                onClick={() => setTestType(key as TestType)}
              >
                <CardHeader>
                    <CardTitle className="text-lg capitalize">{key.replace(/_/g, ' ')}</CardTitle>
                    <p className="text-sm text-muted-foreground">{testTypeDescriptions[key as TestType]}</p>
                </CardHeader>
              </Card>
            ))}
          </div>
        );
      
      case 2: // Enter Details
        const showSubjectSelector = testType === 'subject_wise' || testType === 'chapter_wise';
        const showChapterSelector = testType === 'chapter_wise';
        const isEditingCompletedTest = existingTest && existingTest.status === 'completed';

        return (
            <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2 col-span-2 sm:col-span-1">
                        <Label htmlFor="test-name">Test Name</Label>
                        <Input id="test-name" value={testName} onChange={(e) => setTestName(e.target.value)} placeholder="e.g., JEE Main Mock Test 1" />
                    </div>
                     <div className="space-y-2 col-span-2 sm:col-span-1">
                        <Label htmlFor="test-category">Category (Optional)</Label>
                        <Select value={categoryId} onValueChange={(value) => setCategoryId(value === "none" ? undefined : value)}>
                          <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            {categories.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label>Test Date</Label>
                     <Popover>
                        <PopoverTrigger asChild>
                        <Button
                            variant={"outline"}
                            className={cn(
                            "w-full justify-start text-left font-normal",
                            !testDate && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {testDate ? format(testDate, "PPP") : <span>Pick a date</span>}
                        </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                        <Calendar
                            mode="single"
                            selected={testDate}
                            onSelect={setTestDate}
                            initialFocus
                        />
                        </PopoverContent>
                    </Popover>
                </div>
                 {showSubjectSelector && !existingTest && (
                     <div className='space-y-2'>
                        <Label>Subjects</Label>
                        <MultiSelect options={subjects.map(s => ({ value: s.id, label: s.name }))} selected={selectedSubjects} setSelected={setSelectedSubjects} placeholder="Select subjects..." />
                    </div>
                )}
                {showChapterSelector && !existingTest && (
                     <div className='space-y-2'>
                        <Label>Chapters</Label>
                        <MultiSelect options={availableChapters.map(c => ({ value: c.id, label: c.name }))} selected={selectedChapters} setSelected={setSelectedChapters} placeholder="Select chapters..." />
                    </div>
                )}

                {!isEditingCompletedTest && <div className="flex items-center space-x-2 pt-2">
                    <Switch id="schedule-mode" checked={isScheduled} onCheckedChange={setIsScheduled} disabled={!!existingTest && existingTest.status === 'completed'}/>
                    <Label htmlFor="schedule-mode">{existingTest ? "Keep as Scheduled" : "Just schedule, add marks later"}</Label>
                </div>}

                <Card className='bg-muted/50'>
                    <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="total-marks">Total Marks</Label>
                            <Input id="total-marks" value={totalMarks} onChange={(e) => handleNumberChange(setTotalMarks, e.target.value, true)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="marks-correct">Marks for Correct</Label>
                            <Input id="marks-correct" value={marksForCorrect} onChange={(e) => handleNumberChange(setMarksForCorrect, e.target.value, true)} />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="negative-marks">Negative Marks</Label>
                            <Input id="negative-marks" value={negativeMarks} onChange={(e) => handleNumberChange(setNegativeMarks, e.target.value, true)} />
                        </div>
                    </CardContent>
                </Card>

                {!isScheduled && (
                    <Card>
                        <CardHeader>
                            <CardTitle className='text-lg'>Performance</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-2 gap-4">
                             <div className="space-y-2">
                                <Label htmlFor="correct-q">Correct Questions</Label>
                                <Input id="correct-q" value={correctQuestions} onChange={(e) => handleNumberChange(setCorrectQuestions, e.target.value)} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="incorrect-q">Incorrect Questions</Label>
                                <Input id="incorrect-q" value={incorrectQuestions} onChange={(e) => handleNumberChange(setIncorrectQuestions, e.target.value)} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="unattempted-q">Unattempted Questions</Label>
                                <Input id="unattempted-q" value={unattemptedQuestions} onChange={(e) => handleNumberChange(setUnattemptedQuestions, e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="total-q">Total Questions</Label>
                                <Input id="total-q" value={totalQuestions} readOnly className="bg-muted/50" />
                            </div>
                        </CardContent>
                        <CardContent>
                            <Label>Calculated Score</Label>
                            <p className="text-2xl font-bold">{calculatedTotalScore || '...'} / {totalMarks}</p>
                        </CardContent>
                    </Card>
                )}
            </div>
        );
      default:
        return null;
    }
  };

  const getDialogTitle = () => {
    if (existingTest) return existingTest.status === 'scheduled' ? 'Enter Marks for Scheduled Test' : 'Edit Test Result';
    if (step === 1) return "Log a New Test Result";
    return `Log ${testType?.replace(/_/g, ' ')} Test`;
  }
  
  const handleNext = () => {
    if (step === 1 && !testType) {
        toast({ variant: 'destructive', title: "Please select a test type."});
        return;
    }
    if (step === 2 && (testType === 'subject_wise' || testType === 'chapter_wise')) {
        if (testType === 'subject_wise' && selectedSubjects.length === 0) {
            toast({ variant: 'destructive', title: "Please select at least one subject."});
            return;
        }
        if (testType === 'chapter_wise' && selectedChapters.length === 0) {
            toast({ variant: 'destructive', title: "Please select at least one chapter."});
            return;
        }
    }
    setStep(step + 1);
  };
  
  const handleBack = () => {
     if (step > 1 && !existingTest) {
        setStep(step - 1);
     }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>Add New Test</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{getDialogTitle()}</DialogTitle>
          {step === 1 && <DialogDescription>What kind of test did you take?</DialogDescription>}
        </DialogHeader>
        
        {renderStepContent()}

        <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-between pt-4">
            <div>
            {step > 1 && !existingTest && (
                <Button variant="ghost" onClick={handleBack} disabled={isLoading}>Back</Button>
            )}
            </div>
            <div className='flex justify-end gap-2'>
            <DialogClose asChild><Button variant="outline" disabled={isLoading}>Cancel</Button></DialogClose>
            {step === 1 ? (
                <Button onClick={handleNext} disabled={!testType}>Continue <ArrowRight className="ml-2 h-4 w-4" /></Button>
            ) : (
                <Button onClick={handleSave} disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {existingTest ? 'Save Changes' : (isScheduled ? 'Schedule Test' : 'Save Test')}
                </Button>
            )}
            </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface MultiSelectProps {
    options: { value: number; label: string }[];
    selected: number[];
    setSelected: (selected: number[]) => void;
    placeholder: string;
}

function MultiSelect({ options, selected, setSelected, placeholder }: MultiSelectProps) {
  const [open, setOpen] = useState(false);

  const handleSelect = (value: number) => {
    setSelected(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value]
    );
  };

  const selectedLabels = selected.map(val => options.find(opt => opt.value === val)?.label).filter(Boolean);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between h-auto min-h-10"
        >
          <div className="flex flex-wrap gap-1">
            {selectedLabels.length > 0 
                ? selectedLabels.map(label => <Badge key={label} variant="secondary">{label}</Badge>)
                : placeholder}
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search..." />
          <CommandList>
            <CommandEmpty>No items found.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  onSelect={() => {
                    handleSelect(option.value);
                  }}
                  value={option.label}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selected.includes(option.value) ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
