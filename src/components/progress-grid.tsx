
"use client";

import React, { useState, useEffect, useMemo } from 'react';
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
import { Trash, PlusCircle, Plus, Edit, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Chapter, ProgressData } from '@/hooks/use-progress-data';
import { ExamSetupDialog } from './exam-setup-dialog';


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
  const [isSaving, setIsSaving] = useState(false);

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
    if (editingChapter) {
        setUpdatedChapterName(editingChapter.name);
        setEditChapterOpen(true);
    } else {
        setEditChapterOpen(false);
        setUpdatedChapterName("");
    }
  }, [editingChapter]);

  const activeChapters = useMemo(() => {
    if (!activeSubjectId) return [];
    return (data?.chapters || []).filter(c => c.subject_id === activeSubjectId);
  }, [data?.chapters, activeSubjectId]);
  
  const activeSubject = useMemo(() => {
    if (!activeSubjectId) return null;
    return (data?.subjects || []).find(s => s.id === activeSubjectId);
  }, [data?.subjects, activeSubjectId]);

  if (!data || !data.exam_setting) {
    return <ExamSetupDialog onSetupComplete={onDataChange} />;
  }

  const handleCheckboxChange = async (chapterId: number, moduleId: number, currentState: boolean) => {
    if (isReadOnly || !user || !data) return;
  
    const newCompletedState = !currentState;
    
    // Optimistic UI update
    setData(currentData => {
        if (!currentData) return null;
        
        let progressFound = false;
        const progressArray = currentData.progress || [];
        const updatedProgress = progressArray.map(p => {
            if (p.chapter_id === chapterId && p.module_id === moduleId) {
                progressFound = true;
                return { ...p, completed: newCompletedState, completed_at: newCompletedState ? new Date().toISOString() : null };
            }
            return p;
        });

        if (!progressFound) {
            // This is the first time this checkbox is being ticked
            // Create a new progress object and add it to the array
            const newProgressItem = {
                id: Date.now(), // Temporary ID, will be replaced on refetch
                user_id: user.id,
                chapter_id: chapterId,
                module_id: moduleId,
                completed: newCompletedState,
                created_at: new Date().toISOString(),
                completed_at: newCompletedState ? new Date().toISOString() : null
            };
            return {
                ...currentData,
                progress: [...updatedProgress, newProgressItem]
            };
        }

        return { ...currentData, progress: updatedProgress };
    });
  
    const { error } = await supabase.from('progress').upsert({
      user_id: user.id,
      chapter_id: chapterId,
      module_id: moduleId,
      completed: newCompletedState,
      completed_at: newCompletedState ? new Date().toISOString() : null
    }, { onConflict: 'user_id, chapter_id, module_id' });
  
    if (error) {
      toast({ variant: 'destructive', title: "Sync Error", description: "Failed to save progress." });
      onDataChange(); // Revert on error
    } else {
      // Refetch data to get the real ID and ensure consistency
      onDataChange();
    }
  };

  const handleAddModule = async () => {
    if (!newModuleName.trim() || !user || !data) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from('modules').insert({ user_id: user.id, name: newModuleName.trim() }).select().single();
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

  const handleAddSubject = async () => {
    if (!newSubjectName.trim() || !user || !data) return;
    setIsSaving(true);
    try {
      const { data: newSubject, error } = await supabase.from('subjects').insert({ user_id: user.id, name: newSubjectName.trim() }).select().single();
      if (error) throw error;
      toast({ title: "Subject Added" });
      setNewSubjectName("");
      setAddSubjectOpen(false);
      onDataChange();
      if (newSubject) {
        // We can't setActiveSubjectId here directly because we need to wait for the refetch
        // The parent component will handle setting the active subject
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
                                                {data.subjects.map(subject => (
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
                      const progressItem = (data.progress || []).find(p => p.chapter_id === chapter.id && p.module_id === module.id);
                      const isChecked = !!progressItem?.completed;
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
            <p>Click 'Add Chapter' in the table header to get started.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
