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
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Edit, Trash } from 'lucide-react';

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

type ProgressGridProps = {
  isReadOnly?: boolean;
}

export function ProgressGrid({ isReadOnly = false }: ProgressGridProps) {
  const [selectedSubject, setSelectedSubject] = useState('Physics');
  const [chapters, setChapters] = useState(jeeSubjects.Physics);
  const [modules, setModules] = useState(modulesConfig);
  const [editingModule, setEditingModule] = useState<null | { id: string; name: string }>(null);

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
      if (!newProgress[chapter]) newProgress[chapter] = {};
      newProgress[chapter][moduleId] = !newProgress[chapter]?.[moduleId];
      return newProgress;
    });
  };

  const handleSaveModule = () => {
    if (editingModule) {
      setModules(mods => mods.map(m => m.id === editingModule.id ? editingModule : m));
      setEditingModule(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
            <div>
                <CardTitle>Chapter Progress</CardTitle>
                <CardDescription>Track your progress for each module within a chapter.</CardDescription>
            </div>
            <div className="w-1/4">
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
      </CardHeader>
      <CardContent>
        {!isReadOnly && (
            <div className="mb-6 p-4 border rounded-lg">
                <h4 className="font-semibold mb-2">Customize Modules</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {modules.map(module => (
                        <div key={module.id} className="flex items-center gap-2">
                           {editingModule?.id === module.id ? (
                                <Input 
                                    value={editingModule.name}
                                    onChange={(e) => setEditingModule({...editingModule, name: e.target.value})}
                                />
                           ) : (
                             <Badge variant="secondary" className="text-sm">{module.name}</Badge>
                           )}

                           {editingModule?.id === module.id ? (
                                <Button size="sm" onClick={handleSaveModule}>Save</Button>
                           ) : (
                             <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setEditingModule(module)}>
                                <Edit className="h-4 w-4" />
                            </Button>
                           )}
                        </div>
                    ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Click the edit icon to rename your tracking modules.</p>
            </div>
        )}

        <div className="overflow-x-auto">
            <Table>
            <TableHeader>
                <TableRow>
                <TableHead className="w-[300px] font-bold">Chapter</TableHead>
                {modules.map(module => (
                    <TableHead key={module.id} className="text-center font-bold">{module.name}</TableHead>
                ))}
                </TableRow>
            </TableHeader>
            <TableBody>
                {chapters.map(chapter => (
                <TableRow key={chapter}>
                    <TableCell className="font-medium">{chapter}</TableCell>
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
