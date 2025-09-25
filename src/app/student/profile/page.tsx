"use client";
import { DashboardLayout } from "@/components/dashboard-layout";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function ProfilePage() {
    const { user } = useAuth();
  return (
    <DashboardLayout userRole="student">
      <div className="grid gap-4">
        <Card>
            <CardHeader>
                <CardTitle>Your Profile</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
                <Avatar className="h-20 w-20">
                    <AvatarImage src={user?.photoURL || undefined} alt={user?.name || 'User'}/>
                    <AvatarFallback>{user?.name?.[0]}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="text-lg font-semibold">{user?.name}</p>
                    <p className="text-muted-foreground">{user?.email}</p>
                    <p className="text-sm text-muted-foreground capitalize">{user?.role}</p>
                </div>
            </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
