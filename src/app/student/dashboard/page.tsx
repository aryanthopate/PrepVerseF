"use client";
import { DashboardLayout } from "@/components/dashboard-layout";
import { useAuth } from "@/context/auth-context";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProgressGrid } from "@/components/progress-grid";

export default function StudentDashboard() {
  const { user } = useAuth();

  return (
    <DashboardLayout userRole="student">
      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Welcome, {user?.name}!</CardTitle>
            <CardDescription>
              Here is your academic performance overview.
            </CardDescription>
          </CardHeader>
        </Card>

        <ProgressGrid />
        
      </div>
    </DashboardLayout>
  );
}
