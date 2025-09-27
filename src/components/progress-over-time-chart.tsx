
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
import { format, eachDayOfInterval, startOfMonth, endOfMonth, isSameDay } from 'date-fns';
import { Card, CardContent } from './ui/card';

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

const tickFormatter = (tick: string) => {
    const dayOfMonth = parseInt(format(new Date(tick), 'd'), 10);
    // Show a tick every 2 days to prevent clutter, but always show the 1st
    if (dayOfMonth === 1 || dayOfMonth % 2 !== 0) {
        return format(new Date(tick), 'dd');
    }
    return '';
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


    const dataMap = new Map(dataForMonth.map(item => [item.date, item.subjects]));
    
    let lastSeenProgress: { [key: string]: number } = {};
    const allSubjectNames = data.subjectNames || [];
    allSubjectNames.forEach(name => {
      // Find the last known value before the start of the month
      const lastValueBeforeMonth = [...data.chartData]
          .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .find(d => new Date(d.date) < monthStart && d.subjects[name] !== undefined);
      lastSeenProgress[name] = lastValueBeforeMonth ? lastValueBeforeMonth.subjects[name] : 0;
    });

    const filledData = daysInMonth.map(day => {
        const dateStr = format(day, 'yyyy-MM-dd');
        
        const dayDataPoint = dataForMonth.find(d => isSameDay(new Date(d.date), day));
        
        if (dayDataPoint) {
            lastSeenProgress = { ...lastSeenProgress, ...dayDataPoint.subjects };
        }
        
        return {
            date: dateStr,
            ...lastSeenProgress
        };
    });

    return filledData.map(dayData => {
        const originalPoint = dataForMonth.find(d => d.date === dayData.date);
        if (originalPoint) {
            // Merge original subjects over the last seen progress to only show real data points
            const pointSubjects: { [key: string]: number | null } = {};
            allSubjectNames.forEach(name => {
                pointSubjects[name] = originalPoint.subjects[name] !== undefined ? originalPoint.subjects[name] : null;
            });
            return { ...dayData, ...pointSubjects};
        }
        // Return a version with nulls for non-data days, so scatter doesn't draw dots
        const nullSubjects: { [key: string]: null } = {};
        allSubjectNames.forEach(name => {
            nullSubjects[name] = null;
        });
        return { ...dayData, ...nullSubjects };
    });

  }, [data, selectedMonth]);
  
  const subjectNames = data?.subjectNames || [];
  
  const showLine = useMemo(() => {
    if (!data?.chartData) return false;
    const dataPointsInMonth = data.chartData.filter(d => {
        const itemDate = new Date(d.date);
        return itemDate >= startOfMonth(selectedMonth) && itemDate <= endOfMonth(selectedMonth);
    }).length;
    return dataPointsInMonth > 1;
  }, [data, selectedMonth]);

  const hasDataForMonth = useMemo(() => {
    if (!data?.chartData) return false;
    return data.chartData.some(d => {
      const itemDate = new Date(d.date);
      return itemDate >= startOfMonth(selectedMonth) && itemDate <= endOfMonth(selectedMonth);
    });
  }, [data, selectedMonth]);


  return (
    <div className="h-[350px] w-full pr-6">
       {!hasDataForMonth ? (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            No progress data available to display the chart for this month.
          </div>
        ) : (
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
                    formatter={(value: number, name: string) => value === null ? [null, null] : [`${value.toFixed(1)}%`, name]}
                    labelFormatter={(label) => format(new Date(label), 'PPP')}
                />
                <Legend wrapperStyle={{fontSize: "0.8rem"}} />
                {(subjectNames || []).map((subject, index) => (
                  <Line
                      key={subject}
                      type="monotone" 
                      dataKey={subject} 
                      stroke={COLORS[index % COLORS.length]} 
                      strokeWidth={showLine ? 2 : 0}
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
      )}
    </div>
  );
}
