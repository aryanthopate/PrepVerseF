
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
  ClipboardList,
  Share2,
  Settings,
  CalendarClock,
  Menu,
  Bell,
  Timer,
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
  SidebarGroup,
  SidebarGroupLabel,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { ThemeToggle } from "./theme-toggle";
import { Textarea } from "./ui/textarea";
import { UpcomingTestsNotice } from "./upcoming-tests-notice";
import { PastTestsNotice } from "./past-tests-notice";
import { TodaySchedulePopover, useTodaySchedule } from "./today-schedule-popover";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { FloatingFocusTimer } from "./floating-focus-timer";

interface DashboardLayoutProps {
  children: React.ReactNode;
  userRole: "parent" | "student";
}

export function DashboardLayout({ children, userRole }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const { isNextTaskSoon } = useTodaySchedule();

  const isParent = userRole === "parent";

  const parentNav = [
    {
      group: "MAIN",
      items: [
        { href: "/", icon: Rocket, label: "Homepage" },
        { href: "/parent/dashboard", icon: Home, label: "Dashboard" },
        { href: "/parent/students", icon: Users, label: "Students" },
      ],
    },
    {
      group: "ACCOUNT",
      items: [
        { href: "/parent/profile", icon: User, label: "Profile" },
        { href: "/parent/settings", icon: Settings, label: "Settings" },
      ],
    },
  ];

  const studentNav = [
    {
      group: "MAIN",
      items: [
        { href: "/", icon: Rocket, label: "Homepage" },
        { href: "/student/dashboard", icon: Home, label: "Dashboard" }
      ],
    },
    {
      group: "PLANNING",
      items: [
        { href: "/student/goal", icon: Target, label: "Daily Goals" },
        { href: "/student/timetable", icon: CalendarClock, label: "Timetable" },
        { href: "/student/focus-zone", icon: Timer, label: "Focus Zone" },
      ],
    },
    {
      group: "ANALYTICS",
      items: [
        { href: "/student/progress", icon: Target, label: "Progress Grid" },
        { href: "/student/questions", icon: HelpCircle, label: "Questions Log" },
        { href: "/student/tests", icon: BarChart, label: "Tests" },
        { href: "/student/revision-log", icon: ClipboardList, label: "Revision Log" },
      ],
    },
    {
      group: "ACCOUNT",
      items: [
        { href: "/student/profile", icon: User, label: "Profile" },
        { href: "/student/settings", icon: Settings, label: "Settings" },
      ],
    },
  ];

  const navItems = isParent ? parentNav : studentNav;

  const getPageTitle = () => {
    const allItems = navItems.flatMap(group => group.items);
    const activeItem = allItems.find(item => pathname.startsWith(item.href) && item.href !== '/');
    if (pathname === '/') return 'Homepage';
    return activeItem ? activeItem.label : "Dashboard";
  };
  
  return (
    <SidebarProvider>
      <Sidebar variant="floating" collapsible="icon" side="left">
        <SidebarHeader>
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg group-[[data-state=collapsed]]:hidden">
            <Rocket className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">PrepVerse</span>
          </Link>
        </SidebarHeader>
        <SidebarContent className="gap-4">
          <SidebarMenu className="gap-4">
            {navItems.map((group) => (
              <SidebarGroup key={group.group}>
                <SidebarGroupLabel className="group-[[data-state=collapsed]]:hidden">
                  {group.group}
                </SidebarGroupLabel>
                {group.items.map(({ href, icon: Icon, label }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      asChild
                      size="lg"
                      isActive={pathname === href}
                      tooltip={{
                        children: label,
                        className: "group-[[data-state=expanded]]:hidden",
                      }}
                      className={cn(
                        "justify-start text-base",
                        pathname === href && "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                      )}
                    >
                      <Link href={href}>
                        <Icon />
                        <span className="group-[[data-state=collapsed]]:hidden">{label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarGroup>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="mt-auto group-[[data-state=collapsed]]:hidden space-y-2">
           <Card className="bg-primary/10 border-primary/20 text-center">
              <CardContent className="p-4">
                <div className="mx-auto mb-3 h-12 w-12 flex items-center justify-center rounded-full bg-primary/20 text-primary">
                    <Share2 className="h-6 w-6" />
                </div>
                <h3 className="font-semibold text-base">Share The App</h3>
                <p className="text-muted-foreground text-xs mt-1 mb-3">Invite a friend to conquer their goals with you!</p>
                <Button size="sm" className="w-full">Invite Now</Button>
              </CardContent>
            </Card>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-2 z-40 mx-2 flex h-20 items-center justify-between rounded-xl border bg-background/80 px-4 shadow-sm backdrop-blur-md md:mx-4 md:px-6">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="md:hidden" />
            <h1 className="text-2xl font-semibold tracking-tight">{getPageTitle()}</h1>
          </div>
          <div className="flex items-center gap-2">
             <div className="hidden md:flex items-center gap-2">
              {userRole === 'student' && <TodaySchedulePopover isNextTaskSoon={isNextTaskSoon} />}
              {userRole === 'student' && <UpcomingTestsNotice />}
             </div>
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="flex items-center gap-2 rounded-full p-2 focus-visible:ring-0"
                >
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={user?.photoURL || undefined} alt={user?.name || "User"} />
                    <AvatarFallback>{user?.name?.[0]}</AvatarFallback>
                  </Avatar>
                  <div className="hidden md:flex flex-col items-start">
                      <span className="font-medium text-sm">{user?.name}</span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>{user?.name}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={userRole === "student" ? "/student/profile" : "/parent/profile"}>Profile</Link>
                </DropdownMenuItem>
                 <DropdownMenuItem asChild>
                  <Link href={userRole === "student" ? "/student/settings" : "/parent/settings"}>Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {userRole === 'student' && (
              <Sheet>
                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="md:hidden">
                        <Menu className="h-5 w-5" />
                        <span className="sr-only">Open Actions Menu</span>
                    </Button>
                </SheetTrigger>
                <SheetContent>
                    <div className="grid gap-4 py-6">
                       <h4 className="font-medium text-lg">Quick Actions</h4>
                        <div className="flex items-center justify-between rounded-lg border p-3">
                           <p className="font-medium">Today's Schedule</p>
                           <TodaySchedulePopover isNextTaskSoon={isNextTaskSoon} />
                        </div>
                        <div className="flex items-center justify-between rounded-lg border p-3">
                           <p className="font-medium">Upcoming Tests</p>
                           <UpcomingTestsNotice />
                        </div>
                    </div>
                </SheetContent>
              </Sheet>
            )}
          </div>
        </header>
        <main className="flex-1 p-4 sm:px-6 sm:py-4">
          {children}
          {userRole === 'student' && (
            <>
              <PastTestsNotice />
              <FloatingFocusTimer />
            </>
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

    
