
"use client";

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase-client';
import { useAuth } from '@/context/auth-context';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Bell, CalendarCheck } from 'lucide-react';
import { format, formatDistanceToNow, isTomorrow, isToday } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from './ui/scroll-area';

interface UpcomingTest {
    id: number;
    name: string;
    test_date: string;
}

export function UpcomingTestsNotice() {
    const { user } = useAuth();
    const [upcomingTests, setUpcomingTests] = useState<UpcomingTest[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchUpcomingTests = async () => {
            if (!user) {
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            const { data, error } = await supabase
                .rpc('get_upcoming_tests', { p_user_id: user.id });

            if (error) {
                console.error("Error fetching upcoming tests:", error);
            } else {
                setUpcomingTests(data || []);
            }
            setIsLoading(false);
        };

        fetchUpcomingTests();
    }, [user]);

    const hasTestTomorrow = upcomingTests.some(test => isTomorrow(new Date(test.test_date)));

    if (isLoading || upcomingTests.length === 0) {
        return null; // Don't show anything if loading or no tests
    }

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {hasTestTomorrow && (
                        <>
                            <span className="absolute top-1.5 right-1.5 flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                            </span>
                        </>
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
                          {upcomingTests.map((test) => {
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
                          })}
                      </div>
                    </ScrollArea>
                </div>
            </PopoverContent>
        </Popover>
    );
}
