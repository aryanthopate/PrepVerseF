import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Rocket, BookOpen, Users, BrainCircuit } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-6">
          <div className="flex items-center gap-2">
            <BrainCircuit className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold">PrepVerseAI</h1>
          </div>
          <nav className="flex items-center gap-4">
            <Button variant="ghost" asChild>
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Sign Up</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-grow">
        <section className="text-center py-20 lg:py-32">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-4xl lg:text-6xl font-extrabold tracking-tight">
              Unlock Your Potential with AI
            </h2>
            <p className="mt-4 max-w-2xl mx-auto text-lg lg:text-xl text-muted-foreground">
              PrepVerseAI is your personal AI-powered study partner, designed to
              help you learn smarter, not harder. Track your progress, get
              insights, and conquer your exams.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Button size="lg" asChild>
                <Link href="/signup">Get Started for Free</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="py-20 lg:py-24 bg-secondary">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h3 className="text-3xl font-bold">Everything You Need to Succeed</h3>
              <p className="text-muted-foreground mt-2">
                Features designed for students and parents.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <FeatureCard
                icon={<Rocket className="h-8 w-8" />}
                title="AI-Powered Insights"
                description="Receive personalized advice and identify weak spots with our advanced AI analysis."
              />
              <FeatureCard
                icon={<BookOpen className="h-8 w-8" />}
                title="Progress Tracking"
                description="Visually track your chapter-wise progress and stay on top of your study plan."
              />
              <FeatureCard
                icon={<Users className="h-8 w-8" />}
                title="Parent Dashboard"
                description="Parents can monitor progress with a read-only view of the student's dashboard."
              />
              <FeatureCard
                icon={<BrainCircuit className="h-8 w-8" />}
                title="AI Test Generation"
                description="Generate practice tests on any topic to sharpen your skills before the real exam."
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="py-8 bg-background">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} PrepVerseAI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Card className="text-center bg-card">
      <CardHeader>
        <div className="mx-auto bg-primary/10 text-primary p-3 rounded-full w-fit">
          {icon}
        </div>
        <CardTitle className="mt-4">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}
