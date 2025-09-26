
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Rocket, ArrowRight, BarChart, Users, Target, BookOpen, HelpCircle, FileText, CheckCircle, Lightbulb } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

export default function FeaturesPage() {
  const features = [
    {
      icon: <BarChart className="h-8 w-8 text-primary" />,
      title: 'Dynamic Dashboard',
      description: 'Get an instant overview of your academic performance, daily goals, upcoming tests, and syllabus progress in one centralized hub.',
      imgSrc: "https://placehold.co/600x400/1a1a1a/ffffff?text=Dashboard+View",
      dataAiHint: "dashboard analytics"
    },
    {
      icon: <Target className="h-8 w-8 text-primary" />,
      title: 'Advanced Goal Setting',
      description: 'Set daily goals and track your consistency with a visual heatmap. Our analytics help you understand your goal-setting habits over time.',
      imgSrc: "https://placehold.co/600x400/1a1a1a/ffffff?text=Goal+Tracker",
      dataAiHint: "goal setting"
    },
    {
      icon: <BookOpen className="h-8 w-8 text-primary" />,
      title: 'Interactive Progress Grid',
      description: 'Break down your entire syllabus by subject, chapter, and module. Check off items as you complete them and visually track your completion.',
      imgSrc: "https://placehold.co/600x400/1a1a1a/ffffff?text=Progress+Grid",
      dataAiHint: "study checklist"
    },
    {
      icon: <HelpCircle className="h-8 w-8 text-primary" />,
      title: 'Intelligent Question Log',
      description: 'Log every question you solve. Our AI analyzes your accuracy by subject and chapter to identify your strengths and focus areas.',
      imgSrc: "https://placehold.co/600x400/1a1a1a/ffffff?text=Question+Analysis",
      dataAiHint: "data analysis"
    },
    {
      icon: <FileText className="h-8 w-8 text-primary" />,
      title: 'In-Depth Test Analysis',
      description: 'Record mock test results to analyze your scores, accuracy, and performance over time. Categorize tests to track progress for specific exams.',
      imgSrc: "https://placehold.co/600x400/1a1a1a/ffffff?text=Test+Scores",
      dataAiHint: "test results"
    },
    {
      icon: <Users className="h-8 w-8 text-primary" />,
      title: 'Seamless Parent-Student Sync',
      description: 'Parents can securely link their account to their child\'s to view progress, stay informed, and provide encouragement and support.',
      imgSrc: "https://placehold.co/600x400/1a1a1a/ffffff?text=Family+Sync",
      dataAiHint: "parent child"
    },
  ];

  return (
    <div className="flex flex-col min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 max-w-screen-2xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl">
            <Rocket className="h-7 w-7 text-primary" />
            <span>PrepVerse</span>
          </Link>
          <nav className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" asChild>
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild className="group bg-primary text-primary-foreground hover:bg-primary/90">
              <Link href="/signup">
                Get Started <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="w-full pt-24 pb-20 md:pt-32 md:pb-28 bg-muted/20">
          <div className="container text-center animate-fade-in-down">
            <h1 className="text-4xl font-extrabold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl">
              A Smarter Way to Learn
            </h1>
            <p className="mx-auto mt-6 max-w-[700px] text-muted-foreground md:text-xl">
              PrepVerse is packed with powerful, AI-driven features designed to give you a clear path to academic success. Explore how our tools can transform your study routine.
            </p>
          </div>
        </section>
        
        <section className="w-full py-20 md:py-28">
            <div className="container space-y-24">
                {features.map((feature, index) => (
                    <div key={feature.title} className="grid md:grid-cols-2 gap-12 items-center">
                        <div className={`space-y-4 ${index % 2 === 1 ? 'md:order-2' : ''}`}>
                            <div className="flex items-center gap-4">
                               <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary flex-shrink-0">
                                   {feature.icon}
                               </div>
                               <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">{feature.title}</h2>
                            </div>
                            <p className="text-muted-foreground md:text-lg">
                               {feature.description}
                            </p>
                             <Button asChild variant="link" className="p-0 h-auto text-lg">
                                <Link href="/how-to-use">Learn how to use this feature <ArrowRight className="ml-2 h-5 w-5"/></Link>
                            </Button>
                        </div>
                        <div className={`relative ${index % 2 === 1 ? 'md:order-1' : ''}`}>
                           <div className="absolute -inset-4 rounded-xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent blur-lg -z-10"></div>
                           <img src={feature.imgSrc} alt={feature.title} className="rounded-xl shadow-2xl shadow-primary/10" data-ai-hint={feature.dataAiHint} />
                        </div>
                    </div>
                ))}
            </div>
        </section>

        <section className="container py-20 md:py-28 text-center">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tighter">Ready to Unlock Your Potential?</h2>
            <p className="mt-4 mb-8 max-w-xl mx-auto text-muted-foreground md:text-lg">
                Join thousands of successful students who use PrepVerse to conquer their exams. Sign up now and take the first step towards academic excellence.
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
