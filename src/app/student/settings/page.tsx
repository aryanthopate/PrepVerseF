
"use client";
import React, { useState, useTransition, useEffect } from 'react';
import { DashboardLayout } from "@/components/dashboard-layout";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2, AlertTriangle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase-client';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
    const { user, loading: authLoading, refetchUser } = useAuth();
    const { toast } = useToast();
    const router = useRouter();

    // Name change state
    const [name, setName] = useState('');
    const [isNamePending, startNameTransition] = useTransition();

    // Email change state
    const [newEmail, setNewEmail] = useState('');
    const [isEmailPending, startEmailTransition] = useTransition();

    // Password change state
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isPasswordPending, startPasswordTransition] = useTransition();

    const [isResetKeyPending, startResetKeyTransition] = useTransition();

    useEffect(() => {
        if (user) {
            setName(user.name || '');
        }
    }, [user]);

    const handleNameChange = async () => {
        if (!user || !name.trim()) {
            toast({ variant: 'destructive', title: "Name cannot be empty."});
            return;
        }

        startNameTransition(async () => {
            const { error } = await supabase
                .from('profiles')
                .update({ name: name.trim() })
                .eq('id', user.id);

            if (error) {
                toast({ variant: 'destructive', title: "Error", description: `Could not update name. ${error.message}` });
            } else {
                await refetchUser();
                toast({ title: "Name Updated Successfully" });
            }
        });
    };

    const handleEmailChange = async () => {
        if (!user || !newEmail.trim()) {
            toast({ variant: 'destructive', title: "New email cannot be empty." });
            return;
        }

        startEmailTransition(async () => {
            const { error } = await supabase.auth.updateUser({ email: newEmail });

            if (error) {
                toast({ variant: 'destructive', title: "Error", description: `Could not update email. ${error.message}` });
            } else {
                toast({ title: "Confirmation Sent", description: "Please check your new email address to confirm the change." });
                setNewEmail('');
            }
        });
    };
    
    const handlePasswordChange = async () => {
        if (!user || !newPassword) {
            toast({ variant: 'destructive', title: "Password cannot be empty." });
            return;
        }
        if (newPassword !== confirmPassword) {
            toast({ variant: 'destructive', title: "Passwords do not match." });
            return;
        }

        startPasswordTransition(async () => {
            const { error } = await supabase.auth.updateUser({ password: newPassword });

            if (error) {
                toast({ variant: 'destructive', title: "Error", description: `Could not update password. ${error.message}` });
            } else {
                toast({ title: "Password Updated Successfully" });
                setNewPassword('');
                setConfirmPassword('');
            }
        });
    };

    const handleResetSecretKey = async () => {
        if (!user) return;
        
        startResetKeyTransition(async () => {
            try {
                const { error } = await supabase.rpc('reset_student_key', { p_user_id: user.id });

                if (error) {
                    toast({ variant: 'destructive', title: "Error", description: `Could not reset secret key. ${error.message}` });
                } else {
                    toast({ title: "Secret Key Reset", description: "Your secret key has been successfully reset." });
                    // We don't need to call router.refresh() if the key is fetched on profile page navigation
                    router.push('/student/profile');
                }
            } catch (error) {
                toast({ variant: 'destructive', title: "Error", description: "An unexpected error occurred." });
            }
        });
    };

    return (
        <DashboardLayout userRole={user?.role || 'student'}>
            <div className="grid gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Account Settings</CardTitle>
                        <CardDescription>Manage your account name, email and password.</CardDescription>
                    </CardHeader>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Change Name</CardTitle>
                        <CardDescription>Update your display name.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="full-name">Full Name</Label>
                            <Input 
                                id="full-name" 
                                type="text"
                                value={name} 
                                onChange={(e) => setName(e.target.value)} 
                                disabled={isNamePending || authLoading}
                                placeholder="Your full name"
                            />
                        </div>
                        <div className="flex justify-end">
                            <Button onClick={handleNameChange} disabled={isNamePending || !name || authLoading || name === user?.name}>
                                {isNamePending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save Name
                            </Button>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Change Email</CardTitle>
                        <CardDescription>
                            Your current email is <span className='font-medium text-foreground'>{user?.email}</span>.
                            A confirmation will be sent to your new email address.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="new-email">New Email Address</Label>
                            <Input 
                                id="new-email" 
                                type="email"
                                value={newEmail} 
                                onChange={(e) => setNewEmail(e.target.value)} 
                                disabled={isEmailPending || authLoading}
                                placeholder="new.email@example.com"
                            />
                        </div>
                        <div className="flex justify-end">
                            <Button onClick={handleEmailChange} disabled={isEmailPending || !newEmail || authLoading}>
                                {isEmailPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save New Email
                            </Button>
                        </div>
                    </CardContent>
                </Card>
                
                 <Card>
                    <CardHeader>
                        <CardTitle>Change Password</CardTitle>
                        <CardDescription>
                            Enter a new password for your account below.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="new-password">New Password</Label>
                            <Input 
                                id="new-password" 
                                type="password"
                                value={newPassword} 
                                onChange={(e) => setNewPassword(e.target.value)} 
                                disabled={isPasswordPending || authLoading}
                            />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="confirm-password">Confirm New Password</Label>
                            <Input 
                                id="confirm-password" 
                                type="password"
                                value={confirmPassword} 
                                onChange={(e) => setConfirmPassword(e.target.value)} 
                                disabled={isPasswordPending || authLoading}
                            />
                        </div>
                        <div className="flex justify-end">
                            <Button onClick={handlePasswordChange} disabled={isPasswordPending || !newPassword || !confirmPassword || authLoading}>
                                {isPasswordPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Change Password
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {user?.role === 'student' && (
                     <Card className="border-destructive">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-destructive">
                                <AlertTriangle />
                                Danger Zone
                            </CardTitle>
                            <CardDescription>These are sensitive actions that cannot be undone.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-destructive/50 p-4">
                                <div>
                                    <h3 className="font-semibold">Reset Secret Key</h3>
                                    <p className="text-sm text-muted-foreground">This will generate a new secret key and invalidate the old one. Any parents currently linked will lose access and need the new key.</p>
                                </div>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                         <Button variant="destructive" disabled={isResetKeyPending}>
                                            {isResetKeyPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            Reset Secret Key
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This action cannot be undone. Resetting your key will disconnect any linked parent accounts. They will need to re-link using the new key.
                                        </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleResetSecretKey} disabled={isResetKeyPending}>
                                            {isResetKeyPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            Continue
                                        </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </DashboardLayout>
    );
}
