
"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Rocket, ArrowRight, LayoutDashboard, LogOut } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { Skeleton } from "./ui/skeleton";

export function MarketingHeader() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  const handleDashboardClick = () => {
    if (user) {
      const path = user.role === 'student' ? '/student/dashboard' : '/parent/dashboard';
      router.push(path);
    }
  };
  
  const handleLogout = async () => {
    try {
      await logout();
      router.push('/login');
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-screen-2xl items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl">
          <Rocket className="h-7 w-7 text-primary" />
          <span>PrepVerse</span>
        </Link>
        <nav className="flex items-center gap-2">
          <ThemeToggle />
          {loading ? (
            <div className="flex items-center gap-2">
              <Skeleton className="h-9 w-20" />
              <Skeleton className="h-9 w-28" />
            </div>
          ) : user ? (
            <>
              <Button variant="ghost" onClick={handleDashboardClick}>
                 <LayoutDashboard className="mr-2 h-4 w-4" />
                Go to Dashboard
              </Button>
              <Button onClick={handleLogout} variant="outline">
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
          )}
        </nav>
      </div>
    </header>
  );
}
