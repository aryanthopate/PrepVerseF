
"use client";
import React, { useEffect, useState, useTransition, useRef } from 'react';
import { DashboardLayout } from "@/components/dashboard-layout";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Copy, Loader2, Save, Settings, Pencil, Trash2, Edit, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase-client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';

export default function ProfilePage() {
    const { user, loading: authLoading, refetchUser } = useAuth();
    const [secretKey, setSecretKey] = useState<string | null>(null);
    
    const [name, setName] = useState('');
    const [isEditingName, setIsEditingName] = useState(false);
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();
    
    const [isUploadPending, setIsUploadPending] = useState(false);
    const [isAvatarDialogOpen, setAvatarDialogOpen] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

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

    useEffect(() => {
        if (user) {
            setName(user.name || '');
            if (user.role === 'student') {
                getStudentSecretKey().then(setSecretKey);
            }
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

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
                setIsEditingName(false);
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
    };

    if (authLoading) {
      return (
        <DashboardLayout userRole="student">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-4 w-64" />
              </CardHeader>
              <CardContent className="flex flex-col items-center text-center gap-6">
                <Skeleton className="h-32 w-32 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-6 w-40" />
                  <Skeleton className="h-4 w-56" />
                </div>
              </CardContent>
            </Card>
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            </div>
          </div>
        </DashboardLayout>
      );
    }

  return (
    <DashboardLayout userRole={user?.role || 'student'}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between">
              <div>
                  <CardTitle>Your Profile</CardTitle>
                  <CardDescription>View and manage your personal information.</CardDescription>
              </div>
              <Button variant="outline" size="icon" asChild>
                  <Link href="/student/settings"><Settings className="h-4 w-4" /></Link>
              </Button>
          </CardHeader>
          <CardContent className="flex flex-col md:flex-row items-center text-center md:text-left gap-6">
             <div className="relative group">
                <Avatar className="h-32 w-32 border-4 border-background ring-2 ring-primary">
                    <AvatarImage src={user?.photoURL || undefined} alt={user?.name || 'User'}/>
                    <AvatarFallback className="text-4xl">{user?.name?.[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <Dialog open={isAvatarDialogOpen} onOpenChange={setAvatarDialogOpen}>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="icon" className="absolute -bottom-2 -right-2 rounded-full h-10 w-10">
                            <Pencil className="h-5 w-5" />
                        </Button>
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
            </div>
            
            <div className="flex-1 space-y-2">
              {!isEditingName ? (
                <div className="flex items-center gap-2 group">
                  <h2 className="text-3xl font-bold">{name}</h2>
                  <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => setIsEditingName(true)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Input 
                    value={name} 
                    onChange={(e) => setName(e.target.value)} 
                    className="text-3xl font-bold h-auto p-0 border-0 shadow-none focus-visible:ring-0" 
                    disabled={isPending}
                  />
                  <Button size="icon" className="h-8 w-8" onClick={handleProfileUpdate} disabled={isPending}>
                    {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  </Button>
                   <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {setIsEditingName(false); setName(user?.name || '');}}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
              <p className="text-muted-foreground">{user?.email}</p>
              <p className="text-sm text-muted-foreground capitalize bg-secondary px-2 py-0.5 rounded-full inline-block">{user?.role}</p>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
            {user?.role === 'student' && (
              <Card>
                <CardHeader>
                  <CardTitle>Your Secret Key</CardTitle>
                  <CardDescription>Share this with a parent to let them view your analytics.</CardDescription>
                </CardHeader>
                <CardContent>
                  {secretKey ? (
                    <div className="flex items-center gap-2 p-2 rounded-md bg-muted">
                      <p className="font-mono text-sm break-all flex-1">{secretKey}</p>
                      <Button variant="ghost" size="icon" onClick={copyToClipboard}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : <Skeleton className="h-10 w-full" />}
                </CardContent>
              </Card>
            )}
        </div>
      </div>
    </DashboardLayout>
  );
}

    