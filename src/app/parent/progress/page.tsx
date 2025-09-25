"use client";

import { PageHeader } from "@/components/page-header";
import { mockStudentData } from "@/lib/mock-data";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from '@/components/ui/card';

export default function ProgressPage() {
    const { modules, progress } = mockStudentData;

    return (
        <div>
            <PageHeader
                title="Student's Progress Grid"
                description="A read-only view of chapter-wise completion."
            />
            <Card>
                <CardContent className="pt-6">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="min-w-[200px]">Chapter</TableHead>
                                    {modules.map(module => (
                                        <TableHead key={module} className="text-center">{module}</TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {progress.map((item) => (
                                    <TableRow key={item.chapter}>
                                        <TableCell className="font-medium">{item.chapter}</TableCell>
                                        {modules.map(module => (
                                            <TableCell key={module} className="text-center">
                                                <Checkbox
                                                    checked={!!item[module]}
                                                    disabled
                                                    aria-label={`${item.chapter} ${module} status`}
                                                />
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
