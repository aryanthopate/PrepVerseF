"use client";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Mock data
const students = [
    { name: 'John Doe', overallScore: 88 },
];

export default function StudentsPage() {
  return (
    <DashboardLayout userRole="parent">
      <div className="grid gap-4">
        <h1 className="text-2xl font-semibold">Linked Students</h1>
        {students.map((student) => (
            <Card key={student.name}>
                <CardHeader>
                    <CardTitle>{student.name}</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>Overall Score: {student.overallScore}%</p>
                </CardContent>
            </Card>
        ))}
        {students.length === 0 && (
            <p className="text-muted-foreground">No students linked yet.</p>
        )}
      </div>
    </DashboardLayout>
  );
}
