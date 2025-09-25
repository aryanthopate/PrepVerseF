"use client";

import { useState } from 'react';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from '@/context/auth-context';
import { AuthCard } from '@/components/auth-card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from 'lucide-react';

const formSchema = z.object({
  studentEmail: z.string().email({ message: "Invalid email address." }),
  secretKey: z.string().min(1, { message: "Secret key is required." }),
});

export default function LinkPage() {
    const { user, linkStudent, signOut } = useAuth();
    const [isLoading, setIsLoading] = useState(false);
    
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            studentEmail: "",
            secretKey: "",
        },
    });

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setIsLoading(true);
        await linkStudent(values.studentEmail, values.secretKey);
        setIsLoading(false);
    }

    if (!user || user.role !== 'parent') {
        return null;
    }
    
    return (
        <div className="flex min-h-screen items-center justify-center bg-background p-4 relative">
             <div className="absolute top-4 right-4">
                <Button variant="ghost" onClick={signOut}>Sign Out</Button>
            </div>
            <AuthCard
                title="Link to Student Account"
                description="Enter your child's email and their unique secret key."
                footerText="The secret key can be found in the student's settings page."
                footerLink="/#"
                footerLinkText=""
            >
                 <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <FormField
                            control={form.control}
                            name="studentEmail"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Student's Email</FormLabel>
                                    <FormControl>
                                        <Input placeholder="student@example.com" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name="secretKey"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Secret Key</FormLabel>
                                    <FormControl>
                                        <Input placeholder="prep_..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" className="w-full" disabled={isLoading}>
                             {isLoading ? <Loader2 className="animate-spin" /> : "Link Account"}
                        </Button>
                    </form>
                </Form>
            </AuthCard>
        </div>
    );
}
