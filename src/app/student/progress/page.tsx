import { PageHeader } from "@/components/page-header";
import { ProgressGrid } from "@/components/student/progress/progress-grid";
import { mockStudentData } from "@/lib/mock-data";

export default function ProgressPage() {
    return (
        <div>
            <PageHeader
                title="Progress Grid"
                description="Track your chapter-wise completion status here."
            />
            <ProgressGrid 
                initialModules={mockStudentData.modules} 
                initialProgress={mockStudentData.progress} 
            />
        </div>
    );
}
