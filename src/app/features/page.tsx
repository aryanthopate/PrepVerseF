
"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Rocket, ArrowRight, BarChart, Users, Target, BookOpen, HelpCircle, FileText, CheckCircle, Lightbulb } from 'lucide-react';
import { MarketingHeader } from '@/components/marketing-header';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function FeaturesPage() {
  const studentFeatures = [
    {
      id: 'dashboard',
      icon: <BarChart className="h-6 w-6 text-primary" />,
      title: 'Dynamic Dashboard',
      description: 'Get an instant overview of your academic performance, daily goals, upcoming tests, and syllabus progress in one centralized hub.',
      imgSrc: "/img/dashplacehold.png",
      width: 1200,
      height: 675,
      dataAiHint: "dashboard analytics"
    },
    {
      id: 'goals',
      icon: <Target className="h-6 w-6 text-primary" />,
      title: 'Advanced Goal Setting',
      description: 'Set daily goals and track your consistency with a visual heatmap. Our analytics help you understand your goal-setting habits over time.',
      imgSrc: "/img/features-1.png",
      width: 1200,
      height: 675,
      dataAiHint: "goal setting"
    },
    {
      id: 'progress',
      icon: <BookOpen className="h-6 w-6 text-primary" />,
      title: 'Interactive Progress Grid',
      description: 'Break down your entire syllabus by subject, chapter, and module. Check off items as you complete them and visually track your completion.',
      imgSrc: "/img/features-2.png",
       width: 1200,
      height: 675,
      dataAiHint: "study checklist"
    },
    {
      id: 'questions',
      icon: <HelpCircle className="h-6 w-6 text-primary" />,
      title: 'Intelligent Question Log',
      description: 'Log every question you solve. Our AI analyzes your accuracy by subject and chapter to identify your strengths and focus areas.',
      imgSrc: "/img/features-3.png",
       width: 1200,
      height: 675,
      dataAiHint: "data analysis"
    },
    {
      id: 'tests',
      icon: <FileText className="h-6 w-6 text-primary" />,
      title: 'In-Depth Test Analysis',
      description: 'Record mock test results to analyze your scores, accuracy, and performance over time. Categorize tests to track progress for specific exams.',
      imgSrc: "/img/features-4.png",
       width: 1200,
      height: 675,
      dataAiHint: "test results"
    },
  ];

  const parentFeatures = [
    {
      id: 'sync',
      icon: <Users className="h-6 w-6 text-primary" />,
      title: 'Seamless Parent-Student Sync',
      description: 'Parents can securely link their account to their child\'s to view progress, stay informed, and provide encouragement and support.',
      imgSrc: "/img/features-5.png",
      width: 1200,
      height: 675,
      dataAiHint: "parent child"
    },
     {
      id: 'parent_dashboard',
      icon: <BarChart className="h-6 w-6 text-primary" />,
      title: 'Parent Dashboard',
      description: 'Get a clear, read-only view of your child\'s academic progress, including syllabus completion, test scores, and goal consistency.',
      imgSrc: "/img/features-6.png",
       width: 1200,
      height: 675,
      dataAiHint: "dashboard analytics"
    },
  ];

  const [activeView, setActiveView] = useState('student');
  const activeFeatureSet = activeView === 'student' ? studentFeatures : parentFeatures;
  const [activeFeature, setActiveFeature] = useState<typeof studentFeatures[0] | null>(null);

  useEffect(() => {
    setActiveFeature(activeFeatureSet[0]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeView]);
  
  const handleViewChange = (view: string) => {
    setActiveView(view);
    const newFeatureSet = view === 'student' ? studentFeatures : parentFeatures;
    setActiveFeature(newFeatureSet[0]);
  };

  return (
    <div className="flex flex-col min-h-dvh bg-background text-foreground">
      <MarketingHeader />

      <main className="flex-1">
        <section className="relative w-full pt-24 pb-20 md:pt-32 md:pb-28">
          <div className="absolute top-0 left-0 -z-10 h-full w-full bg-background">
            <div className="absolute bottom-0 left-[-20%] right-auto top-auto h-[500px] w-[500px] -translate-y-[20%] rounded-full bg-primary/20 opacity-50 blur-[80px]"></div>
            <div className="absolute bottom-auto left-auto right-0 top-0 h-[500px] w-[500px] -translate-x-[30%] translate-y-[20%] rounded-full bg-primary/20 opacity-50 blur-[80px]"></div>
           </div>
          <div className="container text-center animate-fade-in-down">
            <div className="inline-block rounded-lg bg-muted px-3 py-1 text-sm font-medium text-primary mb-4">Core Features</div>
            <h1 className="text-4xl font-extrabold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl">
              <span className="bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">
                A Smarter Way to Learn
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-[700px] text-muted-foreground md:text-xl">
              PrepVerse is packed with powerful, AI-driven features designed to give students and parents a clear path to academic success. Explore how our tools can transform the learning journey.
            </p>
          </div>
        </section>
        
        <section className="w-full py-20 md:py-28">
            <div className="container max-w-6xl">
                <div className="flex justify-center mb-12">
                   <Tabs defaultValue="student" onValueChange={handleViewChange} className="w-auto">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="student">For Students</TabsTrigger>
                        <TabsTrigger value="parent">For Parents</TabsTrigger>
                      </TabsList>
                    </Tabs>
                </div>
            
                <div className="flex justify-center mb-12">
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
                    {activeFeatureSet.map(feature => (
                      <button 
                        key={feature.id}
                        onClick={() => setActiveFeature(feature)}
                        className={cn(
                          "group flex flex-col items-center justify-center text-center p-4 rounded-lg transition-all duration-300",
                          activeFeature?.id === feature.id ? 'bg-primary/10' : 'hover:bg-muted/50'
                        )}
                      >
                        <div className={cn("flex h-12 w-12 items-center justify-center rounded-full bg-background transition-all duration-300",
                          activeFeature?.id === feature.id ? 'bg-primary/20 text-primary scale-110' : 'group-hover:bg-primary/10 group-hover:text-primary'
                        )}>
                          {feature.icon}
                        </div>
                        <h3 className="mt-4 text-sm font-semibold">{feature.title}</h3>
                      </button>
                    ))}
                  </div>
                </div>
                
                {activeFeature && (
                  <div key={activeFeature.id} className="text-center animate-fade-in-up">
                      <div className="max-w-2xl mx-auto mb-12">
                          <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">{activeFeature.title}</h2>
                          <p className="mt-4 text-muted-foreground md:text-lg">
                             {activeFeature.description}
                          </p>
                           <Button asChild variant="link" className="mt-2 p-0 h-auto text-lg">
                              <Link href="/how-to-use">Learn how to use this feature <ArrowRight className="ml-2 h-5 w-5"/></Link>
                          </Button>
                      </div>

                      <div className="relative max-w-4xl mx-auto">
                         <div className="absolute -inset-8 rounded-xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent blur-xl -z-10 animate-fade-in [animation-delay:0.2s]"></div>
                         <Image 
                          src={activeFeature.imgSrc} 
                          alt={activeFeature.title} 
                          width={activeFeature.width}
                          height={activeFeature.height}
                          className="rounded-xl shadow-2xl shadow-primary/10" 
                          data-ai-hint={activeFeature.dataAiHint} />
                      </div>
                  </div>
                )}
            </div>
        </section>

        <section className="container py-20 md:py-28 text-center">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tighter">Ready to Unlock Your Potential?</h2>
            <p className="mt-4 mb-8 max-w-xl mx-auto text-muted-foreground md:text-lg">
                Join thousands of successful students and parents who use PrepVerse to conquer exams. Sign up now and take the first step towards academic excellence.
            </p>
            <Button size="lg" asChild className="group text-lg py-7 px-8">
                <Link href="/signup">
                    Sign Up for Free <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/40">
        <div className="container py-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} PrepVerse. All rights reserved.
          </p>
          <div className="flex gap-4">
             <Link href="/about" className="text-sm text-muted-foreground hover:text-primary">About Us</Link>
             <Link href="/contact" className="text-sm text-muted-foreground hover:text-primary">Contact</Link>
             <Link href="/features" className="text-sm text-muted-foreground hover:text-primary">Features</Link>
             <Link href="/how-to-use" className="text-sm text-muted-foreground hover:text-primary">How to Use</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
