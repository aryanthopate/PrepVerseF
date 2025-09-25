
"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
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
import { Edit, Trash, ArrowRight, Calendar as CalendarIcon, X as XIcon, PieChartIcon, Target, FileText, PlusCircle } from 'lucide-react';
import { AddTestDialog, TestResult } from '@/components/add-test-dialog';
import { Chapter, Subject } from '@/hooks/use-progress-data';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { DateRange } from 'react-day-picker';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';

export interface TestCategory {
  id: number;
  name: string;
}

interface TestAnalyticsData {
  subjects: Subject[];
  chapters: Chapter[];
  tests: TestResult[];
  categories: TestCategory[];
}

const ACCURACY_COLORS = ['hsl(var(--primary))', 'hsl(var(--destructive))', 'hsl(var(--muted-foreground) / 0.5)'];

const testTypeLabels: Record<string, string> = {
  full_syllabus: 'Full Syllabus',
  partial_syllabus: 'Partial Syllabus',
  subject_wise: 'Subject Wise',
  chapter_wise: 'Chapter Wise',
};

export default function TestsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<TestAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<TestResult | null>(null);
  
  // Filters
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(undefined);
  const [subjectFilter, setSubjectFilter] = React.useState<string>('all');
  const [typeFilter, setTypeFilter] = React.useState<string>('all');
  const [categoryFilter, setCategoryFilter] = React.useState<string>('all');
  
  const [accuracyTestId, setAccuracyTestId] = useState<string>('overall');
  const [isAddCategoryOpen, setAddCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [analyzingCategory, setAnalyzingCategory] = useState<TestCategory | null>(null);


  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [subjectsRes, chaptersRes, testsRes, categoriesRes] = await Promise.all([
        supabase.from('subjects').select('*').eq('user_id', user.id),
        supabase.from('chapters').select('*').eq('user_id', user.id),
        supabase.from('test_results').select('*, category_id(id, name)').eq('user_id', user.id).order('test_date', { ascending: false }),
        supabase.from('test_categories').select('*').eq('user_id', user.id).order('name', { ascending: true })
      ]);

      if (subjectsRes.error) throw subjectsRes.error;
      if (chaptersRes.error) throw chaptersRes.error;
      if (testsRes.error) throw testsRes.error;
      if (categoriesRes.error) throw categoriesRes.error;
      
      const testData = (testsRes.data || []).map(t => {
        const category = t.category_id;
        // Supabase with select('*, category_id(id, name)') returns `category_id` as an object
        // if it exists, otherwise it might be null. Let's normalize it.
        return {
          ...t,
          category: Array.isArray(category) ? category[0] : category,
          category_id: (Array.isArray(category) ? category[0] : category)?.id || null
        }
      });

      setData({
        subjects: subjectsRes.data || [],
        chapters: chaptersRes.data || [],
        tests: testData as TestResult[],
        categories: categoriesRes.data || [],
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

  const subjectMap = useMemo(() => {
    if(!data?.subjects) return new Map<number, string>();
    return new Map(data.subjects.map(s => [s.id, s.name]));
  }, [data?.subjects]);

  const { scheduledTests, completedTests } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const scheduled = data?.tests.filter(t => new Date(t.test_date) >= today && t.status === 'scheduled').sort((a,b) => new Date(a.test_date).getTime() - new Date(b.test_date).getTime()) || [];
    const completed = data?.tests.filter(t => t.status === 'completed') || [];

    return { scheduledTests: scheduled, completedTests: completed };
  }, [data?.tests]);

  const filteredTests = useMemo(() => {
    let tests = completedTests || [];
    
    if (dateRange?.from) {
      tests = tests.filter(test => {
        const testDate = new Date(test.test_date);
        testDate.setHours(0,0,0,0);
        const fromDate = new Date(dateRange.from!);
        fromDate.setHours(0,0,0,0);
        
        if (dateRange.to) {
          const toDate = new Date(dateRange.to);
          toDate.setHours(0,0,0,0);
          return testDate >= fromDate && testDate <= toDate;
        }
        return testDate.getTime() === fromDate.getTime();
      });
    }

    if(subjectFilter !== 'all' && data?.subjects) {
      const subjectId = Number(subjectFilter);
      tests = tests.filter(test => test.subjects?.includes(subjectId));
    }
    
    if(typeFilter !== 'all') {
      tests = tests.filter(test => test.test_type === typeFilter);
    }
    
    if(categoryFilter !== 'all') {
      tests = tests.filter(test => test.category_id === Number(categoryFilter));
    }
    
    return tests;
  }, [completedTests, dateRange, subjectFilter, typeFilter, categoryFilter, data?.subjects]);
  

  const analytics = useMemo(() => {
    if (!completedTests || completedTests.length === 0) return null;

    const totalTests = completedTests.length;
    const avgScore = completedTests.reduce((acc, t) => acc + (t.total_marks_obtained / t.total_marks) * 100, 0) / totalTests;
    
    const scoreOverTime = [...completedTests].sort((a,b) => new Date(a.test_date).getTime() - new Date(b.test_date).getTime()).map(t => ({
      date: new Date(t.test_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      name: t.name,
      score: ((t.total_marks_obtained / t.total_marks) * 100).toFixed(2),
    }));

    const testsByType = completedTests.reduce((acc, test) => {
      const type = test.test_type;
      if (!acc[type]) {
        acc[type] = [];
      }
      acc[type].push(test);
      return acc;
    }, {} as Record<string, TestResult[]>);

    return { totalTests, avgScore, scoreOverTime, testsByType };
  }, [completedTests]);

  const accuracyAnalytics = useMemo(() => {
      let relevantTests = completedTests;
      if (accuracyTestId !== 'overall') {
        relevantTests = completedTests.filter(t => t.id === Number(accuracyTestId));
      }

      if (relevantTests.length === 0) return { totalCorrect: 0, totalIncorrect: 0, totalUnattempted: 0, overallAccuracy: 0 };
      
      const totalCorrect = relevantTests.reduce((acc, t) => acc + (t.correct_questions || 0), 0);
      const totalIncorrect = relevantTests.reduce((acc, t) => acc + (t.incorrect_questions || 0), 0);
      const totalUnattempted = relevantTests.reduce((acc, t) => acc + (t.unattempted_questions || 0), 0);
      const totalAttempted = totalCorrect + totalIncorrect;
      const overallAccuracy = totalAttempted > 0 ? (totalCorrect / totalAttempted) * 100 : 0;
      
      return { totalCorrect, totalIncorrect, totalUnattempted, overallAccuracy };
  }, [completedTests, accuracyTestId]);

  const handleAddCategory = async () => {
    const trimmedName = newCategoryName.trim();
    if (!trimmedName || !user) return;
    
    const { data: newCategory, error } = await supabase.from('test_categories').insert({ user_id: user.id, name: trimmedName }).select().single();
    
    if (error) {
        toast({ variant: 'destructive', title: 'Error', description: error.message });
    } else {
        toast({ title: 'Category Added' });
        setData(prev => prev ? ({ ...prev, categories: [...prev.categories, newCategory].sort((a,b) => a.name.localeCompare(b.name))}) : null);
        setNewCategoryName('');
        setAddCategoryOpen(false);
    }
  };
  
  const handleDeleteCategory = async (categoryToDelete: TestCategory) => {
    if (!user || !confirm(`Are you sure you want to delete the "${categoryToDelete.name}" category? This will remove it from all associated tests.`)) return;

    // Optimistic update
    setData(prev => {
      if (!prev) return null;
      return {
        ...prev,
        categories: prev.categories.filter(c => c.id !== categoryToDelete.id),
        tests: prev.tests.map(t => t.category_id === categoryToDelete.id ? { ...t, category_id: null, category: null } : t),
      };
    });

    const { error } = await supabase.from('test_categories').delete().eq('id', categoryToDelete.id);
    
    if (error) {
        toast({ variant: 'destructive', title: 'Error', description: `Failed to delete category. ${error.message}` });
        fetchData(); // Re-fetch to restore state
    } else {
        toast({ title: 'Category Deleted' });
        // The optimistic update is enough, no need to refetch.
    }
  };

  const categoryAnalysisData = useMemo(() => {
    if (!analyzingCategory) return null;

    const categoryTests = completedTests.filter(t => t.category_id === analyzingCategory.id);
    if (categoryTests.length === 0) return null;

    const totalTests = categoryTests.length;
    const avgScore = categoryTests.reduce((acc, t) => acc + (t.total_marks_obtained / t.total_marks) * 100, 0) / totalTests;
    
    const totalCorrect = categoryTests.reduce((acc, t) => acc + (t.correct_questions || 0), 0);
    const totalIncorrect = categoryTests.reduce((acc, t) => acc + (t.incorrect_questions || 0), 0);
    const totalAttempted = totalCorrect + totalIncorrect;
    const accuracy = totalAttempted > 0 ? (totalCorrect / totalAttempted) * 100 : 0;

    const scoreOverTime = [...categoryTests].sort((a,b) => new Date(a.test_date).getTime() - new Date(b.test_date).getTime()).map(t => ({
      date: new Date(t.test_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      name: t.name,
      score: ((t.total_marks_obtained / t.total_marks) * 100).toFixed(2),
    }));

    return { totalTests, avgScore, accuracy, scoreOverTime, tests: categoryTests };
  }, [analyzingCategory, completedTests]);


  if (loading) {
    return (
      <DashboardLayout userRole="student">
        <div className="p-4 sm:p-6 space-y-6">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </DashboardLayout>
    );
  }

  if (!data) {
    return <DashboardLayout userRole="student"><div className="p-6">An error occurred while loading test data.</div></DashboardLayout>
  }
  
  const handleUpdateScheduledTest = (test: TestResult) => {
    setEditingTest(test);
    setIsDialogOpen(true);
  }

  return (
    <DashboardLayout userRole="student">
      <div className="grid gap-6 p-4 sm:p-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-3xl font-bold tracking-tight">Test Analysis</CardTitle>
              <CardDescription>Log and analyze your mock test performance.</CardDescription>
            </div>
            <AddTestDialog
              subjects={data.subjects}
              chapters={data.chapters}
              categories={data.categories}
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
              <CardDescription>These are your upcoming tests. Click a test to enter marks after you take it.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {scheduledTests.map(test => (
                  <Card key={test.id} className="hover:bg-muted/50 transition-colors flex flex-col">
                    <CardContent className="flex-grow cursor-pointer p-6" onClick={() => handleUpdateScheduledTest(test)}>
                       <div className='flex flex-row items-start justify-between'>
                        <div>
                          <p className="text-lg font-semibold">{test.name}</p>
                          <p className="text-sm text-muted-foreground">
                            Scheduled for: {new Date(test.test_date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-sm text-primary font-medium mt-4">
                        <span>Ready to Enter Marks</span>
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </CardContent>
                     <CardFooter className="p-2 border-t flex justify-end">
                       <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(test.id);
                          }}
                        >
                          <Trash className="h-4 w-4" />
                          <span className="sr-only">Delete scheduled test</span>
                        </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {completedTests.length === 0 && scheduledTests.length === 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Get Started with Test Analysis</CardTitle>
            </CardHeader>
            <CardContent className="text-center text-muted-foreground py-12">
               <FileText className="mx-auto h-12 w-12 text-gray-400" />
               <p className="mt-4">No test results have been logged yet.</p>
               <p>Click "Add New Test" to get started and track your performance.</p>
             </CardContent>
          </Card>
        )}
        
        {completedTests.length > 0 && analytics && (
          <>
             <div className="grid gap-4 md:grid-cols-3">
                <Dialog>
                    <DialogTrigger asChild>
                        <Card className="cursor-pointer hover:bg-muted/50 transition-colors">
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium">Total Tests</CardTitle>
                                <FileText className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{analytics.totalTests}</div>
                            </CardContent>
                        </Card>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Test Breakdown</DialogTitle>
                            <DialogDescription>Summary of all completed tests by type.</DialogDescription>
                        </DialogHeader>
                        <div className="py-4">
                            <Accordion type="single" collapsible className="w-full">
                                {Object.entries(analytics.testsByType).map(([type, tests]) => (
                                    <AccordionItem value={type} key={type}>
                                        <AccordionTrigger>
                                            <div className="flex justify-between w-full pr-4">
                                                <span className="font-semibold">{testTypeLabels[type]}</span>
                                                <Badge variant="secondary">{tests.length} {tests.length === 1 ? 'Test' : 'Tests'}</Badge>
                                            </div>
                                        </AccordionTrigger>
                                        <AccordionContent>
                                            <div className="space-y-2 pt-2">
                                                {tests.map(test => (
                                                    <div key={test.id} className="flex justify-between items-center text-sm p-2 rounded-md bg-muted/50">
                                                        <span>{test.name}</span>
                                                        <span className="font-medium">{test.total_marks_obtained}/{test.total_marks}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                        </div>
                    </DialogContent>
                </Dialog>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Average Score</CardTitle>
                        <Target className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{analytics.avgScore.toFixed(2)}%</div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Overall Accuracy</CardTitle>
                        <PieChartIcon className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{accuracyAnalytics.overallAccuracy.toFixed(2)}%</div>
                    </CardContent>
                </Card>
            </div>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              <Card className="lg:col-span-3">
                  <CardHeader>
                      <CardTitle>Score Over Time</CardTitle>
                      <CardDescription>Your percentage score across all completed tests.</CardDescription>
                  </CardHeader>
                  <CardContent className="h-[250px] w-full">
                      <ResponsiveContainer>
                          <AreaChart data={analytics.scoreOverTime}>
                              <defs>
                                  <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                  </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                              <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} unit="%" domain={[0, 100]} />
                              <Tooltip 
                                contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                                formatter={(value, name, props) => [`${value}%`, `Score in ${props.payload.name}`]}
                              />
                              <Area type="monotone" dataKey="score" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#scoreGradient)" />
                          </AreaChart>
                      </ResponsiveContainer>
                  </CardContent>
              </Card>
              <Card className="lg:col-span-2">
                  <CardHeader className="flex flex-row items-center justify-between">
                      <div className="flex-1">
                        <CardTitle>Question Accuracy</CardTitle>
                        <CardDescription>Breakdown of all questions attempted.</CardDescription>
                      </div>
                      <Select value={accuracyTestId} onValueChange={setAccuracyTestId}>
                          <SelectTrigger className="w-auto text-xs h-8"><SelectValue /></SelectTrigger>
                          <SelectContent>
                              <SelectItem value="overall">Overall</SelectItem>
                              {completedTests.map(t => <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>)}
                          </SelectContent>
                      </Select>
                  </CardHeader>
                  <CardContent className="h-[250px] w-full flex flex-col items-center justify-center">
                    <ResponsiveContainer width="100%" height="80%">
                        <PieChart>
                            <Pie 
                                dataKey="value"
                                data={[
                                  {name: 'Correct', value: accuracyAnalytics.totalCorrect}, 
                                  {name: 'Incorrect', value: accuracyAnalytics.totalIncorrect},
                                  {name: 'Unattempted', value: accuracyAnalytics.totalUnattempted}
                                ]}
                                cx="50%"
                                cy="50%"
                                innerRadius="60%"
                                outerRadius="80%"
                                paddingAngle={3}
                                stroke="hsl(var(--background))"
                                strokeWidth={2}
                            >
                              {[{name: 'Correct', value: accuracyAnalytics.totalCorrect}, {name: 'Incorrect', value: accuracyAnalytics.totalIncorrect}, {name: 'Unattempted', value: accuracyAnalytics.totalUnattempted}].map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={ACCURACY_COLORS[index % ACCURACY_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}/>
                            <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-2xl font-bold fill-foreground">
                                {accuracyAnalytics.overallAccuracy.toFixed(1)}%
                            </text>
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="flex flex-wrap justify-center gap-4 text-xs">
                        <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 rounded-full" style={{backgroundColor: ACCURACY_COLORS[0]}}/>
                            <span>Correct ({accuracyAnalytics.totalCorrect})</span>
                        </div>
                         <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 rounded-full" style={{backgroundColor: ACCURACY_COLORS[1]}}/>
                            <span>Incorrect ({accuracyAnalytics.totalIncorrect})</span>
                        </div>
                         <div className="flex items-center gap-1.5">
                            <div className="w-2 h-2 rounded-full" style={{backgroundColor: ACCURACY_COLORS[2]}}/>
                            <span>Unattempted ({accuracyAnalytics.totalUnattempted})</span>
                        </div>
                    </div>
                  </CardContent>
              </Card>
            </div>
          </>
        )}

        <Dialog onOpenChange={(isOpen) => { if (!isOpen) setAnalyzingCategory(null) }}>
          <Card className="mb-6">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="text-lg">Manage & Analyze Categories</CardTitle>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={() => setAddCategoryOpen(true)}>
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Add Category
                  </Button>
                </DialogTrigger>
              </div>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
                {data.categories.map(category => (
                    <div key={category.id} className="flex items-center gap-1 bg-secondary p-1 rounded-md">
                      <DialogTrigger asChild>
                        <button className="text-sm font-normal px-2 hover:underline" onClick={() => setAnalyzingCategory(category)}>
                          {category.name}
                        </button>
                      </DialogTrigger>
                       <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleDeleteCategory(category)}>
                            <Trash className="h-3 w-3" />
                       </Button>
                    </div>
                ))}
                {data.categories.length === 0 && <p className="text-sm text-muted-foreground">No categories created yet.</p>}
            </CardContent>
          </Card>
          <DialogContent className="max-w-2xl" onOpenChange={ (open) => {
            if (!open) {
                setNewCategoryName('');
                setAnalyzingCategory(null);
                setAddCategoryOpen(false);
            }
          }}>
            {analyzingCategory ? (
               <>
                <DialogHeader>
                  <DialogTitle>Analysis for Category: {analyzingCategory.name}</DialogTitle>
                  <DialogDescription>
                    Here's a performance breakdown for all tests in the "{analyzingCategory.name}" category.
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[70vh]">
                  {categoryAnalysisData ? (
                    <div className="grid gap-6 py-4 pr-6">
                      <div className="grid gap-4 md:grid-cols-3">
                        <Card>
                          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Total Tests</CardTitle></CardHeader>
                          <CardContent><div className="text-2xl font-bold">{categoryAnalysisData.totalTests}</div></CardContent>
                        </Card>
                        <Card>
                          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Average Score</CardTitle></CardHeader>
                          <CardContent><div className="text-2xl font-bold">{categoryAnalysisData.avgScore.toFixed(2)}%</div></CardContent>
                        </Card>
                        <Card>
                          <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Overall Accuracy</CardTitle></CardHeader>
                          <CardContent><div className="text-2xl font-bold">{categoryAnalysisData.accuracy.toFixed(2)}%</div></CardContent>
                        </Card>
                      </div>
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Score Over Time</CardTitle>
                        </CardHeader>
                        <CardContent className="h-[200px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={categoryAnalysisData.scoreOverTime}>
                                <defs>
                                    <linearGradient id="catScoreGradient" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} unit="%" domain={[0, 100]} />
                                <Tooltip 
                                  contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}
                                  formatter={(value, name, props) => [`${value}%`, `Score in ${props.payload.name}`]}
                                />
                                <Area type="monotone" dataKey="score" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#catScoreGradient)" />
                            </AreaChart>
                          </ResponsiveContainer>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardHeader><CardTitle className="text-base">Tests in this Category</CardTitle></CardHeader>
                        <CardContent>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Test Name</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead className="text-right">Score</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {categoryAnalysisData.tests.map(test => (
                                <TableRow key={test.id}>
                                  <TableCell className="font-medium">{test.name}</TableCell>
                                  <TableCell>{new Date(test.test_date).toLocaleDateString()}</TableCell>
                                  <TableCell className="text-right">{test.total_marks_obtained}/{test.total_marks}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    </div>
                  ) : (
                    <div className="text-center py-10 text-muted-foreground">
                      No completed tests found for this category.
                    </div>
                  )}
                </ScrollArea>
               </>
            ) : ( isAddCategoryOpen &&
                <>
                <DialogHeader>
                    <DialogTitle>Add a New Category</DialogTitle>
                    <DialogDescription>Create a new category to organize your tests (e.g., 'JEE Mains', 'Mid-term').</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <Label htmlFor="new-category-name">Category Name</Label>
                    <Input 
                        id="new-category-name"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="e.g., JEE Advanced"
                    />
                </div>
                <DialogFooter>
                    <Button onClick={handleAddCategory}>Add Category</Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>

        <Card>
          <CardHeader>
            <div className='flex flex-wrap items-center justify-between gap-4'>
                <div>
                    <CardTitle>Test History</CardTitle>
                    <CardDescription>A detailed log of all your completed tests.</CardDescription>
                </div>
                 <div className="flex items-center gap-2 flex-wrap">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                            id="date"
                            variant={"outline"}
                            className={cn(
                                "w-[240px] justify-start text-left font-normal",
                                !dateRange && "text-muted-foreground"
                            )}
                            >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateRange?.from ? (
                                dateRange.to ? (
                                <>
                                    {format(dateRange.from, "LLL dd, y")} -{" "}
                                    {format(dateRange.to, "LLL dd, y")}
                                </>
                                ) : (
                                format(dateRange.from, "LLL dd, y")
                                )
                            ) : (
                                <span>Filter by date</span>
                            )}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                            <Calendar
                            initialFocus
                            mode="range"
                            defaultMonth={dateRange?.from}
                            selected={dateRange}
                            onSelect={setDateRange}
                            numberOfMonths={2}
                            />
                        </PopoverContent>
                    </Popover>
                    
                    <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                        <SelectTrigger className="w-[160px]">
                            <SelectValue placeholder="Filter by category" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Categories</SelectItem>
                            {data.categories.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                        </SelectContent>
                    </Select>

                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                        <SelectTrigger className="w-[160px]">
                            <SelectValue placeholder="Filter by type" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Types</SelectItem>
                            <SelectItem value="full_syllabus">Full Syllabus</SelectItem>
                            <SelectItem value="partial_syllabus">Partial Syllabus</SelectItem>
                            <SelectItem value="subject_wise">Subject Wise</SelectItem>
                            <SelectItem value="chapter_wise">Chapter Wise</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select value={subjectFilter} onValueChange={setSubjectFilter}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filter by subject" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Subjects</SelectItem>
                            {data.subjects.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                        </SelectContent>
                    </Select>

                    {(dateRange || subjectFilter !== 'all' || typeFilter !== 'all' || categoryFilter !== 'all') && (
                        <Button variant="ghost" size="sm" onClick={() => { setDateRange(undefined); setSubjectFilter('all'); setTypeFilter('all'); setCategoryFilter('all'); }}>
                        Reset
                        <XIcon className="ml-2 h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>
          </CardHeader>
          <CardContent>
             {completedTests.length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                   <p>No completed tests yet.</p>
                </div>
             ) : filteredTests.length === 0 ? (
               <div className="text-center text-muted-foreground py-12">
                 <p>No test results found for the selected filters.</p>
               </div>
             ) : (
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Test Name</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Subjects</TableHead>
                                <TableHead className="text-right">Score</TableHead>
                                <TableHead className="text-right">Accuracy</TableHead>
                                <TableHead className="w-24 text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredTests.map(test => (
                                <TableRow key={test.id}>
                                    <TableCell className="font-medium">{test.name}</TableCell>
                                    <TableCell>{test.category?.name || '-'}</TableCell>
                                    <TableCell>{new Date(test.test_date).toLocaleDateString()}</TableCell>
                                    <TableCell className="capitalize">{test.test_type.replace(/_/g, ' ')}</TableCell>
                                    <TableCell>
                                      <div className='flex flex-wrap gap-1 max-w-xs'>
                                        {test.subjects?.map(sId => (
                                          <Badge key={sId} variant="secondary">{subjectMap.get(sId) || '...'}</Badge>
                                        ))}
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-right font-semibold">{test.total_marks_obtained}/{test.total_marks}</TableCell>
                                    <TableCell className="text-right">{test.correct_questions != null && test.incorrect_questions != null && (test.correct_questions + test.incorrect_questions > 0) ? ((test.correct_questions / (test.correct_questions + test.incorrect_questions)) * 100).toFixed(1) + '%' : 'N/A'}</TableCell>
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
