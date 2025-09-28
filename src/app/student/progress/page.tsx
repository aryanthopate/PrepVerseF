
"use client";
import { DashboardLayout } from "@/components/dashboard-layout";
import { ProgressGrid } from "@/components/progress-grid";
import { useAuth } from "@/context/auth-context";
import { useProgressData, type ProgressData } from "@/hooks/use-progress-data";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProgressPage() {
  const { user } = useAuth();
  const { data, loading, error, setData, refetch } = useProgressData(user?.id);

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

  const handleDataChange = async () => {
    // Refetching data from the server to ensure it's up-to-date
    const refreshedData = await refetch();
    if (refreshedData) {
        // We need to explicitly update the local state with the newly fetched data
        setData(refreshedData as ProgressData);
    }
  };

  return (
    <DashboardLayout userRole="student">
      <ProgressGrid initialData={data} onDataChange={handleDataChange} />
    </DashboardLayout>
  );
}
