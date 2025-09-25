import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileDown } from "lucide-react";

export default function ExportPage() {
    return (
        <div>
            <PageHeader
                title="Export Data"
                description="Download your progress and test data."
            />
            <Card className="mt-6">
                <CardHeader>
                    <CardTitle>Feature Coming Soon</CardTitle>
                    <CardDescription>
                        We're working on a feature to let you export your data.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col items-center justify-center text-center p-12">
                    <FileDown className="h-16 w-16 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">
                        Soon you'll be able to download your study logs and test results as CSV files.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
