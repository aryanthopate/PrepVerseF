
"use client";

import React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ComposedChart,
  Scatter,
} from 'recharts';
import { format, parseISO } from 'date-fns';

interface ChartDataItem {
  date: string; // YYYY-MM-DD
  subjects: {
    [subjectName: string]: number;
  };
}

export interface ProgressOverTimeData {
  chartData: ChartDataItem[];
  subjectNames: string[];
}

interface ProgressOverTimeChartProps {
  data: ProgressOverTimeData | null;
}

const COLORS = [
  "hsl(var(--primary))",
  "#82ca9d",
  "#ffc658",
  "#ff8042",
  "#8884d8",
  "#d0ed57",
  "#a4de6c",
];

export function ProgressOverTimeChart({ data }: ProgressOverTimeChartProps) {
  if (!data || !data.chartData || data.chartData.length === 0) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Syllabus Progress Over Time</CardTitle>
                <CardDescription>Visualizing your completion rate for the current month.</CardDescription>
            </CardHeader>
            <CardContent className="h-[350px] flex items-center justify-center text-muted-foreground">
                <p>Not enough data to display the progress chart yet.</p>
            </CardContent>
        </Card>
    );
  }

  const { chartData, subjectNames } = data;
  
  const processedData = chartData.map(item => ({
      date: format(new Date(item.date), 'MMM dd'), // Use new Date() for robustness
      ...item.subjects
  }));

  const description = `Your syllabus completion percentage for ${format(new Date(), 'MMMM yyyy')}.`;
  const showLine = processedData.length > 1;

  return (
    <Card>
        <CardHeader>
            <CardTitle>Syllabus Progress Over Time</CardTitle>
            <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="h-[350px] w-full pr-6">
            <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                    data={processedData}
                    margin={{
                        top: 5,
                        right: 20,
                        left: -10,
                        bottom: 5,
                    }}
                >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis 
                        dataKey="date" 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                    />
                    <YAxis 
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        unit="%"
                        domain={[0, 100]}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: 'hsl(var(--background))',
                            border: '1px solid hsl(var(--border))'
                        }}
                        formatter={(value: number) => [`${value.toFixed(1)}%`, 'Complete']}
                    />
                    <Legend wrapperStyle={{fontSize: "0.8rem"}} />
                    {(subjectNames || []).map((subject, index) => (
                        showLine ? (
                            <Line 
                                key={subject}
                                type="monotone" 
                                dataKey={subject} 
                                stroke={COLORS[index % COLORS.length]} 
                                strokeWidth={2}
                                dot={false}
                            />
                        ) : (
                             <Scatter
                                key={subject}
                                dataKey={subject}
                                fill={COLORS[index % COLORS.length]}
                            />
                        )
                    ))}
                </ComposedChart>
            </ResponsiveContainer>
        </CardContent>
    </Card>
  );
}
