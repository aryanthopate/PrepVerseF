"use client";
import React, { useState } from 'react';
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
  DialogClose,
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

export default function ParentDashboard() {
  const { user, linkStudent } = useAuth();
  const [studentKey, setStudentKey] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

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
                Link a student account to view their analytics.
              </CardDescription>
            </div>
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
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Once a student is linked, their analytics will appear here.
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
