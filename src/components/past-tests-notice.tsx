
"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { TestResult } from '@/app/student/tests/page';

export function PastTestsNotice() {
    const { user } = useAuth();
    const [overdueTests, setOverdueTests] = useState<TestResult[]>([]);
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (!user) return;

        const checkOverdueTests = async () => {
            const sessionKey = `overdue_notice_dismissed_${user.id}`;
            const isDismissedThisSession = sessionStorage.getItem(sessionKey);
            
            if (isDismissedThisSession) {
                return;
            }

            const { data, error } = await supabase
                .from('test_results')
                .select('*')
                .eq('user_id', user.id)
                .eq('status', 'scheduled')
                .lt('test_date', new Date().toISOString());

            if (error) {
                console.error("Error fetching overdue tests:", error);
            } else if (data && data.length > 0) {
                setOverdueTests(data);
                setIsOpen(true);
            }
        };

        checkOverdueTests();
    }, [user]);

    const handleDismiss = () => {
        if (user) {
            sessionStorage.setItem(`overdue_notice_dismissed_${user.id}`, 'true');
        }
        setIsOpen(false);
    };

    if (!isOpen || overdueTests.length === 0) {
        return null;
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent onEscapeKeyDown={handleDismiss}>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <AlertCircle className="text-orange-500" />
                        Action Required: Log Your Test Scores
                    </DialogTitle>
                    <DialogDescription>
                        You have {overdueTests.length} past test{overdueTests.length > 1 ? 's' : ''} that need marks to be entered. Log your scores to analyze your performance.
                    </DialogDescription>
                </DialogHeader>
                <div className="my-4 space-y-2">
                    {overdueTests.map(test => (
                        <div key={test.id} className="p-2 bg-muted rounded-md text-sm font-medium">
                           {test.name} - Scheduled for {new Date(test.test_date).toLocaleDateString()}
                        </div>
                    ))}
                </div>
                <DialogFooter className="sm:justify-between gap-2">
                    <Button variant="outline" onClick={handleDismiss}>
                        Remind Me Later
                    </Button>
                    <Button asChild onClick={() => setIsOpen(false)}>
                        <Link href="/student/tests">Go to Tests Page</Link>
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
