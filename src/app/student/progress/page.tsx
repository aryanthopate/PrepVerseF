
"use client";
import { DashboardLayout } from "@/components/dashboard-layout";
import { ProgressGrid } from "@/components/progress-grid";
import { useAuth } from "@/context/auth-context";
import { useProgressData } from "@/hooks/use-progress-data";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect } from "react";

export default function ProgressPage() {
  const { user } = useAuth();
  const { data, loading, error, refetch, setData } = useProgressData(user?.id);

  useEffect(() => {
    if (user?.id) {
      refetch();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if (loading) {
    return (
      <DashboardLayout userRole="student">
        <div className="space-y-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </DashboardLayout>
    );
  }
  
  if (error) {
     return (
      <DashboardLayout userRole="student">
        <div className="text-destructive">Error loading progress data: {error}</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="student">
      <ProgressGrid initialData={data} onDataChange={setData} />
    </DashboardLayout>
  );
}
