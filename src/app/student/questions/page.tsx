"use client";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function QuestionsPage() {
  return (
    <DashboardLayout userRole="student">
       <div className="grid gap-4">
        <div className="flex justify-between items-center">
            <h1 className="text-2xl font-semibold">Daily Question Log</h1>
            <Button>Log New Entry</Button>
        </div>
         <Card>
            <CardHeader>
                <CardTitle>Log your daily progress</CardTitle>
                <CardDescription>Track the number of questions you attempt each day to see your consistency.</CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground text-center">Your question log will appear here.</p>
            </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
