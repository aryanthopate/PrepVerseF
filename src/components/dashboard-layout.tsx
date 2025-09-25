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
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface DashboardLayoutProps {
  children: React.ReactNode;
  userRole: "parent" | "student";
}

export function DashboardLayout({ children, userRole }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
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
    <SidebarProvider>
      <Sidebar variant="floating" collapsible="icon">
        <SidebarHeader>
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg group-[[data-state=collapsed]]:hidden">
            <Rocket className="h-6 w-6 text-primary" />
            <span>PrepVerse</span>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map(({ href, icon: Icon, label }) => (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname === href}
                  tooltip={{
                    children: label,
                    className: "group-[[data-state=expanded]]:hidden",
                  }}
                >
                  <Link href={href}>
                    <Icon />
                    <span className="group-[[data-state=collapsed]]:hidden">{label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-2 z-40 mx-2 flex h-14 items-center justify-between rounded-xl border bg-background/80 px-4 shadow-sm backdrop-blur-md md:mx-0 md:justify-end md:px-6">
          <SidebarTrigger className="md:hidden" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="flex items-center gap-2 rounded-full p-2 focus-visible:ring-0"
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user?.photoURL || undefined} alt={user?.name || "User"} />
                  <AvatarFallback>{user?.name?.[0]}</AvatarFallback>
                </Avatar>
                <span className="hidden font-medium md:inline-block">{user?.name}</span>
                <ChevronDown className="hidden h-4 w-4 text-muted-foreground md:inline-block" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={userRole === "student" ? "/student/profile" : "/parent/profile"}>Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem disabled>Settings</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="flex-1 p-4 sm:px-6 sm:py-4">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
