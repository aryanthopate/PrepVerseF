"use client";

import React, { useState } from 'react';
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
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Edit, Trash, PlusCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Mock Data based on your prompt
const modulesConfig = [
  { id: 'notes', name: 'Notes' },
  { id: 'short_notes', name: 'Short Notes' },
  { id: 'questions', name: 'Questions' },
  { id: 'revision', name: 'Revision' },
];

const jeeSubjects = {
  Physics: ["Kinematics", "Laws of Motion", "Work, Energy, Power", "Rotational Motion", "Gravitation", "Properties of Solids and Liquids", "Thermodynamics", "Optics", "Electrostatics"],
  Chemistry: ["Some Basic Concepts of Chemistry", "Structure of Atom", "Chemical Bonding", "States of Matter", "Thermodynamics", "Equilibrium", "Redox Reactions", "Organic Chemistry - Basic Principles"],
  Mathematics: ["Sets, Relations and Functions", "Complex Numbers", "Matrices and Determinants", "Permutations and Combinations", "Binomial Theorem", "Sequences and Series", "Calculus", "Coordinate Geometry"],
};

const exams = ["JEE", "NEET", "UPSC"];

type ProgressGridProps = {
  isReadOnly?: boolean;
}

export function ProgressGrid({ isReadOnly = false }: ProgressGridProps) {
  const [selectedSubject, setSelectedSubject] = useState('Physics');
  const [chapters, setChapters] = useState(jeeSubjects.Physics);
  const [modules, setModules] = useState(modulesConfig);
  const [editingModule, setEditingModule] = useState<null | { id: string; name: string }>(null);
  const [newModuleName, setNewModuleName] = useState("");
  const [isAddModuleOpen, setAddModuleOpen] = useState(false);
  const [isChooseExamOpen, setChooseExamOpen] = useState(false);
  const { toast } = useToast();

  // In a real app, this state would come from a database
  const [progress, setProgress] = useState<Record<string, Record<string, boolean>>>({});

  const handleSubjectChange = (subject: string) => {
    setSelectedSubject(subject);
    setChapters(jeeSubjects[subject as keyof typeof jeeSubjects]);
  };

  const handleCheckboxChange = (chapter: string, moduleId: string) => {
    if (isReadOnly) return;
    setProgress(prev => {
        const newProgress = { ...prev };
        if (!newProgress[chapter]) {
            newProgress[chapter] = {};
        }
        newProgress[chapter] = {
            ...newProgress[chapter],
            [moduleId]: !newProgress[chapter]?.[moduleId],
        };
        return newProgress;
    });
  };

  const handleSaveModule = () => {
    if (editingModule) {
      setModules(mods => mods.map(m => m.id === editingModule.id ? editingModule : m));
      setEditingModule(null);
    }
  };

  const handleAddModule = () => {
    if (newModuleName.trim()) {
      const newModule = {
        id: newModuleName.toLowerCase().replace(/\s+/g, '_') + '_' + Date.now(),
        name: newModuleName.trim(),
      };
      setModules(prev => [...prev, newModule]);
      setNewModuleName("");
      setAddModuleOpen(false);
      toast({ title: "Module Added", description: `"${newModule.name}" has been added.` });
    }
  };

  const handleDeleteModule = (moduleId: string) => {
    setModules(prev => prev.filter(m => m.id !== moduleId));
    // Also remove progress for that module
    setProgress(prev => {
        const newProgress = {...prev};
        Object.keys(newProgress).forEach(chapter => {
            delete newProgress[chapter][moduleId];
        });
        return newProgress;
    });
    toast({ title: "Module Removed" });
  };
  

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
                <CardTitle>Chapter Progress</CardTitle>
                <CardDescription>Track your progress for each module within a chapter.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
                <Dialog open={isChooseExamOpen} onOpenChange={setChooseExamOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline">Choose Exam</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Choose Your Exam</DialogTitle>
                            <DialogDescription>Select the exam you are preparing for. This will tailor the subjects and chapters for you.</DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                           {exams.map(exam => (
                                <Button key={exam} variant="secondary" onClick={() => {
                                    // Logic to change subjects will be added later
                                    setChooseExamOpen(false);
                                    toast({title: `Switched to ${exam}`});
                                }}>{exam}</Button>
                           ))}
                        </div>
                    </DialogContent>
                </Dialog>
                <div className="w-48">
                    <Select onValueChange={handleSubjectChange} defaultValue={selectedSubject}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select a subject" />
                        </SelectTrigger>
                        <SelectContent>
                            {Object.keys(jeeSubjects).map(subject => (
                                <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        {!isReadOnly && (
            <div className="mb-6 p-4 border rounded-lg">
                <div className="flex justify-between items-center mb-2">
                    <h4 className="font-semibold">Customize Modules</h4>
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
                                <DialogDescription>Create a new item to track for each chapter.</DialogDescription>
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
                <div className="flex flex-wrap gap-2">
                    {modules.map(module => (
                        <div key={module.id} className="flex items-center gap-1 bg-secondary p-1 rounded-md">
                           {editingModule?.id === module.id ? (
                                <Input 
                                    className="h-7"
                                    value={editingModule.name}
                                    onChange={(e) => setEditingModule({...editingModule, name: e.target.value})}
                                    onBlur={handleSaveModule}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSaveModule()}
                                    autoFocus
                                />
                           ) : (
                             <Badge variant="secondary" className="text-sm font-normal">{module.name}</Badge>
                           )}

                           {editingModule?.id !== module.id && (
                            <>
                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingModule(module)}>
                                    <Edit className="h-3 w-3" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDeleteModule(module.id)}>
                                    <Trash className="h-3 w-3" />
                                </Button>
                            </>
                           )}
                        </div>
                    ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Add, edit, or delete your tracking modules.</p>
            </div>
        )}

        <div className="overflow-x-auto">
            <Table>
            <TableHeader>
                <TableRow>
                <TableHead className="w-[300px] font-bold sticky left-0 bg-background z-10">Chapter</TableHead>
                {modules.map(module => (
                    <TableHead key={module.id} className="text-center font-bold">{module.name}</TableHead>
                ))}
                </TableRow>
            </TableHeader>
            <TableBody>
                {chapters.map(chapter => (
                <TableRow key={chapter}>
                    <TableCell className="font-medium sticky left-0 bg-background z-10">{chapter}</TableCell>
                    {modules.map(module => (
                    <TableCell key={module.id} className="text-center">
                        <Checkbox
                        id={`${chapter}-${module.id}`}
                        checked={!!progress[chapter]?.[module.id]}
                        onCheckedChange={() => handleCheckboxChange(chapter, module.id)}
                        disabled={isReadOnly}
                        aria-label={`Mark ${module.name} as complete for ${chapter}`}
                        />
                    </TableCell>
                    ))}
                </TableRow>
                ))}
            </TableBody>
            </Table>
        </div>
      </CardContent>
    </Card>
  );
}
