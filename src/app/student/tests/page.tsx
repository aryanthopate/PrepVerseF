"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Edit, Trash, ArrowRight } from 'lucide-react';
import { AddTestDialog, TestResult } from '@/components/add-test-dialog';
import { Chapter, Subject } from '@/hooks/use-progress-data';
import Link from 'next/link';

interface TestAnalyticsData {
  subjects: Subject[];
  chapters: Chapter[];
  tests: TestResult[];
}

export default function TestsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<TestAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<TestResult | null>(null);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [subjectsRes, chaptersRes, testsRes] = await Promise.all([
        supabase.from('subjects').select('*').eq('user_id', user.id),
        supabase.from('chapters').select('*').eq('user_id', user.id),
        supabase.from('test_results').select('*').eq('user_id', user.id).order('test_date', { ascending: false })
      ]);

      if (subjectsRes.error) throw subjectsRes.error;
      if (chaptersRes.error) throw chaptersRes.error;
      if (testsRes.error) throw testsRes.error;

      setData({
        subjects: subjectsRes.data || [],
        chapters: chaptersRes.data || [],
        tests: testsRes.data || [],
      });
    } catch (error: any) {
      console.error("Error fetching test analytics:", error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch test data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleTestSaved = () => {
    fetchData();
    setEditingTest(null);
  };
  
  const handleEdit = (test: TestResult) => {
    setEditingTest(test);
    setIsDialogOpen(true);
  };

  const handleDelete = async (testId: number) => {
    if(!confirm('Are you sure you want to delete this test result?')) return;
    
    const originalTests = data?.tests;
    setData(prevData => prevData ? ({ ...prevData, tests: prevData.tests.filter(t => t.id !== testId) }) : null);

    const { error } = await supabase.from('test_results').delete().eq('id', testId);
    if (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete test result.' });
      setData(prevData => prevData ? ({...prevData, tests: originalTests || []}) : null); // Revert
    } else {
      toast({ title: 'Test Result Deleted' });
    }
  };

  const { scheduledTests, completedTests } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const scheduled = data?.tests.filter(t => new Date(t.test_date) >= today && t.status === 'scheduled') || [];
    const completed = data?.tests.filter(t => t.status === 'completed') || [];

    return { scheduledTests: scheduled, completedTests: completed };
  }, [data?.tests]);

  if (loading) {
    return (
      <DashboardLayout userRole="student">
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </DashboardLayout>
    );
  }

  if (!data) {
    return <DashboardLayout userRole="student"><p>Could not load data.</p></DashboardLayout>
  }
  
  const handleUpdateScheduledTest = (test: TestResult) => {
    // A scheduled test was clicked, open the dialog to fill in the marks
    setEditingTest(test);
    setIsDialogOpen(true);
  }

  return (
    <DashboardLayout userRole="student">
      <div className="grid gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-3xl font-bold tracking-tight">Test Analysis</CardTitle>
              <CardDescription>Log and analyze your mock test performance.</CardDescription>
            </div>
            <AddTestDialog
              subjects={data.subjects}
              chapters={data.chapters}
              onTestSaved={handleTestSaved}
              isOpen={isDialogOpen}
              setIsOpen={setIsDialogOpen}
              existingTest={editingTest}
              setEditingTest={setEditingTest}
            />
          </CardHeader>
        </Card>

        {scheduledTests.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Scheduled Tests</CardTitle>
              <CardDescription>These are your upcoming tests. Click to enter marks after you take them.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {scheduledTests.map(test => (
                  <Card key={test.id} className="hover:bg-muted/50 cursor-pointer" onClick={() => handleUpdateScheduledTest(test)}>
                    <CardHeader>
                      <CardTitle className="text-lg">{test.name}</CardTitle>
                      <CardDescription>
                        Scheduled for: {new Date(test.test_date).toLocaleDateString()}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center justify-between text-sm text-primary">
                       <span>Ready to Enter Marks</span>
                       <ArrowRight className="h-4 w-4" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Test History</CardTitle>
            <CardDescription>A detailed log of all your completed tests.</CardDescription>
          </CardHeader>
          <CardContent>
             {completedTests.length === 0 ? (
               <div className="text-center text-muted-foreground py-12">
                 <p>No test results have been logged yet.</p>
                 <p>Click "Add New Test" to get started.</p>
               </div>
             ) : (
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Test Name</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead className="text-right">Score</TableHead>
                                <TableHead className="text-right">Accuracy</TableHead>
                                <TableHead className="w-24">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {completedTests.map(test => (
                                <TableRow key={test.id}>
                                    <TableCell className="font-medium">{test.name}</TableCell>
                                    <TableCell>{new Date(test.test_date).toLocaleDateString()}</TableCell>
                                    <TableCell className="capitalize">{test.test_type.replace(/_/g, ' ')}</TableCell>
                                    <TableCell className="text-right font-semibold">{test.total_marks_obtained}/{test.total_marks}</TableCell>
                                    <TableCell className="text-right">{((test.correct_questions / (test.correct_questions + test.incorrect_questions)) * 100).toFixed(2)}%</TableCell>
                                    <TableCell>
                                        <div className="flex items-center justify-end gap-1">
                                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(test)}><Edit className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(test.id)}><Trash className="h-4 w-4" /></Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
             )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
