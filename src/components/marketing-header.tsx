
"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Rocket, ArrowRight, LayoutDashboard, LogOut, Menu } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { Skeleton } from "./ui/skeleton";
import { Sheet, SheetContent, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { useState } from "react";

export function MarketingHeader() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [isSheetOpen, setSheetOpen] = useState(false);

  const handleDashboardClick = () => {
    if (user) {
      const path = user.role === 'student' ? '/student/dashboard' : '/parent/dashboard';
      router.push(path);
    }
    setSheetOpen(false);
  };
  
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed", error);
    }
    setSheetOpen(false);
  };
  
  const handleLinkClick = () => {
    setSheetOpen(false);
  };

  const navLinks = (
    <>
        <SheetClose asChild>
            <Button variant="ghost" asChild>
                <Link href="/features" onClick={handleLinkClick}>Features</Link>
            </Button>
        </SheetClose>
        <SheetClose asChild>
            <Button variant="ghost" asChild>
                <Link href="/how-to-use" onClick={handleLinkClick}>How to Use</Link>
            </Button>
        </SheetClose>
        <SheetClose asChild>
            <Button variant="ghost" asChild>
                <Link href="/about" onClick={handleLinkClick}>About Us</Link>
            </Button>
        </SheetClose>
        <SheetClose asChild>
            <Button variant="ghost" asChild>
                <Link href="/contact" onClick={handleLinkClick}>Contact</Link>
            </Button>
        </SheetClose>
    </>
  );

  const desktopAuthButtons = loading ? (
    <div className="flex items-center gap-2">
      <Skeleton className="h-9 w-20" />
      <Skeleton className="h-9 w-28" />
    </div>
  ) : user ? (
    <>
      <Button variant="ghost" onClick={() => router.push(user.role === 'student' ? '/student/dashboard' : '/parent/dashboard')}>
        <LayoutDashboard className="mr-2 h-4 w-4" />
        Go to Dashboard
      </Button>
      <Button onClick={logout} variant="outline">
        <LogOut className="mr-2 h-4 w-4"/>
        Logout
      </Button>
    </>
  ) : (
    <>
      <Button variant="ghost" asChild>
        <Link href="/login">Login</Link>
      </Button>
      <Button asChild className="group bg-primary text-primary-foreground hover:bg-primary/90">
        <Link href="/signup">
          Get Started <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </Button>
    </>
  );

   const mobileAuthButtons = loading ? (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-9 w-full" />
      <Skeleton className="h-9 w-full" />
    </div>
  ) : user ? (
    <>
      <SheetClose asChild>
        <Button variant="ghost" onClick={handleDashboardClick} className="w-full justify-start">
          <LayoutDashboard className="mr-2 h-4 w-4" />
          Go to Dashboard
        </Button>
      </SheetClose>
      <SheetClose asChild>
        <Button onClick={handleLogout} variant="outline" className="w-full justify-start">
          <LogOut className="mr-2 h-4 w-4"/>
          Logout
        </Button>
      </SheetClose>
    </>
  ) : (
    <>
      <SheetClose asChild>
        <Button variant="ghost" asChild className="w-full justify-start">
          <Link href="/login" onClick={handleLinkClick}>Login</Link>
        </Button>
      </SheetClose>
      <SheetClose asChild>
        <Button asChild className="group bg-primary text-primary-foreground hover:bg-primary/90 w-full justify-start" onClick={handleLinkClick}>
          <Link href="/signup">
            Get Started <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </Button>
      </SheetClose>
    </>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-screen-2xl items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl">
          <Rocket className="h-7 w-7 text-primary" />
          <span>PrepVerse</span>
        </Link>
        <div className="hidden md:flex items-center gap-2">
            <Button variant="ghost" asChild><Link href="/features">Features</Link></Button>
            <Button variant="ghost" asChild><Link href="/how-to-use">How to Use</Link></Button>
            <Button variant="ghost" asChild><Link href="/about">About Us</Link></Button>
            <Button variant="ghost" asChild><Link href="/contact">Contact</Link></Button>
            <div className="w-px h-6 bg-border mx-2"></div>
            <ThemeToggle />
            {desktopAuthButtons}
        </div>
         <div className="md:hidden flex items-center gap-2">
             <ThemeToggle />
            <Sheet open={isSheetOpen} onOpenChange={setSheetOpen}>
                <SheetTrigger asChild>
                    <Button variant="outline" size="icon">
                        <Menu className="h-5 w-5" />
                        <span className="sr-only">Open menu</span>
                    </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-full max-w-xs p-0">
                    <div className="flex flex-col h-full">
                        <div className="flex flex-col gap-1 p-4">
                           {navLinks}
                        </div>
                        <div className="mt-auto border-t p-4">
                            <div className="flex flex-col gap-2">
                               {mobileAuthButtons}
                            </div>
                        </div>
                    </div>
                </SheetContent>
            </Sheet>
         </div>
      </div>
    </header>
  );
}
