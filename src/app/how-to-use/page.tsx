
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Rocket, ArrowRight, UserPlus, Cog, LayoutGrid, Target, HelpCircle, FileText, Share2, Award, BarChart } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

export default function HowToUsePage() {
  const studentSteps = [
    {
      title: 'Sign Up & First Login',
      content: 'Create your account as a student. On your first login, you\'ll be prompted to set up your primary exam (e.g., JEE, NEET, or a custom one). This is the foundation of your tracking.',
      icon: <UserPlus className="h-6 w-6" />,
    },
    {
      title: 'Customize Your Progress Grid',
      content: 'Navigate to the "Progress Grid" page. Here you can add, remove, or rename subjects, chapters, and the modules you want to track for each chapter (like "Notes", "Revision 1", "Mock Test"). Make it truly your own!',
      icon: <LayoutGrid className="h-6 w-6" />,
    },
    {
      title: 'Log Your Daily Activities',
      content: 'Use the "Questions Log" and "Tests" pages to enter your daily progress. The more data you provide, the more powerful your analytics will become. Log questions solved and mock test scores regularly.',
      icon: <HelpCircle className="h-6 w-6" />,
    },
    {
      title: 'Set Daily Goals',
      content: 'On the "Today\'s Goal" page, set specific, achievable targets for the day. This keeps you focused and motivated. Watch your consistency grow on the heatmap!',
      icon: <Target className="h-6 w-6" />,
    },
    {
      title: 'Analyze Your Dashboard',
      content: 'Your dashboard is your mission control. Check it daily to see your overall progress, goal completion, and what your strengths and focus areas are. Let the data guide your study sessions.',
      icon: <BarChart className="h-6 w-6" />,
    },
     {
      title: 'Share Your Progress (Optional)',
      content: 'Go to your profile to find your unique "Secret Key". Share this key with a parent or mentor to allow them to view your progress and support you on your journey.',
      icon: <Share2 className="h-6 w-6" />,
    },
  ];

  const parentSteps = [
    {
      title: 'Sign Up as a Parent',
      content: 'Create your account by selecting the "Parent" role during signup. This will give you access to the parent dashboard.',
      icon: <UserPlus className="h-6 w-6" />,
    },
    {
      title: 'Link Your Student\'s Account',
      content: 'On your dashboard, click "Add Student". Ask your child for their "Secret Key" (found on their profile page) and enter it to link your accounts securely.',
      icon: <Share2 className="h-6 w-6" />,
    },
    {
      title: 'View and Encourage',
      content: 'Once linked, you can view your child\'s progress grid, analytics, and goals in a read-only mode. Use these insights to have supportive conversations and celebrate their hard work and achievements.',
      icon: <Award className="h-6 w-6" />,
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
              How to Use PrepVerse
            </h1>
            <p className="mx-auto mt-6 max-w-[700px] text-muted-foreground md:text-xl">
              Your step-by-step guide to unlocking academic success. Follow these simple steps to get the most out of the platform.
            </p>
          </div>
        </section>
        
        <section className="w-full py-20 md:py-28">
            <div className="container max-w-5xl mx-auto space-y-20">
                
                <div className="grid md:grid-cols-2 gap-12 items-center">
                    <div className="md:order-2">
                        <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">For Students</h2>
                        <p className="mt-4 text-muted-foreground md:text-lg">Follow this path to take control of your academic journey and turn your goals into achievements.</p>
                    </div>
                    <div className="md:order-1">
                        <Accordion type="single" collapsible defaultValue="item-0" className="w-full">
                            {studentSteps.map((step, index) => (
                                <AccordionItem value={`item-${index}`} key={step.title} className="border-b-0 mb-3">
                                    <AccordionTrigger className="text-lg font-semibold hover:no-underline bg-muted/50 rounded-lg p-6 [&[data-state=open]]:rounded-b-none">
                                        <div className="flex items-center gap-4">
                                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary flex-shrink-0">
                                                {step.icon}
                                            </div>
                                            <span>Step {index + 1}: {step.title}</span>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-6 text-muted-foreground bg-muted/30 rounded-b-lg">
                                        {step.content}
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </div>
                </div>

                <div className="grid md:grid-cols-2 gap-12 items-center">
                    <div>
                         <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">For Parents</h2>
                         <p className="mt-4 text-muted-foreground md:text-lg">Stay connected and supportive. Use PrepVerse to gain insight into your child's progress and celebrate their success.</p>
                    </div>
                    <div>
                      <Accordion type="single" collapsible defaultValue="item-0" className="w-full">
                          {parentSteps.map((step, index) => (
                              <AccordionItem value={`item-${index}`} key={step.title} className="border-b-0 mb-3">
                                  <AccordionTrigger className="text-lg font-semibold hover:no-underline bg-muted/50 rounded-lg p-6 [&[data-state=open]]:rounded-b-none">
                                      <div className="flex items-center gap-4">
                                           <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary flex-shrink-0">
                                              {step.icon}
                                          </div>
                                          <span>Step {index + 1}: {step.title}</span>
                                      </div>
                                  </AccordionTrigger>
                                  <AccordionContent className="p-6 text-muted-foreground bg-muted/30 rounded-b-lg">
                                      {step.content}
                                  </AccordionContent>
                              </AccordionItem>
                          ))}
                      </Accordion>
                    </div>
                </div>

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

    