"use client";
import { DashboardLayout } from "@/components/dashboard-layout";
import { ProgressGrid } from "@/components/progress-grid";

export default function ProgressPage() {
  return (
    <DashboardLayout userRole="student">
      <ProgressGrid />
    </DashboardLayout>
  );
}
