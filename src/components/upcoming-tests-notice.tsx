
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Bell, CalendarCheck } from 'lucide-react';
import { format, formatDistanceToNow, isTomorrow, isToday, startOfToday } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from './ui/scroll-area';

interface UpcomingTest {
    id: number;
    name: string;
    test_date: string;
    status: 'scheduled' | 'completed';
}

export function UpcomingTestsNotice() {
    const { user } = useAuth();
    const [upcomingTests, setUpcomingTests] = useState<UpcomingTest[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchUpcomingTests = useCallback(async () => {
        if (!user) {
            setUpcomingTests([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        const { data, error } = await supabase
            .from('test_results')
            .select('id, name, test_date, status')
            .eq('user_id', user.id)
            .eq('status', 'scheduled')
            .gte('test_date', startOfToday().toISOString())
            .order('test_date', { ascending: true });

        if (error) {
            console.error("Error fetching upcoming tests:", error);
            setUpcomingTests([]);
        } else {
            setUpcomingTests(data || []);
        }
        setIsLoading(false);
    }, [user]);

    useEffect(() => {
        fetchUpcomingTests();

        if (user) {
            const channel = supabase.channel(`upcoming-tests-for-${user.id}`)
                .on<UpcomingTest>(
                    'postgres_changes',
                    {
                        event: '*',
                        schema: 'public',
                        table: 'test_results',
                        filter: `user_id=eq.${user.id}`,
                    },
                    (payload) => {
                        // Refetch all upcoming tests when any test result changes
                        fetchUpcomingTests();
                    }
                )
                .subscribe();

            return () => {
                supabase.removeChannel(channel);
            };
        }
    }, [user, fetchUpcomingTests]);

    const testsTomorrow = upcomingTests.filter(test => isTomorrow(new Date(test.test_date)));
    const hasTestTomorrow = testsTomorrow.length > 0;
    const testCount = testsTomorrow.length;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className={cn("relative rounded-full bg-secondary/50", hasTestTomorrow && "animate-wiggle")}>
                    <Bell className="h-5 w-5" />
                    {hasTestTomorrow && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
                           {testCount}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80">
                <div className="grid gap-4">
                    <div className="space-y-2">
                        <h4 className="font-medium leading-none">Upcoming Tests</h4>
                        <p className="text-sm text-muted-foreground">
                            Stay prepared for what's next on your schedule.
                        </p>
                    </div>
                    <ScrollArea className="h-64">
                      <div className="grid gap-2">
                          {isLoading ? (
                            <p className="text-sm text-muted-foreground text-center py-4">Loading...</p>
                          ) : upcomingTests.length > 0 ? upcomingTests.map((test) => {
                              const testDate = new Date(test.test_date);
                              const isTmr = isTomorrow(testDate);
                              const isTod = isToday(testDate);
                              return (
                                  <div
                                      key={test.id}
                                      className={cn("grid grid-cols-[25px_1fr] items-start pb-4 last:mb-0 last:pb-0 border-l-2 pl-4",
                                        isTmr ? "border-orange-500" : isTod ? "border-red-500" : "border-border"
                                      )}
                                  >
                                      <span className={cn("flex h-2 w-2 translate-y-1 rounded-full",
                                        isTmr ? "bg-orange-500" : isTod ? "bg-red-500" : "bg-primary"
                                      )} />
                                      <div className="grid gap-1">
                                          <p className="text-sm font-medium leading-none">
                                              {test.name}
                                          </p>
                                          <p className="text-sm text-muted-foreground">
                                              {format(testDate, 'EEE, MMM dd')} ({formatDistanceToNow(testDate, { addSuffix: true })})
                                          </p>
                                      </div>
                                  </div>
                              )
                          }) : (
                            <p className="text-sm text-muted-foreground text-center py-4">No upcoming tests scheduled.</p>
                          )}
                      </div>
                    </ScrollArea>
                </div>
            </PopoverContent>
        </Popover>
    );
}
