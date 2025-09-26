
"use client";

import React, { useState, useEffect, useMemo, useTransition } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Trash, PlusCircle, Plus, Edit, Bot } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Chapter, ProgressData } from '@/hooks/use-progress-data';
import { ExamSetupDialog } from './exam-setup-dialog';
import { generateChapters } from '@/app/actions/generate-chapters';


type ProgressGridProps = {
  initialData: ProgressData | null;
  onDataChange: (data: ProgressData) => void;
  isReadOnly?: boolean;
}

export function ProgressGrid({ initialData, onDataChange, isReadOnly = false }: ProgressGridProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [data, setData] = useState<ProgressData | null>(initialData);
  const [activeSubjectId, setActiveSubjectId] = useState<number | null>(null);
  
  const [newModuleName, setNewModuleName] = useState("");
  const [newChapterName, setNewChapterName] = useState("");
  const [chapterSubjectId, setChapterSubjectId] = useState<number | null>(null);
  const [newSubjectName, setNewSubjectName] = useState("");

  const [isAddModuleOpen, setAddModuleOpen] = useState(false);
  const [isAddChapterOpen, setAddChapterOpen] = useState(false);
  const [isAddSubjectOpen, setAddSubjectOpen] = useState(false);

  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [isEditChapterOpen, setEditChapterOpen] = useState(false);
  const [updatedChapterName, setUpdatedChapterName] = useState("");

  const [isGenerating, startGeneratingTransition] = useTransition();

  useEffect(() => {
    setData(initialData);
    if (initialData?.subjects && initialData.subjects.length > 0) {
      if (!activeSubjectId || !initialData.subjects.some(s => s.id === activeSubjectId)) {
        setActiveSubjectId(initialData.subjects[0].id);
      }
    } else {
      setActiveSubjectId(null);
    }
  }, [initialData, activeSubjectId]);

  useEffect(() => {
    if (isAddChapterOpen) {
      setChapterSubjectId(activeSubjectId);
    }
  }, [isAddChapterOpen, activeSubjectId])

  useEffect(() => {
    if (editingChapter) {
        setUpdatedChapterName(editingChapter.name);
        setEditChapterOpen(true);
    } else {
        setEditChapterOpen(false);
        setUpdatedChapterName("");
    }
  }, [editingChapter]);

  const activeChapters = useMemo(() => {
    return data?.chapters.filter(c => c.subject_id === activeSubjectId) || [];
  }, [data?.chapters, activeSubjectId]);
  
  const activeSubject = useMemo(() => {
    return data?.subjects.find(s => s.id === activeSubjectId);
  }, [data?.subjects, activeSubjectId]);

  if (!data || !data.exam_setting) {
    return <ExamSetupDialog onSetupComplete={onDataChange} />;
  }

  const handleCheckboxChange = async (chapterId: number, moduleId: number, currentState: boolean) => {
    if (isReadOnly || !user || !data) return;

    const newCompletedState = !currentState;
    
    let progressExists = false;
    const updatedProgress = data.progress.map(p => {
      if (p.chapter_id === chapterId && p.module_id === moduleId) {
        progressExists = true;
        return { ...p, completed: newCompletedState };
      }
      return p;
    });

    if (!progressExists) {
      const optimisticProgress = { id: Date.now(), user_id: user.id, chapter_id: chapterId, module_id: moduleId, completed: newCompletedState, created_at: new Date().toISOString() };
      updatedProgress.push(optimisticProgress);
    }

    onDataChange({ ...data, progress: updatedProgress });

    const { error } = await supabase.from('progress').upsert({
      user_id: user.id,
      chapter_id: chapterId,
      module_id: moduleId,
      completed: newCompletedState
    }, { onConflict: 'user_id, chapter_id, module_id' });

    if (error) {
      toast({ variant: 'destructive', title: "Sync Error", description: "Failed to save progress." });
      onDataChange({ ...data });
    }
  };

  const handleAddModule = async () => {
    if (!newModuleName.trim() || !user || !data) return;
    const { data: newModule, error } = await supabase.from('modules').insert({ user_id: user.id, name: newModuleName.trim() }).select().single();
    if (error) {
      toast({ variant: 'destructive', title: "Error", description: "Failed to add module."});
      return;
    }
    onDataChange({ ...data, modules: [...data.modules, newModule] });
    setNewModuleName("");
    setAddModuleOpen(false);
    toast({ title: "Module Added" });
  };
  
  const handleDeleteModule = async (moduleId: number) => {
    if (!user || !data) return;
    const originalModules = data.modules;
    onDataChange({ ...data, modules: data.modules.filter(m => m.id !== moduleId) });

    const { error } = await supabase.from('modules').delete().eq('id', moduleId);
    if (error) {
      toast({ variant: 'destructive', title: "Error", description: "Failed to delete module." });
      onDataChange({ ...data, modules: originalModules }); // Revert
    } else {
      toast({ title: "Module Deleted" });
    }
  };

  const handleAddSubject = async () => {
    if (!newSubjectName.trim() || !user || !data) return;
    const { data: newSubject, error } = await supabase.from('subjects').insert({ user_id: user.id, name: newSubjectName.trim() }).select().single();
    if (error) {
      toast({ variant: 'destructive', title: "Error", description: "Subject might already exist." });
      return;
    }
    onDataChange({ ...data, subjects: [...data.subjects, newSubject] });
    setNewSubjectName("");
    setAddSubjectOpen(false);
    toast({ title: "Subject Added" });
  }

  const handleDeleteSubject = async (subjectId: number) => {
    if (!user || !data) return;
    const originalSubjects = data.subjects;
    const originalChapters = data.chapters;
    onDataChange({ 
      ...data, 
      subjects: data.subjects.filter(s => s.id !== subjectId),
      chapters: data.chapters.filter(c => c.subject_id !== subjectId)
    });
    
    const { error } = await supabase.from('subjects').delete().eq('id', subjectId);
    
    if (error) {
      toast({ variant: 'destructive', title: "Error", description: "Failed to delete subject." });
      onDataChange({ ...data, subjects: originalSubjects, chapters: originalChapters });
    } else {
      toast({ title: "Subject Deleted" });
      if (activeSubjectId === subjectId) {
        setActiveSubjectId(data.subjects.length > 1 ? data.subjects.filter(s => s.id !== subjectId)[0].id : null);
      }
    }
  }

  const handleAddChapter = async () => {
    if (!newChapterName.trim() || !user || !chapterSubjectId || !data) {
       toast({ variant: 'destructive', title: "Error", description: "Please select a subject and enter a chapter name." });
      return;
    }
    const { data: newChapter, error } = await supabase.from('chapters').insert({ user_id: user.id, subject_id: chapterSubjectId, name: newChapterName.trim() }).select().single();
    if (error) {
      toast({ variant: 'destructive', title: "Error", description: "Chapter might already exist for this subject." });
      return;
    }
    onDataChange({ ...data, chapters: [...data.chapters, newChapter] });
    setNewChapterName("");
    setAddChapterOpen(false);
    toast({ title: "Chapter Added" });
  }

  const handleDeleteChapter = async (chapterId: number) => {
     if (!user || !data) return;
    const originalChapters = data.chapters;
    onDataChange({ ...data, chapters: data.chapters.filter(c => c.id !== chapterId) });

    const { error } = await supabase.from('chapters').delete().eq('id', chapterId);
    if (error) {
      toast({ variant: 'destructive', title: "Error", description: "Failed to delete chapter." });
      onDataChange({ ...data, chapters: originalChapters });
    } else {
      toast({ title: "Chapter Deleted" });
    }
  }

  const handleUpdateChapter = async () => {
    if (!updatedChapterName.trim() || !editingChapter || !data) return;
    
    const originalChapters = data.chapters;
    const updatedChapters = data.chapters.map(c => 
        c.id === editingChapter.id ? { ...c, name: updatedChapterName.trim() } : c
    );
    onDataChange({ ...data, chapters: updatedChapters });
    setEditingChapter(null);

    const { error } = await supabase
      .from('chapters')
      .update({ name: updatedChapterName.trim() })
      .eq('id', editingChapter.id);

    if (error) {
      toast({ variant: 'destructive', title: "Error", description: "Failed to update chapter." });
      onDataChange({ ...data, chapters: originalChapters });
    } else {
      toast({ title: "Chapter Updated" });
    }
  };

  const handleGenerateChapters = async () => {
    if (!user || !data?.exam_setting || !data.subjects.length) {
      toast({ variant: 'destructive', title: "Error", description: "Cannot generate chapters without exam and subject information." });
      return;
    }

    startGeneratingTransition(async () => {
      try {
        const result = await generateChapters({
          examName: data.exam_setting!.exam_name,
          subjects: data.subjects.map(s => s.name)
        });

        const allNewChapters: { name: string; subject_id: number; user_id: string }[] = [];
        
        result.chaptersBySubject.forEach(subjectChapters => {
          const subject = data.subjects.find(s => s.name === subjectChapters.subject);
          if (subject) {
            subjectChapters.chapters.forEach(chapterName => {
              allNewChapters.push({
                name: chapterName,
                subject_id: subject.id,
                user_id: user.id
              });
            });
          }
        });
        
        const { data: insertedChapters, error } = await supabase.from('chapters').insert(allNewChapters).select();

        if (error) {
          throw new Error(error.message);
        }

        if (insertedChapters) {
          onDataChange({ ...data, chapters: [...data.chapters, ...insertedChapters] });
        }

        toast({ title: "Chapters Generated!", description: "AI has populated the chapters for your subjects." });
      } catch (error: any) {
        console.error("Chapter generation failed:", error);
        toast({ variant: 'destructive', title: "Generation Failed", description: error.message || "Could not generate chapters." });
      }
    });
  };


  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
                <CardTitle>Chapter Progress: {data.exam_setting.exam_name}</CardTitle>
                <CardDescription>Track your progress for each module within a chapter.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
                {data.subjects.length > 0 && activeSubjectId && (
                    <Select onValueChange={(val) => setActiveSubjectId(Number(val))} value={String(activeSubjectId)}>
                        <SelectTrigger className="w-48">
                            <SelectValue placeholder="Select a subject" />
                        </SelectTrigger>
                        <SelectContent>
                            {data.subjects.map(subject => (
                                <SelectItem key={subject.id} value={String(subject.id)}>{subject.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                )}
            </div>
        </div>
      </CardHeader>
      <CardContent>
        {!isReadOnly && (
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-lg">Customize Modules</CardTitle>
                      <Dialog open={isAddModuleOpen} onOpenChange={setAddModuleOpen}>
                          <DialogTrigger asChild>
                              <Button variant="ghost" size="sm">
                                  <PlusCircle className="h-4 w-4 mr-2" />
                                  Add Module
                              </Button>
                          </DialogTrigger>
                          <DialogContent>
                              <DialogHeader>
                                  <DialogTitle>Add a New Module</DialogTitle>
                                  <DialogDescription>Create a new item to track for each chapter (e.g., 'Revision 1', 'Mock Test').</DialogDescription>
                              </DialogHeader>
                              <div className="grid gap-4 py-4">
                                  <Label htmlFor="new-module-name">Module Name</Label>
                                  <Input 
                                      id="new-module-name"
                                      value={newModuleName}
                                      onChange={(e) => setNewModuleName(e.target.value)}
                                      placeholder="e.g., Mock Test 1"
                                  />
                              </div>
                              <DialogFooter>
                                  <Button onClick={handleAddModule}>Add</Button>
                              </DialogFooter>
                          </DialogContent>
                      </Dialog>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    {data.modules.map(module => (
                        <div key={module.id} className="flex items-center gap-1 bg-secondary p-1 rounded-md">
                           <span className="text-sm font-normal px-2">{module.name}</span>
                           <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDeleteModule(module.id)}>
                                <Trash className="h-3 w-3" />
                           </Button>
                        </div>
                    ))}
                </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-lg">Manage Subjects</CardTitle>
                  <div className="flex items-center gap-2">
                    <Dialog open={isAddSubjectOpen} onOpenChange={setAddSubjectOpen}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="sm"><PlusCircle className="h-4 w-4 mr-2" />Add Subject</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader><DialogTitle>Add New Subject</DialogTitle></DialogHeader>
                            <Input value={newSubjectName} onChange={(e) => setNewSubjectName(e.target.value)} placeholder="Subject Name"/>
                            <DialogFooter><Button onClick={handleAddSubject}>Add Subject</Button></DialogFooter>
                        </DialogContent>
                    </Dialog>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {data.subjects.map(subject => (
                  <div key={subject.id} className="flex items-center gap-1 bg-secondary p-1 rounded-md">
                    <span className="text-sm font-normal px-2">{subject.name}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDeleteSubject(subject.id)}>
                      <Trash className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Dialog for editing a chapter */}
        <Dialog open={isEditChapterOpen} onOpenChange={(isOpen) => !isOpen && setEditingChapter(null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Chapter Name</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <Label htmlFor="edit-chapter-name">Chapter Name</Label>
                    <Input 
                        id="edit-chapter-name"
                        value={updatedChapterName}
                        onChange={(e) => setUpdatedChapterName(e.target.value)}
                    />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setEditingChapter(null)}>Cancel</Button>
                    <Button onClick={handleUpdateChapter}>Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>


        <div className="overflow-x-auto">
            <Table>
            <TableHeader>
                <TableRow>
                <TableHead className="min-w-[300px] font-bold sticky left-0 bg-background z-10">
                    <div className='flex justify-between items-center'>
                        <span>Chapter ({activeSubject?.name || '...'})</span>
                        {!isReadOnly && (
                            <div className="flex items-center gap-1">
                                <Button variant="ghost" size="sm" onClick={handleGenerateChapters} disabled={isGenerating}>
                                    <Bot className="h-4 w-4 mr-2" />
                                    {isGenerating ? 'Generating...' : 'AI Generate'}
                                </Button>
                                <Dialog open={isAddChapterOpen} onOpenChange={setAddChapterOpen}>
                                    <DialogTrigger asChild>
                                        <Button variant="ghost" size="sm"><Plus className="h-4 w-4 mr-2" />Add Chapter</Button>
                                    </DialogTrigger>
                                    <DialogContent>
                                        <DialogHeader>
                                        <DialogTitle>Add New Chapter</DialogTitle>
                                        <DialogDescription>Select the subject and enter the name for the new chapter.</DialogDescription>
                                        </DialogHeader>
                                        <div className="grid gap-4 py-4">
                                        <div className="grid gap-2">
                                            <Label htmlFor="subject-select">Subject</Label>
                                            <Select onValueChange={(val) => setChapterSubjectId(Number(val))} value={chapterSubjectId ? String(chapterSubjectId) : ''}>
                                                <SelectTrigger id="subject-select">
                                                    <SelectValue placeholder="Select a subject" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {data.subjects.map(subject => (
                                                        <SelectItem key={subject.id} value={String(subject.id)}>{subject.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="grid gap-2">
                                            <Label htmlFor="chapter-name">Chapter Name</Label>
                                            <Input id="chapter-name" value={newChapterName} onChange={(e) => setNewChapterName(e.target.value)} placeholder="e.g., Kinematics"/>
                                        </div>
                                        </div>
                                        <DialogFooter><Button onClick={handleAddChapter}>Add Chapter</Button></DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </div>
                        )}
                    </div>
                </TableHead>
                {data.modules.map(module => (
                    <TableHead key={module.id} className="text-center font-bold">{module.name}</TableHead>
                ))}
                {!isReadOnly && <TableHead className="w-24"></TableHead>}
                </TableRow>
            </TableHeader>
            <TableBody>
                {activeChapters.map(chapter => (
                <TableRow key={chapter.id}>
                    <TableCell className="font-medium sticky left-0 bg-background z-10">
                        {chapter.name}
                    </TableCell>
                    {data.modules.map(module => {
                      const isChecked = !!data.progress.find(p => p.chapter_id === chapter.id && p.module_id === module.id)?.completed;
                      return (
                        <TableCell key={module.id} className="text-center">
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() => handleCheckboxChange(chapter.id, module.id, isChecked)}
                              disabled={isReadOnly}
                              aria-label={`Mark ${module.name} as complete for ${chapter.name}`}
                            />
                        </TableCell>
                      )
                    })}
                    {!isReadOnly && (
                      <TableCell className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className='h-8 w-8' onClick={() => setEditingChapter(chapter)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className='h-8 w-8' onClick={() => handleDeleteChapter(chapter.id)}>
                            <Trash className="h-4 w-4" />
                          </Button>
                      </TableCell>
                    )}
                </TableRow>
                ))}
            </TableBody>
            </Table>
        </div>
        {activeChapters.length === 0 && (
          <div className="text-center text-muted-foreground p-8">
            <p>No chapters found for {activeSubject?.name}.</p>
            <p>Click 'Add Chapter' or 'AI Generate' in the table header to get started.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

