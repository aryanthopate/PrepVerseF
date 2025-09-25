
"use client";
import React, { useEffect, useState, useTransition } from 'react';
import { DashboardLayout } from "@/components/dashboard-layout";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Copy, Loader2, Save } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase-client';

export default function ProfilePage() {
    const { user, loading: authLoading, refetchUser } = useAuth();
    const [secretKey, setSecretKey] = useState<string | null>(null);
    const [name, setName] = useState(user?.name || '');
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();

    useEffect(() => {
        if (user) {
            setName(user.name || '');
            if (user.role === 'student') {
                getStudentSecretKey().then(setSecretKey);
            }
        }
    }, [user]);

    const getStudentSecretKey = async (): Promise<string | null> => {
        if (!user || user.role !== 'student') {
            return null;
        }
        const { data, error } = await supabase.rpc('create_student_key_if_not_exists', { p_student_id: user.id });

        if (error) {
            console.error('Error getting or creating secret key:', error);
            return null;
        }
        return data;
    };

    const copyToClipboard = () => {
        if (secretKey) {
            navigator.clipboard.writeText(secretKey);
            toast({ title: "Copied!", description: "Secret key copied to clipboard." });
        }
    };

    const handleProfileUpdate = async () => {
        if (!user || !name.trim()) {
            toast({ variant: 'destructive', title: "Name cannot be empty."});
            return;
        }

        startTransition(async () => {
            const { error } = await supabase
                .from('profiles')
                .update({ name: name.trim() })
                .eq('id', user.id);

            if (error) {
                toast({ variant: 'destructive', title: "Error", description: `Could not update profile. ${error.message}` });
            } else {
                toast({ title: "Profile Updated" });
                await refetchUser(); // Re-fetch user data to update UI
            }
        });
    };

    const isNameChanged = user?.name !== name;

  return (
    <DashboardLayout userRole={user?.role || 'student'}>
      <div className="grid gap-6">
        <Card>
            <CardHeader>
                <CardTitle>Your Profile</CardTitle>
                <CardDescription>View and edit your personal information.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex items-center gap-4">
                    <Avatar className="h-20 w-20">
                        <AvatarImage src={user?.photoURL || undefined} alt={user?.name || 'User'}/>
                        <AvatarFallback>{user?.name?.[0]}</AvatarFallback>
                    </Avatar>
                    <div className='flex-1 space-y-1'>
                        <p className="text-muted-foreground">{user?.email}</p>
                        <p className="text-sm text-muted-foreground capitalize">{user?.role}</p>
                    </div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} disabled={isPending || authLoading} />
                </div>
                {isNameChanged && (
                    <div className="flex justify-end">
                        <Button onClick={handleProfileUpdate} disabled={isPending}>
                            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Save Changes
                        </Button>
                    </div>
                )}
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
