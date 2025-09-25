
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { BarChart, Users, BookOpen, ArrowRight } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 max-w-screen-2xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl">
            <BarChart className="h-7 w-7 text-primary" />
            <span>Student Analytics</span>
          </Link>
          <nav className="flex items-center gap-4">
            <Button variant="ghost" asChild>
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild className="group">
              <Link href="/signup">
                Get Started <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative w-full py-24 md:py-40 lg:py-48">
           <div className="absolute inset-0 -z-10 h-full w-full bg-background bg-[radial-gradient(#2d3748_1px,transparent_1px)] [background-size:32px_32px]"></div>
           <div className="container text-center">
            <h1 className="text-4xl font-extrabold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl bg-clip-text text-transparent bg-gradient-to-br from-gray-200 to-gray-500">
              Clarity in Your Child's Education
            </h1>
            <p className="mx-auto mt-6 max-w-[700px] text-muted-foreground md:text-xl">
              A modern analytics dashboard for parents and students to track
              academic progress, identify strengths, and conquer challenges
              together.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Button size="lg" asChild>
                <Link href="/signup">Sign Up for Free</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="#features">Explore Features</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="w-full py-20 md:py-28 bg-background">
          <div className="container">
            <div className="mx-auto max-w-2xl text-center mb-16">
               <div className="inline-block rounded-lg bg-muted px-3 py-1 text-sm font-semibold mb-4">
                Key Features
              </div>
              <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">
                Everything You Need to Succeed
              </h2>
              <p className="mt-4 text-muted-foreground md:text-lg">
                Our platform provides comprehensive tools for a clearer picture of
                academic performance.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
              <Card className="bg-card/50 backdrop-blur-sm border-white/10 transform-gpu transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl">
                 <CardContent className="p-6 text-center">
                   <div className="inline-block rounded-full bg-primary/10 p-4 mb-4">
                    <BarChart className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold">Detailed Analytics</h3>
                  <p className="mt-2 text-muted-foreground">
                    Visualize scores, track progress over time, and compare
                    performance across subjects.
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-card/50 backdrop-blur-sm border-white/10 transform-gpu transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl">
                 <CardContent className="p-6 text-center">
                  <div className="inline-block rounded-full bg-primary/10 p-4 mb-4">
                    <Users className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold">Parent-Student Sync</h3>
                  <p className="mt-2 text-muted-foreground">
                    Parents can securely link to their student's account to stay
                    informed and offer support.
                  </p>
                </CardContent>
              </Card>
              <Card className="bg-card/50 backdrop-blur-sm border-white/10 transform-gpu transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl">
                 <CardContent className="p-6 text-center">
                  <div className="inline-block rounded-full bg-primary/10 p-4 mb-4">
                    <BookOpen className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-bold">Course Overview</h3>
                  <p className="mt-2 text-muted-foreground">
                    See all courses in one place, with progress indicators and
                    teacher information.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Testimonials Section */}
        <section className="w-full py-20 md:py-28 bg-muted/20">
          <div className="container">
            <div className="max-w-2xl mx-auto text-center mb-12">
               <h2 className="text-3xl font-bold tracking-tighter">Loved by Parents and Students</h2>
               <p className="text-muted-foreground mt-2 md:text-lg">Don't just take our word for it. Here's what others are saying.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <Card className="border-border/50">
                <CardContent className="pt-6">
                  <p className="italic text-foreground/80">"For the first time, I feel like I have a clear understanding of my son's progress. The dashboard is a game-changer."</p>
                  <p className="font-bold text-right mt-4">- Sarah L., Parent</p>
                </CardContent>
              </Card>
              <Card className="border-border/50">
                <CardContent className="pt-6">
                  <p className="italic text-foreground/80">"I can actually see where I need to focus my efforts. It’s helped me improve my grades in Math and Science significantly."</p>
                  <p className="font-bold text-right mt-4">- Michael B., Student</p>
                </CardContent>
              </Card>
              <Card className="border-border/50">
                <CardContent className="pt-6">
                  <p className="italic text-foreground/80">"Incredibly easy to set up and link accounts. It has fostered a more collaborative environment for my daughter's education."</p>
                   <p className="font-bold text-right mt-4">- David R., Parent</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>


        {/* CTA Section */}
        <section className="container py-20 md:py-28 text-center">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tighter">Ready to Take Control?</h2>
          <p className="mt-4 mb-8 max-w-xl mx-auto text-muted-foreground md:text-lg">
            Create your free account today and take the first step towards a more
            transparent and successful academic journey.
          </p>
          <Button size="lg" asChild className="group">
            <Link href="/signup">
                Sign Up Now <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/40">
        <div className="container py-6 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Student Analytics. All rights reserved.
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
