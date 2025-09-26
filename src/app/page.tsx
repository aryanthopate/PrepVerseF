
"use client";

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Rocket, Target, BarChart, ArrowRight, BookOpen, Users, CheckCircle, Star, Quote } from 'lucide-react';
import { MarketingHeader } from '@/components/marketing-header';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel';
import Autoplay from "embla-carousel-autoplay";
import React from 'react';

export default function HomePage() {
  const features = [
    {
      icon: <BarChart className="h-8 w-8 text-primary" />,
      title: 'Detailed Analytics',
      description: 'Visualize scores, track progress over time, and compare performance across subjects with our interactive charts.',
    },
    {
      icon: <Users className="h-8 w-8 text-primary" />,
      title: 'Parent-Student Sync',
      description: 'Parents can securely link to their student\'s account to stay informed, provide support, and celebrate achievements.',
    },
    {
      icon: <Target className="h-8 w-8 text-primary" />,
      title: 'Goal Setting',
      description: 'Set and track academic goals, from individual assignment scores to overall grade improvements for the semester.',
    },
     {
      icon: <BookOpen className="h-8 w-8 text-primary" />,
      title: 'Syllabus Tracking',
      description: 'Break down your syllabus into chapters and modules, and visually track your completion of each part.',
    },
  ];

  const testimonials = [
    {
      name: "Jessica M.",
      role: "Student",
      avatar: "https://i.pravatar.cc/150?img=1",
      text: "PrepVerse gave me a clear roadmap. For the first time, I feel completely in control of my academic future. The analytics are a game-changer.",
    },
    {
      name: "David Chen",
      role: "Parent",
      avatar: "https://i.pravatar.cc/150?img=2",
      text: "As a parent, I'm more connected to my son's education than ever before, without being intrusive. It’s fostered a real sense of teamwork.",
    },
    {
      name: "Alex R.",
      role: "Student",
      avatar: "https://i.pravatar.cc/150?img=3",
      text: "The goal-setting feature is brilliant. It helped me focus my efforts and I saw a 15% improvement in my GPA in one semester.",
    },
  ];
  
  const carouselImages = [
    { src: "/img/dashplacehold.png", alt: "Dashboard View", hint: "app dashboard" },
    { src: "/img/chapproplacehold.png", alt: "Progress Grid Screenshot", hint: "features list" },
    { src: "/img/goalsplacehold.png", alt: "Goal Setting Screenshot", hint: "goals chart" },
    { src: "/img/quelogplacehold.png", alt: "Question Log Screenshot", hint: "progress tracking" },
    { src: "/img/testlogplacehold.png", alt: "Test Analysis Screenshot", hint: "analytics graph" },
  ];

  const plugin = React.useRef(
    Autoplay({ delay: 3000, stopOnInteraction: true })
  )

  return (
    <div className="flex flex-col min-h-dvh bg-background text-foreground">
      <MarketingHeader />

      <main className="flex-1">
        <section className="relative w-full pt-24 pb-32 md:pt-32 md:pb-40">
           <div className="absolute top-0 left-0 -z-10 h-full w-full bg-background">
             <div className="absolute bottom-auto left-auto right-0 top-0 h-[500px] w-[500px] -translate-x-[30%] translate-y-[20%] rounded-full bg-[rgba(var(--primary-rgb),0.5)] opacity-50 blur-[80px]"></div>
           </div>
          <div className="container text-center">
            <div className="animate-fade-in-down">
                <h1 className="text-5xl font-extrabold tracking-tighter sm:text-6xl md:text-7xl lg:text-8xl">
                <span className="bg-gradient-to-br from-foreground to-foreground/60 bg-clip-text text-transparent">
                    Conquer Your Exams
                </span>
                </h1>
                <p className="mx-auto mt-6 max-w-[700px] text-muted-foreground md:text-xl">
                The ultimate analytics platform for students and parents. Track progress, identify strengths, and achieve academic excellence with precision.
                </p>
                <div className="mt-8 flex justify-center gap-4">
                <Button size="lg" asChild>
                    <Link href="/signup">Start Your Journey</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                    <Link href="/features">Explore Features</Link>
                </Button>
                </div>
            </div>
            <div className="relative mt-16 animate-fade-in-up [animation-delay:0.3s]">
                <div className="absolute -inset-2 rounded-xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent blur-lg"></div>
                 <Card className="max-w-4xl mx-auto shadow-2xl shadow-primary/10">
                    <CardContent className="p-2">
                        <Carousel 
                          opts={{ loop: true }}
                          plugins={[plugin.current]}
                          className="w-full"
                          onMouseEnter={plugin.current.stop}
                          onMouseLeave={plugin.current.reset}
                        >
                          <CarouselContent>
                            {carouselImages.map((image, index) => (
                              <CarouselItem key={index}>
                                <div className="h-full w-full flex items-center justify-center p-1 bg-muted/20 rounded-lg">
                                    <Image 
                                    src={image.src} 
                                    alt={image.alt} 
                                    width={1200}
                                    height={792}
                                    className="rounded-md object-contain h-full w-auto"
                                    data-ai-hint={image.hint}
                                    priority={index === 0}
                                    />
                                </div>
                              </CarouselItem>
                            ))}
                          </CarouselContent>
                        </Carousel>
                    </CardContent>
                </Card>
            </div>
          </div>
        </section>

        <section id="features" className="w-full py-20 md:py-28 bg-muted/20">
          <div className="container">
            <div className="mx-auto max-w-2xl text-center mb-16">
              <h2 className="text-3xl font-bold tracking-tighter md:text-4xl">
                The Future of Academic Analytics
              </h2>
              <p className="mt-4 text-muted-foreground md:text-lg">
                PrepVerse provides unparalleled insights into the learning journey.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
               {features.map((feature, i) => (
                  <div key={i} className="animate-fade-in-up" style={{ animationDelay: `${'0.1' * (i + 1)}s`}}>
                    <Card className="bg-background/50 h-full transform-gpu transition-all duration-300 hover:-translate-y-2 hover:shadow-xl hover:shadow-primary/10">
                        <CardHeader className="flex flex-col items-center text-center">
                        <div className="p-4 rounded-full bg-primary/10 mb-4">
                            {feature.icon}
                        </div>
                        <CardTitle>{feature.title}</CardTitle>
                        </CardHeader>
                        <CardContent className="text-center">
                        <p className="text-muted-foreground text-sm">
                            {feature.description}
                        </p>
                        </CardContent>
                    </Card>
                  </div>
               ))}
            </div>
          </div>
        </section>

        <section className="w-full py-20 md:py-28">
          <div className="container">
            <div className="max-w-2xl mx-auto text-center mb-12">
               <h2 className="text-3xl font-bold tracking-tighter">Loved by High-Achievers</h2>
               <p className="text-muted-foreground mt-2 md:text-lg">Don't just take our word for it. Here's what others are saying.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {testimonials.map((testimonial, i) => (
                  <div key={i} className="animate-fade-in-up" style={{ animationDelay: `${'0.1' * (i + 1)}s`}}>
                    <Card className="h-full bg-transparent shadow-none border-border/50 flex flex-col">
                        <CardContent className="pt-6 flex-grow flex flex-col">
                          <Quote className="w-8 h-8 text-primary/50 mb-4" />
                          <p className="italic text-foreground/80 flex-grow">"{testimonial.text}"</p>
                        </CardContent>
                        <CardHeader className="flex flex-row items-center gap-4 pt-4">
                           <Avatar>
                               <AvatarImage src={testimonial.avatar} alt={testimonial.name} />
                               <AvatarFallback>{testimonial.name.charAt(0)}</AvatarFallback>
                           </Avatar>
                           <div>
                               <p className="font-bold">{testimonial.name}</p>
                               <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                           </div>
                        </CardHeader>
                    </Card>
                  </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container py-20 md:py-28 text-center">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tighter">Ready to Excel?</h2>
            <p className="mt-4 mb-8 max-w-xl mx-auto text-muted-foreground md:text-lg">
                Join PrepVerse today and transform your academic journey. It's time to take control and achieve your goals.
            </p>
            <Button size="lg" asChild className="group text-lg py-7 px-8">
                <Link href="/signup">
                    Sign Up Now for Free <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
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
