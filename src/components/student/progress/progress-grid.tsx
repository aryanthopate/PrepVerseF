"use client";

import { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ProgressItem } from '@/lib/types';
import { PlusCircle, Trash2 } from 'lucide-react';

interface ProgressGridProps {
    initialModules: string[];
    initialProgress: ProgressItem[];
}

export function ProgressGrid({ initialModules, initialProgress }: ProgressGridProps) {
    const [modules, setModules] = useState<string[]>(initialModules);
    const [progress, setProgress] = useState<ProgressItem[]>(initialProgress);
    const [newModule, setNewModule] = useState('');

    const handleCheckChange = (chapter: string, module: string, checked: boolean) => {
        setProgress(currentProgress =>
            currentProgress.map(item =>
                item.chapter === chapter ? { ...item, [module]: checked } : item
            )
        );
    };

    const addModule = () => {
        if (newModule && !modules.includes(newModule)) {
            setModules([...modules, newModule]);
            setProgress(progress.map(p => ({...p, [newModule]: false})));
            setNewModule('');
        }
    };
    
    const removeModule = (moduleToRemove: string) => {
        setModules(modules.filter(m => m !== moduleToRemove));
        // Note: data in the removed module column is not deleted from state, just hidden
    };

    return (
        <Card>
            <CardContent className="pt-6">
                <div className="flex justify-end mb-4">
                     <Dialog>
                        <DialogTrigger asChild>
                            <Button>Customize Modules</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Customize Modules</DialogTitle>
                                <DialogDescription>Add or remove tracking modules.</DialogDescription>
                            </DialogHeader>
                            <div className="space-y-4">
                                <div className="flex gap-2">
                                    <Input
                                        value={newModule}
                                        onChange={(e) => setNewModule(e.target.value)}
                                        placeholder="New module name"
                                    />
                                    <Button onClick={addModule}><PlusCircle className="h-4 w-4 mr-2" /> Add</Button>
                                </div>
                                <div className="space-y-2">
                                    <h4 className="font-medium">Current Modules</h4>
                                    {modules.map((module) => (
                                        <div key={module} className="flex items-center justify-between p-2 rounded-md bg-secondary">
                                            <span>{module}</span>
                                            <Button variant="ghost" size="icon" onClick={() => removeModule(module)}>
                                                <Trash2 className="h-4 w-4 text-destructive"/>
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="min-w-[200px]">Chapter</TableHead>
                                {modules.map(module => (
                                    <TableHead key={module} className="text-center">{module}</TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {progress.map((item) => (
                                <TableRow key={item.chapter}>
                                    <TableCell className="font-medium">{item.chapter}</TableCell>
                                    {modules.map(module => (
                                        <TableCell key={module} className="text-center">
                                            <Checkbox
                                                checked={!!item[module]}
                                                onCheckedChange={(checked) => handleCheckChange(item.chapter, module, !!checked)}
                                                aria-label={`Mark ${item.chapter} ${module} as completed`}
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
