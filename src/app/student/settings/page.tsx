
"use client";
import React, { useState, useTransition } from 'react';
import { DashboardLayout } from "@/components/dashboard-layout";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase-client';

export default function SettingsPage() {
    const { user, loading: authLoading } = useAuth();
    const { toast } = useToast();

    // Email change state
    const [newEmail, setNewEmail] = useState('');
    const [isEmailPending, startEmailTransition] = useTransition();

    // Password change state
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isPasswordPending, startPasswordTransition] = useTransition();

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

    return (
        <DashboardLayout userRole={user?.role || 'student'}>
            <div className="grid gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Account Settings</CardTitle>
                        <CardDescription>Manage your account email and password.</CardDescription>
                    </CardHeader>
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
            </div>
        </DashboardLayout>
    );
}
