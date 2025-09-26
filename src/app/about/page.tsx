
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Rocket, Target, Users, ArrowRight, Eye, Lightbulb, Heart } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function AboutPage() {
  const teamMembers = [
    {
      name: "Alex Johnson",
      role: "Founder & CEO",
      avatar: "https://i.pravatar.cc/150?img=4",
      bio: "Visionary leader with a passion for transforming education through technology."
    },
    {
      name: "Samantha Lee",
      role: "Lead Developer",
      avatar: "https://i.pravatar.cc/150?img=5",
      bio: "The architect behind PrepVerse's robust platform, ensuring a seamless user experience."
    },
    {
      name: "Michael Brown",
      role: "UX/UI Designer",
      avatar: "https://i.pravatar.cc/150?img=6",
      bio: "Crafting beautiful and intuitive interfaces that make learning a joy."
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
              About PrepVerse
            </h1>
            <p className="mx-auto mt-6 max-w-[700px] text-muted-foreground md:text-xl">
              We are on a mission to empower students and parents by providing the tools and insights needed for academic success.
            </p>
          </div>
        </section>
        
        <section className="w-full py-20 md:py-28">
            <div className="container grid md:grid-cols-2 gap-12 items-center">
                <div className="space-y-4">
                    <div className="inline-block rounded-lg bg-muted px-3 py-1 text-sm">Our Mission</div>
                    <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl">Clarity in a Complex World</h2>
                    <p className="text-muted-foreground md:text-lg">
                        The journey through education can be overwhelming. PrepVerse was born from a simple idea: to bring clarity, focus, and collaboration to the learning process. We believe that with the right data and a clear path, every student can achieve their full potential.
                    </p>
                     <p className="text-muted-foreground md:text-lg">
                        Our platform is more than just a tracker; it's a bridge connecting students, parents, and goals. We're committed to building features that are not only powerful but also intuitive and motivating.
                    </p>
                </div>
                <div className="space-y-8">
                    <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Eye className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold">Our Vision</h3>
                            <p className="text-muted-foreground">To be the most trusted platform for academic analytics and goal-setting worldwide.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Lightbulb className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold">Our Approach</h3>
                            <p className="text-muted-foreground">We focus on data visualization, user-centric design, and seamless synchronization to create an unparalleled experience.</p>
                        </div>
                    </div>
                     <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Heart className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold">Our Values</h3>
                            <p className="text-muted-foreground">Empowerment, Integrity, Collaboration, and a passion for lifelong learning.</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <section className="w-full py-20 md:py-28 bg-muted/20">
          <div className="container">
            <div className="mx-auto max-w-2xl text-center mb-16">
              <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">
                Meet the Team
              </h2>
              <p className="mt-4 text-muted-foreground md:text-lg">
                The passionate minds behind PrepVerse.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
               {teamMembers.map((member, i) => (
                  <div key={i} className="animate-fade-in-up" style={{ animationDelay: `${'0.1' * (i + 1)}s`}}>
                    <Card className="bg-background/50 h-full text-center">
                        <CardContent className="pt-6">
                            <Avatar className="h-24 w-24 mx-auto mb-4 border-4 border-background ring-2 ring-primary">
                               <AvatarImage src={member.avatar} alt={member.name} />
                               <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                           </Avatar>
                           <h3 className="text-xl font-bold">{member.name}</h3>
                           <p className="text-primary font-medium">{member.role}</p>
                           <p className="text-muted-foreground text-sm mt-2">
                            {member.bio}
                           </p>
                        </CardContent>
                    </Card>
                  </div>
               ))}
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
