import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, BarChart, Users, BookOpen } from 'lucide-react';
import Image from 'next/image';
import placeholderImages from '@/lib/placeholder-images.json';

export default function HomePage() {
  const { hero, feature1, feature2, feature3 } = placeholderImages;
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 max-w-screen-2xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <BarChart className="h-6 w-6 text-primary" />
            <span>Student Analytics</span>
          </Link>
          <div className="space-x-4">
            <Button variant="ghost" asChild>
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="container grid lg:grid-cols-2 gap-12 items-center py-20 md:py-32">
          <div className="flex flex-col items-start gap-6">
            <h1 className="text-4xl font-extrabold tracking-tighter md:text-5xl lg:text-6xl">
              Unlock Your Child's Full Potential
            </h1>
            <p className="max-w-[600px] text-muted-foreground md:text-xl">
              A modern analytics dashboard for parents and students to track
              academic progress, identify strengths, and conquer challenges
              together.
            </p>
            <div className="flex gap-4">
              <Button size="lg" asChild>
                <Link href="/signup">Sign Up for Free</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="#features">Learn More</Link>
              </Button>
            </div>
          </div>
          <Image
            src={hero.src}
            alt={hero.alt}
            width={hero.width}
            height={hero.height}
            className="rounded-lg shadow-2xl"
            data-ai-hint={hero.hint}
          />
        </section>

        {/* Features Section */}
        <section id="features" className="w-full py-20 md:py-32 bg-muted/40">
          <div className="container">
            <div className="flex flex-col items-center text-center gap-4 mb-16">
              <div className="inline-block rounded-lg bg-muted px-3 py-1 text-sm">
                Key Features
              </div>
              <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">
                Everything You Need to Succeed
              </h2>
              <p className="max-w-[700px] text-muted-foreground md:text-lg">
                Our platform provides comprehensive tools for a clearer picture of
                academic performance.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="flex flex-col items-center text-center gap-4">
                <div className="bg-primary/10 p-4 rounded-full">
                  <BarChart className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-bold">Detailed Analytics</h3>
                <p className="text-muted-foreground">
                  Visualize scores, track progress over time, and compare
                  performance across subjects.
                </p>
              </div>
              <div className="flex flex-col items-center text-center gap-4">
                <div className="bg-primary/10 p-4 rounded-full">
                  <Users className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-bold">Parent-Student Sync</h3>
                <p className="text-muted-foreground">
                  Parents can securely link to their student's account to stay
                  informed and offer support.
                </p>
              </div>
              <div className="flex flex-col items-center text-center gap-4">
                <div className="bg-primary/10 p-4 rounded-full">
                  <BookOpen className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-bold">Course Overview</h3>
                <p className="text-muted-foreground">
                  See all courses in one place, with progress indicators and
                  teacher information.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Showcase Section */}
        <section className="container py-20 md:py-32">
           <div className="grid md:grid-cols-2 gap-12 items-center">
             <div>
                <h2 className="text-3xl font-bold tracking-tighter mb-4">A Visual Approach to Learning</h2>
                <p className="text-muted-foreground mb-8 text-lg">Intuitive charts and clear data presentation make it easy to understand academic standing at a glance.</p>
                <ul className="grid gap-4">
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-primary" />
                    <span>Track Subject Mastery</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-primary" />
                    <span>Identify Performance Trends</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-primary" />
                    <span>Set and Monitor Goals</span>
                  </li>
                </ul>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <Image src={feature1.src} alt={feature1.alt} width={feature1.width} height={feature1.height} className="rounded-lg shadow-md" data-ai-hint={feature1.hint} />
                <Image src={feature2.src} alt={feature2.alt} width={feature2.width} height={feature2.height} className="rounded-lg shadow-md mt-8" data-ai-hint={feature2.hint} />
                <Image src={feature3.src} alt={feature3.alt} width={feature3.width} height={feature3.height} className="rounded-lg shadow-md col-span-2" data-ai-hint={feature3.hint} />
             </div>
           </div>
        </section>

        {/* Testimonials Section */}
        <section className="w-full py-20 md:py-32 bg-muted/40">
          <div className="container">
            <div className="max-w-2xl mx-auto text-center mb-12">
               <h2 className="text-3xl font-bold tracking-tighter">Loved by Parents and Students</h2>
               <p className="text-muted-foreground mt-2 md:text-lg">Don't just take our word for it. Here's what others are saying.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <Card>
                <CardContent className="pt-6">
                  <p className="italic">"For the first time, I feel like I have a clear understanding of my son's progress. The dashboard is a game-changer for parent-teacher conferences."</p>
                  <p className="font-bold mt-4">- Sarah L., Parent</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="italic">"I can actually see where I need to focus my efforts. It’s helped me improve my grades in Math and Science significantly."</p>
                  <p className="font-bold mt-4">- Michael B., Student</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="italic">"Incredibly easy to set up and link accounts. It has fostered a more collaborative and supportive environment for my daughter's education."</p>
                   <p className="font-bold mt-4">- David R., Parent</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="container py-20 md:py-32 text-center">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tighter">Ready to Get Started?</h2>
          <p className="mt-4 mb-8 max-w-xl mx-auto text-muted-foreground md:text-lg">
            Create your account today and take the first step towards a more
            transparent and successful academic journey.
          </p>
          <Button size="lg" asChild>
            <Link href="/signup">Sign Up Now</Link>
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
