
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Rocket, ArrowRight, Mail, Phone, MapPin } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export default function ContactPage() {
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
              Get in Touch
            </h1>
            <p className="mx-auto mt-6 max-w-[700px] text-muted-foreground md:text-xl">
              We're here to help. Whether you have a question, a feature request, or just want to say hello, we'd love to hear from you.
            </p>
          </div>
        </section>

        <section className="w-full py-20 md:py-28">
            <div className="container grid md:grid-cols-2 gap-12">
                <div className="space-y-8">
                     <div>
                        <h2 className="text-3xl font-bold tracking-tighter">Contact Support</h2>
                        <p className="text-muted-foreground mt-2">Fill out the form and our team will get back to you within 24 hours.</p>
                     </div>
                     <Card>
                        <CardContent className="pt-6">
                            <form className="space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="name">Name</Label>
                                        <Input id="name" placeholder="Enter your name" />
                                    </div>
                                     <div className="space-y-2">
                                        <Label htmlFor="email">Email</Label>
                                        <Input id="email" type="email" placeholder="Enter your email" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="subject">Subject</Label>
                                    <Input id="subject" placeholder="What is your message about?" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="message">Message</Label>
                                    <Textarea id="message" placeholder="Your message..." className="min-h-[120px]" />
                                </div>
                                <Button type="submit" className="w-full">Send Message</Button>
                            </form>
                        </CardContent>
                     </Card>
                </div>
                <div className="space-y-8">
                     <div>
                        <h2 className="text-3xl font-bold tracking-tighter">Other Ways to Reach Us</h2>
                        <p className="text-muted-foreground mt-2">Use the details below for direct contact.</p>
                     </div>
                     <div className="space-y-6">
                        <div className="flex items-start gap-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Mail className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="text-xl font-semibold">Email</h3>
                                <p className="text-muted-foreground">General Inquiries & Support</p>
                                <a href="mailto:support@prepverse.com" className="text-primary font-medium hover:underline">support@prepverse.com</a>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Phone className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="text-xl font-semibold">Phone</h3>
                                <p className="text-muted-foreground">Mon-Fri, 9am-5pm EST</p>
                                <a href="tel:+1234567890" className="text-primary font-medium hover:underline">+1 (234) 567-890</a>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <MapPin className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="text-xl font-semibold">Office</h3>
                                <p className="text-muted-foreground">123 Education Lane, Knowledge City, 45678</p>
                                <p className="text-primary font-medium">Come say hi!</p>
                            </div>
                        </div>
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
