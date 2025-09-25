"use client";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// Mock data
const tests = [
    { name: 'JEE Main Mock Test 1', date: '2024-07-20', score: '180/300', accuracy: '60%' },
    { name: 'Advanced Physics Test', date: '2024-07-15', score: '75/120', accuracy: '62.5%' },
    { name: 'Organic Chemistry Quiz', date: '2024-07-10', score: '90/100', accuracy: '90%' },
];

export default function TestsPage() {
  return (
    <DashboardLayout userRole="student">
      <div className="grid gap-4">
        <div className="flex justify-between items-center">
            <h1 className="text-2xl font-semibold">Test Analysis</h1>
            <Button>Add New Test Result</Button>
        </div>
        {tests.map((test) => (
            <Card key={test.name}>
                <CardHeader>
                    <CardTitle>{test.name}</CardTitle>
                    <CardDescription>Date: {test.date}</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                    <div>
                        <p className="font-semibold">Score</p>
                        <p>{test.score}</p>
                    </div>
                    <div>
                        <p className="font-semibold">Accuracy</p>
                        <p>{test.accuracy}</p>
                    </div>
                </CardContent>
            </Card>
        ))}
        {tests.length === 0 && (
            <Card>
                <CardContent className="pt-6">
                    <p className="text-muted-foreground text-center">No test results added yet. Click "Add New Test Result" to start.</p>
                </CardContent>
            </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
