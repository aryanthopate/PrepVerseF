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
  SidebarGroup,
  SidebarGroupLabel,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface DashboardLayoutProps {
  children: React.ReactNode;
  userRole: "parent" | "student";
}

export function DashboardLayout({ children, userRole }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  const isParent = userRole === "parent";

  const parentNav = [
    {
      group: "MAIN",
      items: [
        { href: "/parent/dashboard", icon: Home, label: "Dashboard" },
        { href: "/parent/students", icon: Users, label: "Students" },
      ],
    },
    {
      group: "ACCOUNT",
      items: [{ href: "/parent/profile", icon: User, label: "Profile" }],
    },
  ];

  const studentNav = [
    {
      group: "MAIN",
      items: [{ href: "/student/dashboard", icon: Home, label: "Dashboard" }],
    },
    {
      group: "ANALYTICS",
      items: [
        { href: "/student/progress", icon: Target, label: "Progress Grid" },
        { href: "/student/questions", icon: HelpCircle, label: "Questions Log" },
        { href: "/student/tests", icon: BarChart, label: "Tests" },
        { href: "/student/courses", icon: Book, label: "Courses" },
      ],
    },
    {
      group: "ACCOUNT",
      items: [{ href: "/student/profile", icon: User, label: "Profile" }],
    },
  ];

  const navItems = isParent ? parentNav : studentNav;

  const getPageTitle = () => {
    const allItems = navItems.flatMap(group => group.items);
    const activeItem = allItems.find(item => item.href === pathname);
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
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((group) => (
              <SidebarGroup key={group.group}>
                <SidebarGroupLabel className="group-[[data-state=collapsed]]:hidden">
                  {group.group}
                </SidebarGroupLabel>
                {group.items.map(({ href, icon: Icon, label }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === href}
                      tooltip={{
                        children: label,
                        className: "group-[[data-state=expanded]]:hidden",
                      }}
                      className={cn(
                        "justify-start",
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
        <SidebarHeader className="mt-auto border-t border-sidebar-border -mx-2">
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton className="justify-start" onClick={logout}>
                        <LogOut />
                        <span className="group-[[data-state=collapsed]]:hidden">Log out</span>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarHeader>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-2 z-40 mx-2 flex h-16 items-center justify-between rounded-xl border bg-background/80 px-4 shadow-sm backdrop-blur-md md:mx-4 md:px-6">
          <div className="flex items-center gap-4">
            <SidebarTrigger className="md:hidden" />
            <h1 className="text-2xl font-semibold tracking-tight">{getPageTitle()}</h1>
          </div>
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
                    <span className="text-xs text-muted-foreground">{user?.email}</span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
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
