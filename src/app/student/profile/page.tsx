"use client";
import React, { useEffect, useState } from 'react';
import { DashboardLayout } from "@/components/dashboard-layout";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Copy } from 'lucide-react';

export default function ProfilePage() {
    const { user, getStudentSecretKey } = useAuth();
    const [secretKey, setSecretKey] = useState<string | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        if (user?.role === 'student') {
            getStudentSecretKey().then(setSecretKey);
        }
    }, [user, getStudentSecretKey]);

    const copyToClipboard = () => {
        if (secretKey) {
            navigator.clipboard.writeText(secretKey);
            toast({ title: "Copied!", description: "Secret key copied to clipboard." });
        }
    };

  return (
    <DashboardLayout userRole={user?.role || 'student'}>
      <div className="grid gap-6">
        <Card>
            <CardHeader>
                <CardTitle>Your Profile</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
                <Avatar className="h-20 w-20">
                    <AvatarImage src={user?.photoURL || undefined} alt={user?.name || 'User'}/>
                    <AvatarFallback>{user?.name?.[0]}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="text-lg font-semibold">{user?.name}</p>
                    <p className="text-muted-foreground">{user?.email}</p>
                    <p className="text-sm text-muted-foreground capitalize">{user?.role}</p>
                </div>
            </CardContent>
        </Card>

        {user?.role === 'student' && secretKey && (
          <Card>
            <CardHeader>
              <CardTitle>Your Secret Key</CardTitle>
              <CardDescription>Share this key with a parent to allow them to view your analytics.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 p-2 rounded-md bg-muted">
                <p className="font-mono text-sm break-all flex-1">{secretKey}</p>
                <Button variant="ghost" size="icon" onClick={copyToClipboard}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
