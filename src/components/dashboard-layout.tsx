"use client";

import * as React from "react";
import {
  Book,
  Home,
  User,
  PanelLeft,
  LogOut,
  Users,
  Rocket,
  Target,
  HelpCircle,
  BarChart,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";

interface DashboardLayoutProps {
  children: React.ReactNode;
  userRole: "parent" | "student";
}

export function DashboardLayout({ children, userRole }: DashboardLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const { logout } = useAuth();
  const pathname = usePathname();

  const navItems =
    userRole === "parent"
      ? [
          { href: "/parent/dashboard", icon: Home, label: "Dashboard" },
          { href: "/parent/students", icon: Users, label: "Students" },
          { href: "/parent/profile", icon: User, label: "Profile" },
        ]
      : [
          { href: "/student/dashboard", icon: Home, label: "Dashboard" },
          { href: "/student/progress", icon: Target, label: "Progress Grid" },
          { href: "/student/questions", icon: HelpCircle, label: "Questions Log" },
          { href: "/student/tests", icon: BarChart, label: "Tests" },
          { href: "/student/courses", icon: Book, label: "Courses" },
          { href: "/student/profile", icon: User, label: "Profile" },
        ];

  return (
    <TooltipProvider>
      <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-10 flex-col border-r bg-background transition-all duration-300 ease-in-out",
            isSidebarOpen ? "w-64" : "w-16"
          )}
        >
          <div className="flex h-full max-h-screen flex-col gap-2">
            <div className="flex h-16 items-center border-b px-6">
              <Link
                href="/"
                className="flex items-center gap-2 font-semibold"
              >
                <Rocket className="h-6 w-6" />
                {isSidebarOpen && <span>PrepVerse</span>}
              </Link>
            </div>
            <nav className="flex-1 grid items-start px-4 text-sm font-medium">
              {navItems.map(({ href, icon: Icon, label }) => (
                <Tooltip key={href}>
                  <TooltipTrigger asChild>
                    <Link
                      href={href}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
                        pathname === href && "bg-muted text-primary"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {isSidebarOpen && label}
                    </Link>
                  </TooltipTrigger>
                  {!isSidebarOpen && (
                    <TooltipContent side="right">{label}</TooltipContent>
                  )}
                </Tooltip>
              ))}
            </nav>
            <div className="mt-auto p-4">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size={isSidebarOpen ? "default" : "icon"}
                    className="w-full justify-start"
                    onClick={logout}
                  >
                    <LogOut className="h-4 w-4" />
                    {isSidebarOpen && <span className="ml-3">Logout</span>}
                  </Button>
                </TooltipTrigger>
                {!isSidebarOpen && (
                  <TooltipContent side="right">Logout</TooltipContent>
                )}
              </Tooltip>
            </div>
          </div>
        </aside>
        <div
          className={cn(
            "flex flex-col flex-1 transition-all duration-300 ease-in-out",
            isSidebarOpen ? "pl-64" : "pl-16"
          )}
        >
          <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            >
              <PanelLeft className="h-4 w-4" />
              <span className="sr-only">Toggle Menu</span>
            </Button>
          </header>
          <main className="flex-1 p-4 sm:px-6 sm:py-0">{children}</main>
        </div>
      </div>
    </TooltipProvider>
  );
}
