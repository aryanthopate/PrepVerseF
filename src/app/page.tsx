import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Rocket, Target, BarChart, ArrowRight, BookOpen, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ThemeToggle } from '@/components/theme-toggle';

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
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
        <section className="relative w-full py-24 md:py-40 lg:py-48">
          <div className="absolute inset-0 -z-10 h-full w-full bg-background bg-[radial-gradient(hsl(var(--muted))_1px,transparent_1px)] [background-size:32px_32px]"></div>
          <div className="container text-center">
            <h1 className="text-4xl font-extrabold tracking-tighter sm:text-6xl md:text-7xl lg:text-8xl animate-fade-in-down">
              <span className="bg-clip-text text-transparent bg-gradient-to-br from-foreground/80 via-foreground to-foreground/80">
                Unlock Your Potential with PrepVerse
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-[700px] text-muted-foreground md:text-xl animate-fade-in-up">
              The ultimate analytics platform for students and parents. Track progress, identify strengths, and conquer academic goals with precision.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Button size="lg" asChild>
                <Link href="/signup">Start Your Journey</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="#features">Explore Features</Link>
              </Button>
            </div>
          </div>
        </section>

        <section id="features" className="w-full py-20 md:py-28 bg-background">
          <div className="container">
            <div className="mx-auto max-w-2xl text-center mb-16">
              <Badge variant="outline" className="mb-4 text-sm font-semibold">
                Core Features
              </Badge>
              <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">
                The Future of Academic Analytics
              </h2>
              <p className="mt-4 text-muted-foreground md:text-lg">
                PrepVerse provides unparalleled insights into the learning journey.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               <Card className="bg-card/50 backdrop-blur-sm border-white/10 transform-gpu transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-primary/10">
                <CardHeader className="flex flex-row items-center gap-4">
                   <div className="p-3 rounded-full bg-primary/10 text-primary">
                     <BarChart className="h-6 w-6" />
                   </div>
                   <CardTitle>Detailed Analytics</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Visualize scores, track progress over time, and compare performance across subjects with our interactive charts.
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-card/50 backdrop-blur-sm border-white/10 transform-gpu transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-primary/10">
                 <CardHeader className="flex flex-row items-center gap-4">
                   <div className="p-3 rounded-full bg-primary/10 text-primary">
                     <Users className="h-6 w-6" />
                   </div>
                   <CardTitle>Parent-Student Sync</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Parents can securely link to their student's account to stay informed, provide support, and celebrate achievements.
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-card/50 backdrop-blur-sm border-white/10 transform-gpu transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-primary/10">
                 <CardHeader className="flex flex-row items-center gap-4">
                   <div className="p-3 rounded-full bg-primary/10 text-primary">
                     <Target className="h-6 w-6" />
                   </div>
                   <CardTitle>Goal Setting</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Set and track academic goals, from individual assignment scores to overall grade improvements for the semester.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="w-full py-20 md:py-28 bg-muted/20">
          <div className="container">
            <div className="max-w-2xl mx-auto text-center mb-12">
               <h2 className="text-3xl font-bold tracking-tighter">Loved by High-Achievers</h2>
               <p className="text-muted-foreground mt-2 md:text-lg">Don't just take our word for it. Here's what others are saying.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <Card className="border-border/50 bg-transparent shadow-none">
                <CardContent className="pt-6">
                  <p className="italic text-foreground/80">"PrepVerse gave me a clear roadmap. For the first time, I feel completely in control of my academic future. The analytics are a game-changer."</p>
                  <p className="font-bold text-right mt-4">- Jessica M., Student</p>
                </CardContent>
              </Card>
              <Card className="border-border/50 bg-transparent shadow-none">
                <CardContent className="pt-6">
                  <p className="italic text-foreground/80">"As a parent, I'm more connected to my son's education than ever before, without being intrusive. It’s fostered a real sense of teamwork."</p>
                  <p className="font-bold text-right mt-4">- David Chen, Parent</p>
                </CardContent>
              </Card>
              <Card className="border-border/50 bg-transparent shadow-none">
                <CardContent className="pt-6">
                  <p className="italic text-foreground/80">"The goal-setting feature is brilliant. It helped me focus my efforts and I saw a 15% improvement in my GPA in one semester."</p>
                   <p className="font-bold text-right mt-4">- Alex R., Student</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="container py-20 md:py-28 text-center">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tighter">Ready to Excel?</h2>
          <p className="mt-4 mb-8 max-w-xl mx-auto text-muted-foreground md:text-lg">
            Join PrepVerse today and transform your academic journey. It's time to take control and achieve your goals.
          </p>
          <Button size="lg" asChild className="group">
            <Link href="/signup">
                Sign Up Now for Free <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </section>
      </main>

      <footer className="border-t border-border/40">
        <div className="container py-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} PrepVerse. All rights reserved.
          </p>
          <div className="flex gap-4">
             <Link href="#" className="text-sm text-muted-foreground hover:text-primary">Privacy Policy</Link>
             <Link href="#" className="text-sm text-muted-foreground hover:text-primary">Terms of Service</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
