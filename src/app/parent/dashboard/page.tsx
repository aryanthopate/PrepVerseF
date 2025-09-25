import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { mockStudentData } from '@/lib/mock-data';
import { Target, HelpCircle, BookOpenCheck, FileText, Lightbulb } from 'lucide-react';
import { PerformanceChart } from '@/components/student/dashboard/performance-chart';
import { RecentActivity } from '@/components/student/dashboard/recent-activity';

export default function DashboardPage() {
  const { questionsSolved, overallAccuracy, chaptersCompleted, testsTaken, testPerformance, recentActivity } = mockStudentData;

  return (
    <div>
      <PageHeader title="Student's Dashboard" description="A read-only view of your child's progress." />
      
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
            <CardDescription>Student's accuracy trend over recent tests.</CardDescription>
          </CardHeader>
          <CardContent>
            <PerformanceChart data={testPerformance} />
          </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Lightbulb className="text-primary"/>
                    <CardTitle>AI-Powered Insights</CardTitle>
                </div>
                <CardDescription>Personalized advice shown to the student.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="text-center text-muted-foreground p-8">
                    AI insights are visible on the student's dashboard.
                </div>
            </CardContent>
        </Card>
      </div>

       <div className="mt-6">
          <Card>
              <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>A log of the student's most recent study sessions.</CardDescription>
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
