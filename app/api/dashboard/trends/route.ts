/**
 * Dashboard Trends API
 *
 * GET /api/dashboard/trends - Get trend data for charts
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import {
  subDays,
  subMonths,
  format,
  eachDayOfInterval,
  eachWeekOfInterval,
  eachMonthOfInterval,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
} from 'date-fns';

interface TrendDataPoint {
  period: string;
  patients: number;
  appointments: number;
  consultations: number;
  revenue: number;
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const psychiatristId = session.user.id;
    const { searchParams } = new URL(request.url);
    const range = searchParams.get('range') || '30d';

    const today = new Date();
    let startDate: Date;
    let intervals: Date[];
    let formatStr: string;
    let getIntervalEnd: (date: Date) => Date;

    // Determine date range and intervals based on range parameter
    switch (range) {
      case '7d':
        startDate = subDays(today, 7);
        intervals = eachDayOfInterval({ start: startDate, end: today });
        formatStr = 'EEE';
        getIntervalEnd = (date) => endOfDay(date);
        break;
      case '30d':
        startDate = subDays(today, 30);
        intervals = eachDayOfInterval({ start: startDate, end: today });
        formatStr = 'MMM d';
        getIntervalEnd = (date) => endOfDay(date);
        break;
      case '90d':
        startDate = subDays(today, 90);
        intervals = eachWeekOfInterval({ start: startDate, end: today });
        formatStr = 'MMM d';
        getIntervalEnd = (date) => endOfWeek(date);
        break;
      case '12m':
        startDate = subMonths(today, 12);
        intervals = eachMonthOfInterval({ start: startDate, end: today });
        formatStr = 'MMM yy';
        getIntervalEnd = (date) => endOfMonth(date);
        break;
      default:
        startDate = subDays(today, 30);
        intervals = eachDayOfInterval({ start: startDate, end: today });
        formatStr = 'MMM d';
        getIntervalEnd = (date) => endOfDay(date);
    }

    // Fetch all data within the range
    const [patients, appointments, consultations] = await Promise.all([
      prisma.patient.findMany({
        where: {
          psychiatristId,
          createdAt: { gte: startDate },
        },
        select: { createdAt: true },
      }),
      prisma.appointment.findMany({
        where: {
          psychiatristId,
          scheduledAt: { gte: startDate },
          status: { notIn: ['CANCELLED'] },
        },
        select: { scheduledAt: true, fee: true, status: true },
      }),
      prisma.consultation.findMany({
        where: {
          psychiatristId,
          createdAt: { gte: startDate },
        },
        select: { createdAt: true },
      }),
    ]);

    // Aggregate data by interval
    const trendData: TrendDataPoint[] = intervals.map((intervalStart) => {
      const intervalEnd = getIntervalEnd(intervalStart);
      const periodLabel = format(intervalStart, formatStr);

      // Count patients created in this interval
      const patientCount = patients.filter((p) => {
        const date = new Date(p.createdAt);
        return date >= intervalStart && date <= intervalEnd;
      }).length;

      // Count appointments in this interval
      const intervalAppointments = appointments.filter((a) => {
        const date = new Date(a.scheduledAt);
        return date >= intervalStart && date <= intervalEnd;
      });
      const appointmentCount = intervalAppointments.length;

      // Calculate revenue from completed appointments
      // Note: fee is Prisma Decimal, must convert to Number to sum properly
      const revenue = intervalAppointments
        .filter((a) => a.status === 'COMPLETED' && a.fee)
        .reduce((sum, a) => sum + Number(a.fee || 0), 0);

      // Count consultations in this interval
      const consultationCount = consultations.filter((c) => {
        const date = new Date(c.createdAt);
        return date >= intervalStart && date <= intervalEnd;
      }).length;

      return {
        period: periodLabel,
        patients: patientCount,
        appointments: appointmentCount,
        consultations: consultationCount,
        revenue,
      };
    });

    return NextResponse.json({ trends: trendData });
  } catch (error) {
    console.error('Error fetching trend data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch trend data' },
      { status: 500 }
    );
  }
}
