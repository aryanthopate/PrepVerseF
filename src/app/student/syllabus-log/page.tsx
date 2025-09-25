"use client";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function SyllabusLogPage() {
  return (
    <DashboardLayout userRole="student">
      <div className="grid gap-6">
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Syllabus Log</CardTitle>
                    <CardDescription>Keep a daily log of the topics you've completed.</CardDescription>
                </div>
                <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Log Entry
                </Button>
            </CardHeader>
            <CardContent>
                <div className="text-center text-muted-foreground py-16">
                    <p>No entries logged yet.</p>
                    <p>Click "Log Entry" to add what you studied today.</p>
                </div>
            </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
