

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
import { Trash, PlusCircle, Plus, Edit, Loader2, BrainCircuit, ArrowUp, ArrowDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Chapter, ProgressData, Subject, Module } from '@/hooks/use-progress-data';
import { ExamSetupDialog } from './exam-setup-dialog';
import { generateChapters } from '@/ai/flows/generate-chapters-flow';

type ProgressGridProps = {
  initialData: ProgressData | null;
  onDataChange: () => void;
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
  
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [isEditSubjectOpen, setEditSubjectOpen] = useState(false);
  const [updatedSubjectName, setUpdatedSubjectName] = useState("");
  
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [isEditModuleOpen, setEditModuleOpen] = useState(false);
  const [updatedModuleName, setUpdatedModuleName] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [isGenerating, startGeneratingTransition] = useTransition();

  useEffect(() => {
    setData(initialData);
    if (initialData?.subjects && initialData.subjects.length > 0) {
      const sortedSubjects = [...initialData.subjects].sort((a,b) => a.position - b.position);
      if (!activeSubjectId || !sortedSubjects.some(s => s.id === activeSubjectId)) {
        setActiveSubjectId(sortedSubjects[0].id);
      }
    } else {
      setActiveSubjectId(null);
    }
  }, [initialData, activeSubjectId]);

  useEffect(() => {
    if (editingChapter) {
        setUpdatedChapterName(editingChapter.name);
        setEditChapterOpen(true);
    } else {
        setEditChapterOpen(false);
        setUpdatedChapterName("");
    }
  }, [editingChapter]);

  useEffect(() => {
    if (editingSubject) {
        setUpdatedSubjectName(editingSubject.name);
        setEditSubjectOpen(true);
    } else {
        setEditSubjectOpen(false);
        setUpdatedSubjectName("");
    }
  }, [editingSubject]);
  
  useEffect(() => {
    if (editingModule) {
      setUpdatedModuleName(editingModule.name);
      setEditModuleOpen(true);
    } else {
      setEditModuleOpen(false);
      setUpdatedModuleName("");
    }
  }, [editingModule]);
  
  const activeSubject = useMemo(() => {
    if (!activeSubjectId) return null;
    return (data?.subjects || []).find(s => s.id === activeSubjectId);
  }, [data?.subjects, activeSubjectId]);

  const activeChapters = useMemo(() => {
    if (!activeSubjectId) return [];
    return (data?.chapters || []).filter(c => c.subject_id === activeSubjectId);
  }, [data?.chapters, activeSubjectId]);
  
  const sortedModules = useMemo(() => {
    if (!data?.modules) return [];
    return [...data.modules].sort((a, b) => a.position - b.position);
  }, [data?.modules]);

  const sortedSubjects = useMemo(() => {
    if (!data?.subjects) return [];
    return [...data.subjects].sort((a,b) => a.position - b.position);
  }, [data?.subjects]);

  if (!data || !data.exam_setting) {
    return <ExamSetupDialog onSetupComplete={onDataChange} />;
  }

  const handleCheckboxChange = async (chapterId: number, moduleId: number) => {
    if (isReadOnly || !user) return;
    
    // Optimistically update UI
    setData(currentData => {
      if (!currentData) return null;
      
      const progressArray = currentData.progress || [];
      const existingIndex = progressArray.findIndex(p => p.chapter_id === chapterId && p.module_id === moduleId);
      const isCompleted = existingIndex !== -1 ? !progressArray[existingIndex].completed : true;

      if (existingIndex !== -1) {
        const updatedProgress = [...progressArray];
        updatedProgress[existingIndex] = { ...updatedProgress[existingIndex], completed: isCompleted };
        return { ...currentData, progress: updatedProgress };
      } else {
        return { 
          ...currentData, 
          progress: [
            ...progressArray, 
            { id: -1, user_id: user.id, chapter_id: chapterId, module_id: moduleId, completed: true, created_at: new Date().toISOString() }
          ] 
        };
      }
    });

    try {
      const { data: existingProgress, error: fetchError } = await supabase
        .from('progress')
        .select('id, completed')
        .eq('user_id', user.id)
        .eq('chapter_id', chapterId)
        .eq('module_id', moduleId)
        .single();
      
      if (fetchError && fetchError.code !== 'PGRST116') { // Ignore "exact one row" error
        throw fetchError;
      }
      
      const isCompleted = existingProgress ? !existingProgress.completed : true;

      const { error: upsertError } = await supabase
        .from('progress')
        .upsert({
            id: existingProgress?.id,
            user_id: user.id,
            chapter_id: chapterId,
            module_id: moduleId,
            completed: isCompleted,
            completed_at: isCompleted ? new Date().toISOString() : null
        }, { onConflict: 'user_id,chapter_id,module_id' });
        
      if (upsertError) throw upsertError;

      // Data is already updated optimistically, but a refetch ensures consistency
      await onDataChange();
      
    } catch (error) {
      toast({ variant: 'destructive', title: "Sync Error", description: "Failed to save progress. Reverting." });
      // Revert UI on error by refetching original data
      await onDataChange();
    }
  };

  const handleAddModule = async () => {
    if (!newModuleName.trim() || !user || !data) return;
    setIsSaving(true);
    const newPosition = data.modules.length > 0 ? Math.max(...data.modules.map(m => m.position)) + 1 : 1;
    try {
      const { error } = await supabase.from('modules').insert({ user_id: user.id, name: newModuleName.trim(), position: newPosition }).select().single();
      if (error) throw error;
      toast({ title: "Module Added" });
      setNewModuleName("");
      setAddModuleOpen(false);
      onDataChange();
    } catch (error: any) {
       toast({ variant: 'destructive', title: "Error", description: "Failed to add module."});
    } finally {
        setIsSaving(false);
    }
  };

  const handleUpdateModule = async () => {
    if (!updatedModuleName.trim() || !editingModule) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from('modules').update({ name: updatedModuleName.trim() }).eq('id', editingModule.id);
      if (error) throw error;
      toast({ title: "Module Updated" });
      setEditingModule(null);
      onDataChange();
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error", description: "Failed to update module." });
    } finally {
        setIsSaving(false);
    }
  };
  
  const handleDeleteModule = async (moduleId: number) => {
    if (!user || !data) return;
    const { error } = await supabase.from('modules').delete().eq('id', moduleId);
    if (error) {
      toast({ variant: 'destructive', title: "Error", description: "Failed to delete module." });
    } else {
      toast({ title: "Module Deleted" });
      onDataChange();
    }
  };

  const handleReorderModule = async (moduleToMove: Module, direction: 'up' | 'down') => {
    if (!data?.modules || isSaving) return;
    
    const orderedModules = [...data.modules].sort((a,b) => a.position - b.position);
    const currentIndex = orderedModules.findIndex(m => m.id === moduleToMove.id);

    if ((direction === 'up' && currentIndex === 0) || (direction === 'down' && currentIndex === orderedModules.length - 1)) {
        return;
    }

    const otherIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    const otherModule = orderedModules[otherIndex];

    const newModuleToMovePosition = otherModule.position;
    const newOtherModulePosition = moduleToMove.position;

    setIsSaving(true);
    
    // Perform two separate updates instead of one upsert
    const { error: error1 } = await supabase
        .from('modules')
        .update({ position: newModuleToMovePosition })
        .eq('id', moduleToMove.id);

    const { error: error2 } = await supabase
        .from('modules')
        .update({ position: newOtherModulePosition })
        .eq('id', otherModule.id);
    
    setIsSaving(false);

    if (error1 || error2) {
        toast({ variant: "destructive", title: "Reorder Failed", description: (error1?.message || error2?.message) });
    } else {
        onDataChange();
    }
  };

  const handleAddSubject = async () => {
    if (!newSubjectName.trim() || !user || !data) return;
    setIsSaving(true);
    const newPosition = data.subjects.length > 0 ? Math.max(...data.subjects.map(s => s.position)) + 1 : 1;
    try {
      const { data: newSubject, error } = await supabase.from('subjects').insert({ user_id: user.id, name: newSubjectName.trim(), position: newPosition }).select().single();
      if (error) throw error;
      toast({ title: "Subject Added" });
      setNewSubjectName("");
      setAddSubjectOpen(false);
      onDataChange();
      if (newSubject) {
        // We can't setActiveSubjectId here directly because we need to wait for the refetch
      }
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error", description: "Subject might already exist." });
    } finally {
        setIsSaving(false);
    }
  }

  const handleDeleteSubject = async (subjectId: number) => {
    if (!user || !data) return;
    const { error } = await supabase.from('subjects').delete().eq('id', subjectId);
    if (error) {
      toast({ variant: 'destructive', title: "Error", description: "Failed to delete subject." });
    } else {
      toast({ title: "Subject Deleted" });
      onDataChange();
    }
  }

  const handleUpdateSubject = async () => {
    if (!updatedSubjectName.trim() || !editingSubject || !data) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('subjects')
        .update({ name: updatedSubjectName.trim() })
        .eq('id', editingSubject.id);
      if (error) throw error;
      toast({ title: "Subject Updated" });
      setEditingSubject(null);
      onDataChange();
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error", description: "Failed to update subject." });
    } finally {
        setIsSaving(false);
    }
  };

  const handleReorderSubject = async (subjectToMove: Subject, direction: 'up' | 'down') => {
    if (!data?.subjects || isSaving) return;

    const orderedSubjects = [...data.subjects].sort((a,b) => a.position - b.position);
    const currentIndex = orderedSubjects.findIndex(s => s.id === subjectToMove.id);

    if ((direction === 'up' && currentIndex === 0) || (direction === 'down' && currentIndex === orderedSubjects.length - 1)) {
        return;
    }

    const otherIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    const otherSubject = orderedSubjects[otherIndex];
    
    const newSubjectToMovePosition = otherSubject.position;
    const newOtherSubjectPosition = subjectToMove.position;

    setIsSaving(true);

    const { error: error1 } = await supabase
        .from('subjects')
        .update({ position: newSubjectToMovePosition })
        .eq('id', subjectToMove.id);

    const { error: error2 } = await supabase
        .from('subjects')
        .update({ position: newOtherSubjectPosition })
        .eq('id', otherSubject.id);

    setIsSaving(false);

    if (error1 || error2) {
        toast({ variant: "destructive", title: "Reorder Failed", description: (error1?.message || error2?.message) });
    } else {
        onDataChange();
    }
};

  const handleAddChapter = async () => {
    if (!newChapterName.trim() || !user || !chapterSubjectId || !data) {
       toast({ variant: 'destructive', title: "Error", description: "Please select a subject and enter a chapter name." });
      return;
    }
    setIsSaving(true);
    try {
      const { error } = await supabase.from('chapters').insert({ user_id: user.id, subject_id: chapterSubjectId, name: newChapterName.trim() }).select().single();
      if (error) throw error;
      toast({ title: "Chapter Added" });
      setNewChapterName("");
      setAddChapterOpen(false);
      onDataChange();
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error", description: "Chapter might already exist for this subject." });
    } finally {
        setIsSaving(false);
    }
  }

  const handleDeleteChapter = async (chapterId: number) => {
     if (!user || !data) return;
    if (!confirm("Are you sure you want to delete this chapter? This will also delete its progress data.")) {
        return;
    }
    const { error } = await supabase.from('chapters').delete().eq('id', chapterId);
    if (error) {
      toast({ variant: 'destructive', title: "Error", description: "Failed to delete chapter." });
    } else {
      toast({ title: "Chapter Deleted" });
      onDataChange();
    }
  }

  const handleUpdateChapter = async () => {
    if (!updatedChapterName.trim() || !editingChapter || !data) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('chapters')
        .update({ name: updatedChapterName.trim() })
        .eq('id', editingChapter.id);
      if (error) throw error;
      toast({ title: "Chapter Updated" });
      setEditingChapter(null);
      onDataChange();
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Error", description: "Failed to update chapter." });
    } finally {
        setIsSaving(false);
    }
  };

  const handleGenerateChapters = async () => {
    if (!activeSubject || !data.exam_setting || !user) return;

    startGeneratingTransition(async () => {
      toast({ title: '🤖 Generating chapters...', description: `Finding chapters for ${activeSubject.name}. Please wait.` });
      try {
        await generateChapters({
          userId: user.id,
          subjectId: activeSubject.id,
          subjectName: activeSubject.name,
          examName: data.exam_setting.exam_name,
          existingChapters: activeChapters.map(c => c.name)
        });
        toast({ title: '✅ Chapters Added!', description: `New chapters have been added to ${activeSubject.name}.` });
        onDataChange();
      } catch (error: any) {
        console.error('Chapter generation failed:', error);
        toast({ variant: 'destructive', title: 'Chapter Generation Failed', description: error.message });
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
                {!isReadOnly && activeSubject && user && (
                  <Button variant="outline" size="sm" onClick={handleGenerateChapters} disabled={isGenerating}>
                    {isGenerating ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <BrainCircuit className="h-4 w-4 mr-2" />
                    )}
                    Generate Chapters
                  </Button>
                )}
                {data.subjects.length > 0 && activeSubjectId && (
                    <Select onValueChange={(val) => setActiveSubjectId(Number(val))} value={String(activeSubjectId)}>
                        <SelectTrigger className="w-48">
                            <SelectValue placeholder="Select a subject" />
                        </SelectTrigger>
                        <SelectContent>
                            {sortedSubjects.map(subject => (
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
                      <Dialog open={isAddModuleOpen} onOpenChange={(isOpen) => {
                          setAddModuleOpen(isOpen);
                          if (!isOpen) setNewModuleName('');
                      }}>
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
                                      disabled={isSaving}
                                  />
                              </div>
                              <DialogFooter>
                                  <Button onClick={handleAddModule} disabled={isSaving}>
                                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Add
                                  </Button>
                              </DialogFooter>
                          </DialogContent>
                      </Dialog>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                    {sortedModules.map((module, index) => (
                        <div key={module.id} className="flex items-center justify-between gap-1 bg-secondary p-1 rounded-md">
                           <span className="text-sm font-normal px-2 flex-1">{module.name}</span>
                           <div className='flex items-center'>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleReorderModule(module, 'up')} disabled={isSaving || index === 0}>
                                <ArrowUp className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleReorderModule(module, 'down')} disabled={isSaving || index === sortedModules.length - 1}>
                                <ArrowDown className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingModule(module)}>
                                <Edit className="h-3 w-3" />
                            </Button>
                           <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDeleteModule(module.id)}>
                                <Trash className="h-3 w-3" />
                           </Button>
                           </div>
                        </div>
                    ))}
                </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-lg">Manage Subjects</CardTitle>
                  <div className="flex items-center gap-2">
                    <Dialog open={isAddSubjectOpen} onOpenChange={(isOpen) => {
                        setAddSubjectOpen(isOpen);
                        if (!isOpen) setNewSubjectName('');
                    }}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="sm"><PlusCircle className="h-4 w-4 mr-2" />Add Subject</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader><DialogTitle>Add New Subject</DialogTitle></DialogHeader>
                            <Input value={newSubjectName} onChange={(e) => setNewSubjectName(e.target.value)} placeholder="Subject Name" disabled={isSaving}/>
                            <DialogFooter>
                              <Button onClick={handleAddSubject} disabled={isSaving}>
                                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Add Subject
                              </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                {sortedSubjects.map((subject, index) => (
                  <div key={subject.id} className="flex items-center justify-between gap-1 bg-secondary p-1 rounded-md">
                    <span className="text-sm font-normal px-2 flex-1">{subject.name}</span>
                    <div className='flex items-center'>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleReorderSubject(subject, 'up')} disabled={isSaving || index === 0}>
                        <ArrowUp className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleReorderSubject(subject, 'down')} disabled={isSaving || index === sortedSubjects.length - 1}>
                        <ArrowDown className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingSubject(subject)}>
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDeleteSubject(subject.id)}>
                        <Trash className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}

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
                        disabled={isSaving}
                    />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setEditingChapter(null)} disabled={isSaving}>Cancel</Button>
                    <Button onClick={handleUpdateChapter} disabled={isSaving}>
                      {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Save Changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        
        <Dialog open={isEditSubjectOpen} onOpenChange={(isOpen) => !isOpen && setEditingSubject(null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Subject Name</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <Label htmlFor="edit-subject-name">Subject Name</Label>
                    <Input 
                        id="edit-subject-name"
                        value={updatedSubjectName}
                        onChange={(e) => setUpdatedSubjectName(e.target.value)}
                        disabled={isSaving}
                    />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setEditingSubject(null)} disabled={isSaving}>Cancel</Button>
                    <Button onClick={handleUpdateSubject} disabled={isSaving}>
                      {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Save Changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
        
        <Dialog open={isEditModuleOpen} onOpenChange={(isOpen) => !isOpen && setEditingModule(null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Edit Module Name</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <Label htmlFor="edit-module-name">Module Name</Label>
                    <Input 
                        id="edit-module-name"
                        value={updatedModuleName}
                        onChange={(e) => setUpdatedModuleName(e.target.value)}
                        disabled={isSaving}
                    />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setEditingModule(null)} disabled={isSaving}>Cancel</Button>
                    <Button onClick={handleUpdateModule} disabled={isSaving}>
                      {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Save Changes
                    </Button>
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
                            <Dialog open={isAddChapterOpen} onOpenChange={(isOpen) => {
                                setAddChapterOpen(isOpen);
                                if (!isOpen) setNewChapterName('');
                            }}>
                                <DialogTrigger asChild>
                                    <Button 
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setChapterSubjectId(activeSubjectId);
                                      }}
                                    >
                                      <Plus className="h-4 w-4 mr-2" />Add Chapter
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                    <DialogTitle>Add New Chapter</DialogTitle>
                                    <DialogDescription>Select the subject and enter the name for the new chapter.</DialogDescription>
                                    </DialogHeader>
                                    <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="subject-select">Subject</Label>
                                        <Select onValueChange={(val) => setChapterSubjectId(Number(val))} defaultValue={chapterSubjectId ? String(chapterSubjectId) : ''} disabled={isSaving}>
                                            <SelectTrigger id="subject-select">
                                                <SelectValue placeholder="Select a subject" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {sortedSubjects.map(subject => (
                                                    <SelectItem key={subject.id} value={String(subject.id)}>{subject.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="chapter-name">Chapter Name</Label>
                                        <Input id="chapter-name" value={newChapterName} onChange={(e) => setNewChapterName(e.target.value)} placeholder="e.g., Kinematics" disabled={isSaving}/>
                                    </div>
                                    </div>
                                    <DialogFooter>
                                      <Button onClick={handleAddChapter} disabled={isSaving}>
                                        {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Add Chapter
                                      </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        )}
                    </div>
                </TableHead>
                {sortedModules.map(module => (
                    <TableHead key={module.id} className="text-center font-bold">{module.name}</TableHead>
                ))}
                {!isReadOnly && <TableHead className="w-24 text-right">Actions</TableHead>}
                </TableRow>
            </TableHeader>
            <TableBody>
                {activeChapters.map(chapter => (
                    <TableRow key={chapter.id}>
                        <TableCell className="sticky left-0 bg-background z-10 font-medium">{chapter.name}</TableCell>
                        {sortedModules.map(module => {
                          const progressItem = (data.progress || []).find(p => p.chapter_id === chapter.id && p.module_id === module.id);
                          const isChecked = !!progressItem?.completed;
                          return (
                            <TableCell key={module.id} className="text-center">
                                <Checkbox
                                  checked={isChecked}
                                  onCheckedChange={() => handleCheckboxChange(chapter.id, module.id)}
                                  disabled={isReadOnly}
                                />
                            </TableCell>
                          )
                        })}
                        {!isReadOnly && (
                          <TableCell>
                            <div className="flex items-center justify-end gap-0">
                                <Button variant="ghost" size="icon" className='h-8 w-8' onClick={() => setEditingChapter(chapter)}>
                                    <Edit className="h-4 w-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className='h-8 w-8' onClick={() => handleDeleteChapter(chapter.id)}>
                                    <Trash className="h-4 w-4" />
                                </Button>
                            </div>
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
            {!isReadOnly && <p>Click 'Add Chapter' or 'Generate Chapters' to get started.</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
