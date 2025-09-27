
"use client";

import React, { useMemo } from 'react';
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
import { format, eachDayOfInterval, startOfMonth, endOfMonth } from 'date-fns';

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
  data: ProgressOverTime_TimeData | null;
  selectedMonth: Date;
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
    // Show a tick every 2 days to prevent clutter
    if (index % 2 !== 0) return '';
    return format(new Date(tick), 'dd');
}


export function ProgressOverTimeChart({ data, selectedMonth }: ProgressOverTimeChartProps) {

  const processedData = useMemo(() => {
    if (!data?.chartData) {
      return [];
    }

    const monthStart = startOfMonth(selectedMonth);
    const monthEnd = endOfMonth(selectedMonth);
    const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const dataForMonth = data.chartData.filter(item => {
        const itemDate = new Date(item.date);
        return itemDate >= monthStart && itemDate <= monthEnd;
    }).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());


    // Create a map of the data for quick lookups
    const dataMap = new Map(dataForMonth.map(item => [item.date, item.subjects]));
    
    // Create a full dataset for the month, filling in missing days
    let lastSeenProgress: { [key: string]: number } = {};
    const allSubjectNames = data.subjectNames || [];
    allSubjectNames.forEach(name => {
      lastSeenProgress[name] = 0;
    });

    return daysInMonth.map(day => {
        const dateStr = format(day, 'yyyy-MM-dd');
        
        // If data exists for this day, update lastSeenProgress
        if (dataMap.has(dateStr)) {
            lastSeenProgress = { ...lastSeenProgress, ...dataMap.get(dateStr) };
        }
        
        return {
            date: dateStr,
            ...lastSeenProgress
        };
    });

  }, [data, selectedMonth]);
  
  const subjectNames = data?.subjectNames || [];

  return (
    <div className="h-[350px] w-full pr-6">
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
                    formatter={(value: number, name: string) => [`${value.toFixed(1)}%`, name]}
                    labelFormatter={(label) => format(new Date(label), 'PPP')}
                />
                <Legend wrapperStyle={{fontSize: "0.8rem"}} />
                {(subjectNames || []).map((subject, index) => (
                  <Line
                      key={subject}
                      type="monotone" 
                      dataKey={subject} 
                      stroke={COLORS[index % COLORS.length]} 
                      strokeWidth={2}
                      dot={false}
                      connectNulls
                  />
                ))}
                {(subjectNames || []).map((subject, index) => (
                    <Scatter
                        key={`${subject}-scatter`}
                        dataKey={subject}
                        fill={COLORS[index % COLORS.length]}
                        shape={<circle r={4} />}
                    />
                ))}
            </LineChart>
        </ResponsiveContainer>
    </div>
  );
}
