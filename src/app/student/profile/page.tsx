
"use client";
import React, { useEffect, useState, useTransition, useRef } from 'react';
import { DashboardLayout } from "@/components/dashboard-layout";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Copy, Loader2, Save, Settings, Pencil, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase-client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import Link from 'next/link';

export default function ProfilePage() {
    const { user, loading: authLoading, refetchUser } = useAuth();
    const [secretKey, setSecretKey] = useState<string | null>(null);
    const [name, setName] = useState(user?.name || '');
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();
    
    const [isUploadPending, setIsUploadPending] = useState(false);
    const [isAvatarDialogOpen, setAvatarDialogOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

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
                await refetchUser();
            }
        });
    };
    
    const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        if (!event.target.files || event.target.files.length === 0 || !user) {
            return;
        }

        const file = event.target.files[0];
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const filePath = `${user.id}/${fileName}`;

        setIsUploadPending(true);

        const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file);

        if (uploadError) {
            toast({ variant: 'destructive', title: 'Upload Failed', description: uploadError.message });
            setIsUploadPending(false);
            return;
        }

        const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);

        const { error: updateError } = await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', user.id);

        if (updateError) {
            toast({ variant: 'destructive', title: 'Update Failed', description: updateError.message });
        } else {
            await refetchUser();
            toast({ title: 'Avatar Updated!' });
        }

        setIsUploadPending(false);
        setAvatarDialogOpen(false);
    };

    const deleteAvatar = async () => {
        if (!user || !user.photoURL) return;

        setIsUploadPending(true);

        const path = new URL(user.photoURL).pathname.split('/avatars/')[1];
        const { error: deleteError } = await supabase.storage.from('avatars').remove([path]);
        
        if (deleteError) {
            toast({ variant: 'destructive', title: 'Delete Failed', description: deleteError.message });
            setIsUploadPending(false);
            return;
        }
        
        const { error: updateError } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', user.id);

        if (updateError) {
            toast({ variant: 'destructive', title: 'Update Failed', description: updateError.message });
        } else {
            await refetchUser();
            toast({ title: 'Avatar Removed' });
        }
        
        setIsUploadPending(false);
        setAvatarDialogOpen(false);
    }

    const isNameChanged = user?.name !== name;

  return (
    <DashboardLayout userRole={user?.role || 'student'}>
      <div className="grid gap-6">
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Your Profile</CardTitle>
                    <CardDescription>View and edit your personal information.</CardDescription>
                </div>
                 <Button variant="outline" size="icon" asChild>
                    <Link href="/student/settings"><Settings className="h-4 w-4" /></Link>
                </Button>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex items-center gap-4">
                    <Dialog open={isAvatarDialogOpen} onOpenChange={setAvatarDialogOpen}>
                        <DialogTrigger asChild>
                            <div className="relative group cursor-pointer">
                                <Avatar className="h-20 w-20">
                                    <AvatarImage src={user?.photoURL || undefined} alt={user?.name || 'User'}/>
                                    <AvatarFallback>{user?.name?.[0]?.toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Pencil className="h-6 w-6 text-white" />
                                </div>
                            </div>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Update Profile Picture</DialogTitle>
                            </DialogHeader>
                             <div className='py-4 space-y-4'>
                                <Button onClick={() => fileInputRef.current?.click()} className="w-full" disabled={isUploadPending}>
                                    {isUploadPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                    Upload New Picture
                                </Button>
                                <Input type="file" ref={fileInputRef} onChange={handleAvatarUpload} className="hidden" accept="image/png, image/jpeg" />

                                {user?.photoURL && (
                                    <Button variant="destructive" onClick={deleteAvatar} className="w-full" disabled={isUploadPending}>
                                         {isUploadPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className='mr-2 h-4 w-4' />}
                                        Delete Current Picture
                                    </Button>
                                )}
                            </div>
                        </DialogContent>
                    </Dialog>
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
