'use client';

/**
 * PracticeTrendChart Component
 *
 * Multi-line chart showing practice trends over time:
 * - New patients
 * - Appointments
 * - Consultations
 * - Revenue (optional)
 */

import { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  TooltipProps,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ============================================================================
// Types
// ============================================================================

interface TrendDataPoint {
  period: string;
  patients: number;
  appointments: number;
  consultations: number;
  revenue?: number;
}

interface PracticeTrendChartProps {
  data: TrendDataPoint[];
  title?: string;
  description?: string;
  height?: number;
  showRevenue?: boolean;
  className?: string;
  timeRange?: '7d' | '30d' | '90d' | '12m';
  onTimeRangeChange?: (range: '7d' | '30d' | '90d' | '12m') => void;
}

// ============================================================================
// Chart Colors - Using distinct visible colors
// ============================================================================

const chartColors = {
  patients: '#8b5cf6',      // Purple
  appointments: '#10b981',  // Green
  consultations: '#f59e0b', // Amber
  revenue: '#3b82f6',       // Blue
};

// ============================================================================
// Custom Tooltip
// ============================================================================

function CustomTooltip({
  active,
  payload,
  label,
}: TooltipProps<number, string>) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border bg-card p-3 shadow-md">
        <p className="text-sm font-medium mb-2">{label}</p>
        {payload.map((entry, index) => (
          <p key={index} className="text-sm" style={{ color: entry.color }}>
            {entry.name}:{' '}
            <span className="font-medium">
              {entry.name === 'Revenue' && entry.value
                ? `₹${Number(entry.value).toLocaleString()}`
                : entry.value}
            </span>
          </p>
        ))}
      </div>
    );
  }
  return null;
}

// ============================================================================
// Component
// ============================================================================

export function PracticeTrendChart({
  data,
  title = 'Practice Trends',
  description = 'Overview of your practice metrics over time',
  height = 300,
  showRevenue = false,
  className,
  timeRange = '30d',
  onTimeRangeChange,
}: PracticeTrendChartProps) {
  // Calculate max value for Y axis
  const maxValue = useMemo(() => {
    let max = 0;
    data.forEach((point) => {
      if (point.patients > max) max = point.patients;
      if (point.appointments > max) max = point.appointments;
      if (point.consultations > max) max = point.consultations;
    });
    return Math.ceil(max * 1.1) || 10;
  }, [data]);

  // Calculate max revenue for secondary Y axis
  const maxRevenue = useMemo(() => {
    if (!showRevenue) return 0;
    let max = 0;
    data.forEach((point) => {
      if (point.revenue && point.revenue > max) max = point.revenue;
    });
    return Math.ceil(max * 1.1) || 10000;
  }, [data, showRevenue]);

  return (
    <Card className={cn('@container/card', className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {onTimeRangeChange && (
          <Select value={timeRange} onValueChange={(v) => onTimeRangeChange(v as '7d' | '30d' | '90d' | '12m')}>
            <SelectTrigger className="w-[120px] h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="12m">Last 12 months</SelectItem>
            </SelectContent>
          </Select>
        )}
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height={height}>
            <LineChart
              data={data}
              margin={{
                top: 10,
                right: showRevenue ? 60 : 10,
                left: 0,
                bottom: 0,
              }}
            >
              <CartesianGrid
                vertical={false}
                strokeDasharray="3 3"
                className="stroke-border/50"
              />
              <XAxis
                dataKey="period"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                domain={[0, maxValue]}
                width={40}
              />
              {showRevenue && (
                <YAxis
                  yAxisId="revenue"
                  orientation="right"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                  domain={[0, maxRevenue]}
                  tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                  width={50}
                />
              )}
              <Tooltip content={<CustomTooltip />} />
              <Legend
                verticalAlign="top"
                height={36}
                formatter={(value) => (
                  <span className="text-sm text-muted-foreground">{value}</span>
                )}
              />
              <Line
                type="monotone"
                dataKey="patients"
                name="New Patients"
                stroke={chartColors.patients}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="appointments"
                name="Appointments"
                stroke={chartColors.appointments}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="consultations"
                name="Consultations"
                stroke={chartColors.consultations}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
              {showRevenue && (
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  yAxisId="revenue"
                  stroke={chartColors.revenue}
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5, fill: chartColors.revenue }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex items-center justify-center" style={{ height }}>
            <p className="text-muted-foreground">No data available</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Skeleton
// ============================================================================

export function PracticeTrendChartSkeleton({
  height = 300,
  className,
}: {
  height?: number;
  className?: string;
}) {
  return (
    <Card className={cn('@container/card', className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="space-y-2">
          <div className="h-5 w-32 bg-muted animate-pulse rounded" />
          <div className="h-4 w-48 bg-muted animate-pulse rounded" />
        </div>
        <div className="h-8 w-[120px] bg-muted animate-pulse rounded" />
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <div
          className="w-full bg-muted animate-pulse rounded"
          style={{ height }}
        />
      </CardContent>
    </Card>
  );
}
