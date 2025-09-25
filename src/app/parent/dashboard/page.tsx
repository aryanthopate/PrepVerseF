"use client";
import React, { useState, useEffect } from 'react';
import { DashboardLayout } from "@/components/dashboard-layout";
import { useAuth } from "@/context/auth-context";
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProgressGrid } from '@/components/progress-grid';
import { supabase } from '@/lib/supabase-client';
import { useProgressData } from '@/hooks/use-progress-data';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";


interface LinkedStudent {
  id: string;
  name: string;
}

export default function ParentDashboard() {
  const { user, linkStudent } = useAuth();
  const [studentKey, setStudentKey] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  
  const [linkedStudents, setLinkedStudents] = useState<LinkedStudent[]>([]);
  const [activeStudent, setActiveStudent] = useState<LinkedStudent | null>(null);
  const [isFetchingStudents, setIsFetchingStudents] = useState(true);

  const fetchLinkedStudents = async () => {
      if (!user) return;
      setIsFetchingStudents(true);
      const { data, error } = await supabase.rpc('get_linked_students', { p_parent_id: user.id });
      if (error) {
        console.error("Error fetching linked students:", error);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch linked students.'})
      } else {
        setLinkedStudents(data || []);
        if (data && data.length > 0 && !activeStudent) {
          setActiveStudent(data[0]);
        }
      }
      setIsFetchingStudents(false);
    };

  useEffect(() => {
    fetchLinkedStudents();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);
  
  const { data: studentProgressData, loading, setData } = useProgressData(activeStudent?.id);

  const handleAddStudent = async () => {
    if (studentKey.trim() === '') {
      toast({
        variant: 'destructive',
        title: 'Invalid Key',
        description: 'Please enter a valid student key.',
      });
      return;
    }
    
    try {
      await linkStudent(studentKey);
      await fetchLinkedStudents(); // Refetch students to update the list

      toast({
        title: 'Student Linked',
        description: 'You can now view their analytics.',
      });
      setStudentKey('');
      setIsDialogOpen(false);
    } catch (error: any) {
      console.error("Failed to link student:", error);
      toast({
        variant: 'destructive',
        title: 'Failed to link',
        description: error.message || 'Could not link student account.',
      });
    }
  };

  return (
    <DashboardLayout userRole="parent">
      <div className="grid gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Welcome, {user?.name}!</CardTitle>
              <CardDescription>
                {activeStudent ? `Viewing progress for ${activeStudent.name}.` : "Link a student account to view their analytics."}
              </CardDescription>
            </div>
             <div className='flex items-center gap-2'>
              {isFetchingStudents ? (
                <Skeleton className="h-10 w-[250px]" />
              ) : (
                <>
                  {linkedStudents.length > 1 && activeStudent && (
                    <Select onValueChange={(studentId) => setActiveStudent(linkedStudents.find(s => s.id === studentId) || null)} value={activeStudent?.id}>
                      <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Select Student" />
                      </SelectTrigger>
                      <SelectContent>
                        {linkedStudents.map(student => (
                          <SelectItem key={student.id} value={student.id}>{student.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button>Add Student</Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader>
                        <DialogTitle>Add Student</DialogTitle>
                        <DialogDescription>
                          Enter the secret key provided by the student to link their account.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                          <Label htmlFor="student-key" className="text-right">
                            Student Key
                          </Label>
                          <Input
                            id="student-key"
                            value={studentKey}
                            onChange={(e) => setStudentKey(e.target.value)}
                            className="col-span-3"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                          <Button type="submit" onClick={handleAddStudent}>Link Account</Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </>
              )}
            </div>
          </CardHeader>
        </Card>

        {loading && (
          <div className="space-y-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        )}

        {!loading && activeStudent && studentProgressData && (
          <ProgressGrid initialData={studentProgressData} onDataChange={setData} isReadOnly={true} />
        )}

        {!loading && !activeStudent && !isFetchingStudents && (
          <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              <p>Please add a student to view their progress.</p>
            </CardContent>
          </Card>
        )}
        
        {!loading && activeStudent && !studentProgressData && (
           <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              <p>{activeStudent.name} has not set up their progress tracker yet.</p>
            </CardContent>
          </Card>
        )}

      </div>
    </DashboardLayout>
  );
}
