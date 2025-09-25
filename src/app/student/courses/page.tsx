"use client";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const courses = [
    { name: 'Mathematics', teacher: 'Mr. Smith', progress: 80 },
    { name: 'Science', teacher: 'Ms. Jones', progress: 92 },
    { name: 'History', teacher: 'Mr. Davis', progress: 78 },
    { name: 'English', teacher: 'Ms. Taylor', progress: 88 },
    { name: 'Art', teacher: 'Mr. Brown', progress: 95 },
];

export default function CoursesPage() {
  return (
    <DashboardLayout userRole="student">
      <div className="grid gap-4">
        <h1 className="text-2xl font-semibold">Your Courses</h1>
        {courses.map((course) => (
            <Card key={course.name}>
                <CardHeader>
                    <CardTitle>{course.name}</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>Teacher: {course.teacher}</p>
                    <p>Progress: {course.progress}%</p>
                </CardContent>
            </Card>
        ))}
      </div>
    </DashboardLayout>
  );
}
