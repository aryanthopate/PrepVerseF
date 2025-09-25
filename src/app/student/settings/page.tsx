import { PageHeader } from "@/components/page-header";
import { SettingsContent } from "@/components/student/settings/settings-content";

export default function SettingsPage() {
    return (
        <div>
            <PageHeader
                title="Settings"
                description="Manage your account and link with a parent."
            />
            <SettingsContent />
        </div>
    );
}
