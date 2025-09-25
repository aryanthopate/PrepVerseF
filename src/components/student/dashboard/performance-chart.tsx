"use client"

import { Line, LineChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"
import {
  ChartContainer,
  ChartTooltipContent,
} from "@/components/ui/chart"

interface PerformanceChartProps {
  data: { name: string; accuracy: number }[];
}

export function PerformanceChart({ data }: PerformanceChartProps) {
  const chartConfig = {
    accuracy: {
      label: "Accuracy",
      color: "hsl(var(--primary))",
    },
  }

  return (
    <div className="h-[250px] w-full">
       <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
            <LineChart
            data={data}
            margin={{
                top: 5,
                right: 20,
                left: -10,
                bottom: 5,
            }}
            >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis unit="%" tickLine={false} axisLine={false} tickMargin={8}/>
            <Tooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dot" />}
            />
            <Line
                dataKey="accuracy"
                type="monotone"
                stroke="var(--color-accuracy)"
                strokeWidth={2}
                dot={true}
            />
            </LineChart>
        </ResponsiveContainer>
       </ChartContainer>
    </div>
  )
}
