"use client";

import React from 'react';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { Loader2, LayoutDashboard, BarChart3, FlaskConical, BookCopy, FileDown, Settings, BrainCircuit } from 'lucide-react';
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarFooter, SidebarTrigger } from '@/components/ui/sidebar';
import { UserNav } from '@/components/user-nav';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
    { href: "/student/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/student/progress", icon: BarChart3, label: "Progress Grid" },
    { href: "/student/tests", icon: FlaskConical, label: "Test Analytics" },
    { href: "/student/log", icon: BookCopy, label: "Daily Log" },
    { href: "/student/export", icon: FileDown, label: "Export Data" },
    { href: "/student/settings", icon: Settings, label: "Settings" },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || user.role !== 'student') {
    // This is a fallback, main logic is in AuthContext
    if (typeof window !== 'undefined') {
        router.push('/login');
    }
    return null;
  }
  
  return (
    <SidebarProvider>
      <div className="flex min-h-screen">
        <Sidebar>
            <SidebarHeader>
                <div className="flex items-center gap-2 p-2">
                    <BrainCircuit className="w-8 h-8 text-primary" />
                    <h1 className="text-xl font-bold">PrepVerseAI</h1>
                </div>
            </SidebarHeader>
            <SidebarContent>
                <SidebarMenu>
                    {navItems.map((item) => (
                        <SidebarMenuItem key={item.href}>
                            <Link href={item.href} legacyBehavior passHref>
                                <SidebarMenuButton isActive={pathname.startsWith(item.href)} tooltip={item.label}>
                                    <item.icon />
                                    <span>{item.label}</span>
                                </SidebarMenuButton>
                            </Link>
                        </SidebarMenuItem>
                    ))}
                </SidebarMenu>
            </SidebarContent>
            <SidebarFooter/>
        </Sidebar>

        <div className="flex-1">
          <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-background/80 backdrop-blur-sm px-6">
             <SidebarTrigger />
             <div className="flex items-center gap-4">
                <UserNav />
             </div>
          </header>
          <main className="p-6">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
