
"use client";

import { useFocusZone } from "@/context/focus-zone-context";
import { cn } from "@/lib/utils";
import { Timer, Pause, Play, Square } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "./ui/button";

export function FloatingFocusTimer() {
    const { time, isActive, isPaused, startTimer, pauseTimer, stopTimer, isSaving } = useFocusZone();
    const router = useRouter();

    if (!isActive) {
        return null;
    }

    const displayHours = Math.floor(time / 3600);
    const displayMinutes = Math.floor((time % 3600) / 60);
    const displaySeconds = time % 60;

    return (
        <div 
            className="fixed bottom-4 right-4 z-50 flex items-center gap-4 p-3 rounded-lg shadow-lg cursor-pointer bg-background border border-border"
            onClick={() => router.push('/student/focus-zone')}
        >
            <Timer className="h-6 w-6 text-primary" />
            <div className="font-mono text-xl font-bold tabular-nums">
                <span>{String(displayHours).padStart(2, '0')}</span>:
                <span>{String(displayMinutes).padStart(2, '0')}</span>:
                <span>{String(displaySeconds).padStart(2, '0')}</span>
            </div>
            <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={pauseTimer} disabled={isSaving}>
                    {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                </Button>
                 <Button variant="destructive" size="icon" className="h-8 w-8" onClick={() => stopTimer(false)} disabled={isSaving}>
                    <Square className="h-4 w-4" />
                </Button>
            </div>
        </div>
    );
}

    
