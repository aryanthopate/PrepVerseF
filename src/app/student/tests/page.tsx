import { PageHeader } from "@/components/page-header";
import { TestAnalytics } from "@/components/student/tests/test-analytics";
import { mockStudentData } from "@/lib/mock-data";

export default function TestsPage() {
    return (
        <div>
            <PageHeader
                title="Test Analytics"
                description="Log your test results and track your performance."
            />
            <TestAnalytics 
                initialUpcomingTests={mockStudentData.upcomingTests}
                initialTestHistory={mockStudentData.testHistory}
            />
        </div>
    );
}
