import { PageHeader } from "@/components/page-header";
import { DailyLogs } from "@/components/student/log/daily-logs";
import { mockStudentData } from "@/lib/mock-data";

export default function LogPage() {
    return (
        <div>
            <PageHeader
                title="Daily Study Log"
                description="Keep a record of your daily study sessions."
            />
            <DailyLogs initialLogs={mockStudentData.dailyLogs} />
        </div>
    );
}
