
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
  Scatter,
} from 'recharts';
import { format } from 'date-fns';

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

const tickFormatter = (tick: string, index: number) => {
    if (index % 2 !== 0) return '';
    return format(new Date(tick), 'MMM dd');
}


export function ProgressOverTimeChart({ data }: ProgressOverTimeChartProps) {

  const processedData = (data?.chartData || []).map(item => ({
      date: item.date, // Keep original date for sorting/tooltips
      ...item.subjects
  }));
  
  if (!data || processedData.length === 0) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Syllabus Progress Over Time</CardTitle>
                <CardDescription>Your syllabus completion percentage over the last 30 days.</CardDescription>
            </CardHeader>
            <CardContent className="h-[350px] flex items-center justify-center text-muted-foreground">
                <p>Not enough data to display the progress chart yet.</p>
            </CardContent>
        </Card>
    );
  }

  const { subjectNames } = data;

  return (
    <Card>
        <CardHeader>
            <CardTitle>Syllabus Progress Over Time</CardTitle>
            <CardDescription>Your syllabus completion percentage over the last 30 days.</CardDescription>
        </CardHeader>
        <CardContent className="h-[350px] w-full pr-6">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart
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
                        tickFormatter={tickFormatter}
                        interval="preserveStartEnd"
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
                        labelFormatter={(label) => format(new Date(label), 'PPP')}
                    />
                    <Legend wrapperStyle={{fontSize: "0.8rem"}} />
                    {(subjectNames || []).map((subject, index) => (
                      <React.Fragment key={subject}>
                        <Line
                            type="monotone" 
                            dataKey={subject} 
                            stroke={COLORS[index % COLORS.length]} 
                            strokeWidth={processedData.length > 1 ? 2 : 0}
                            dot={false}
                            connectNulls
                        />
                        <Scatter dataKey={subject} fill={COLORS[index % COLORS.length]} />
                      </React.Fragment>
                    ))}
                </LineChart>
            </ResponsiveContainer>
        </CardContent>
    </Card>
  );
}
