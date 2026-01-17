'use client';

/**
 * DashboardTrendChart
 *
 * Client component that fetches and displays practice trends.
 */

import { useState, useEffect } from 'react';
import { PracticeTrendChart, PracticeTrendChartSkeleton } from './practice-trend-chart';

interface TrendDataPoint {
  period: string;
  patients: number;
  appointments: number;
  consultations: number;
  revenue: number;
}

export function DashboardTrendChart() {
  const [data, setData] = useState<TrendDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d' | '12m'>('30d');

  useEffect(() => {
    async function fetchTrends() {
      setLoading(true);
      try {
        const response = await fetch(`/api/dashboard/trends?range=${timeRange}`);
        if (response.ok) {
          const result = await response.json();
          setData(result.trends || []);
        }
      } catch (error) {
        console.error('Failed to fetch trends:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchTrends();
  }, [timeRange]);

  if (loading) {
    return <PracticeTrendChartSkeleton />;
  }

  return (
    <PracticeTrendChart
      data={data}
      title="Practice Trends"
      description="Track your practice metrics over time"
      showRevenue
      timeRange={timeRange}
      onTimeRangeChange={setTimeRange}
    />
  );
}
