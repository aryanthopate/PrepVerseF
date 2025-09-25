import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { mockStudentData } from '@/lib/mock-data';
import { Target, HelpCircle, BookOpenCheck, FileText, BarChart, Clock, Percent } from 'lucide-react';
import { PerformanceChart } from '@/components/student/dashboard/performance-chart';
import { RecentActivity } from '@/components/student/dashboard/recent-activity';
import { AiInsightsCard } from '@/components/student/dashboard/ai-insights-card';

export default function DashboardPage() {
  const { questionsSolved, overallAccuracy, chaptersCompleted, testsTaken, testPerformance, recentActivity } = mockStudentData;

  return (
    <div>
      <PageHeader title="Dashboard" description="Here's a summary of your progress." />
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<HelpCircle className="text-primary" />} title="Questions Solved" value={questionsSolved.toLocaleString()} />
        <StatCard icon={<Target className="text-primary" />} title="Overall Accuracy" value={`${overallAccuracy}%`} />
        <StatCard icon={<BookOpenCheck className="text-primary" />} title="Chapters Completed" value={chaptersCompleted.toLocaleString()} />
        <StatCard icon={<FileText className="text-primary" />} title="Tests Taken" value={testsTaken.toLocaleString()} />
      </div>

      <div className="grid gap-6 mt-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Test Performance</CardTitle>
            <CardDescription>Your accuracy trend over recent tests.</CardDescription>
          </CardHeader>
          <CardContent>
            <PerformanceChart data={testPerformance} />
          </CardContent>
        </Card>

        <AiInsightsCard studentData={mockStudentData} />
      </div>

       <div className="mt-6">
          <Card>
              <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>A log of your most recent study sessions.</CardDescription>
              </CardHeader>
              <CardContent>
                  <RecentActivity data={recentActivity} />
              </CardContent>
          </Card>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value }: { icon: React.ReactNode, title: string, value: string | number }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}
