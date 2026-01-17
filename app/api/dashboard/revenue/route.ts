/**
 * Revenue Dashboard API
 *
 * GET /api/dashboard/revenue - Get revenue statistics and data
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import {
  startOfDay,
  endOfDay,
  startOfMonth,
  endOfMonth,
  startOfYear,
  subDays,
  subMonths,
  format,
  eachDayOfInterval,
  eachMonthOfInterval,
} from 'date-fns';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = request.nextUrl;
    const period = searchParams.get('period') || '30d';
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');

    const now = new Date();
    let startDate: Date;
    let endDate: Date = endOfDay(now);
    let previousStartDate: Date;
    let previousEndDate: Date;
    let groupBy: 'day' | 'month' = 'day';

    // Calculate date range
    if (startDateParam && endDateParam) {
      startDate = startOfDay(new Date(startDateParam));
      endDate = endOfDay(new Date(endDateParam));
      const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      previousStartDate = subDays(startDate, daysDiff);
      previousEndDate = subDays(endDate, daysDiff);
      groupBy = daysDiff > 60 ? 'month' : 'day';
    } else {
      switch (period) {
        case '7d':
          startDate = startOfDay(subDays(now, 7));
          previousStartDate = subDays(startDate, 7);
          previousEndDate = subDays(endDate, 7);
          break;
        case '30d':
          startDate = startOfDay(subDays(now, 30));
          previousStartDate = subDays(startDate, 30);
          previousEndDate = subDays(endDate, 30);
          break;
        case '90d':
          startDate = startOfDay(subDays(now, 90));
          previousStartDate = subDays(startDate, 90);
          previousEndDate = subDays(endDate, 90);
          groupBy = 'month';
          break;
        case 'year':
          startDate = startOfYear(now);
          previousStartDate = startOfYear(subMonths(now, 12));
          previousEndDate = endOfDay(subMonths(now, 12));
          groupBy = 'month';
          break;
        case 'thisMonth':
          startDate = startOfMonth(now);
          previousStartDate = startOfMonth(subMonths(now, 1));
          previousEndDate = endOfMonth(subMonths(now, 1));
          break;
        default:
          startDate = startOfDay(subDays(now, 30));
          previousStartDate = subDays(startDate, 30);
          previousEndDate = subDays(endDate, 30);
      }
    }

    // Fetch data in parallel
    const [
      currentPeriodPayments,
      previousPeriodPayments,
      todayPayments,
      thisMonthPayments,
      pendingPayments,
      recentPayments,
    ] = await Promise.all([
      // Current period payments
      prisma.payment.findMany({
        where: {
          appointment: { psychiatristId: session.user.id },
          status: 'PAID',
          paidAt: { gte: startDate, lte: endDate },
        },
        select: {
          amount: true,
          paidAt: true,
          appointment: {
            select: {
              patient: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      }),

      // Previous period payments (for comparison)
      prisma.payment.aggregate({
        where: {
          appointment: { psychiatristId: session.user.id },
          status: 'PAID',
          paidAt: { gte: previousStartDate, lte: previousEndDate },
        },
        _sum: { amount: true },
        _count: true,
      }),

      // Today's revenue
      prisma.payment.aggregate({
        where: {
          appointment: { psychiatristId: session.user.id },
          status: 'PAID',
          paidAt: { gte: startOfDay(now), lte: endOfDay(now) },
        },
        _sum: { amount: true },
        _count: true,
      }),

      // This month's revenue
      prisma.payment.aggregate({
        where: {
          appointment: { psychiatristId: session.user.id },
          status: 'PAID',
          paidAt: { gte: startOfMonth(now), lte: endOfMonth(now) },
        },
        _sum: { amount: true },
        _count: true,
      }),

      // Pending payments
      prisma.payment.aggregate({
        where: {
          appointment: { psychiatristId: session.user.id },
          status: 'PENDING',
        },
        _sum: { amount: true },
        _count: true,
      }),

      // Recent payments for table
      prisma.payment.findMany({
        where: {
          appointment: { psychiatristId: session.user.id },
          status: 'PAID',
        },
        include: {
          appointment: {
            select: {
              scheduledAt: true,
              type: true,
              patient: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
        },
        orderBy: { paidAt: 'desc' },
        take: 20,
      }),
    ]);

    // Calculate totals
    const currentTotal = currentPeriodPayments.reduce(
      (sum, p) => sum + Number(p.amount),
      0
    );
    const previousTotal = Number(previousPeriodPayments._sum.amount || 0);
    const todayTotal = Number(todayPayments._sum.amount || 0);
    const thisMonthTotal = Number(thisMonthPayments._sum.amount || 0);
    const pendingTotal = Number(pendingPayments._sum.amount || 0);

    // Calculate percentage change
    const percentageChange = previousTotal > 0
      ? ((currentTotal - previousTotal) / previousTotal) * 100
      : currentTotal > 0 ? 100 : 0;

    // Group data by date for chart
    let chartData: { date: string; revenue: number; count: number }[] = [];

    if (groupBy === 'day') {
      const dateRange = eachDayOfInterval({ start: startDate, end: endDate });
      chartData = dateRange.map((date) => {
        const dayPayments = currentPeriodPayments.filter(
          (p) =>
            p.paidAt &&
            format(new Date(p.paidAt), 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
        );
        return {
          date: format(date, 'MMM d'),
          revenue: dayPayments.reduce((sum, p) => sum + Number(p.amount), 0),
          count: dayPayments.length,
        };
      });
    } else {
      const monthRange = eachMonthOfInterval({ start: startDate, end: endDate });
      chartData = monthRange.map((month) => {
        const monthPayments = currentPeriodPayments.filter(
          (p) =>
            p.paidAt &&
            format(new Date(p.paidAt), 'yyyy-MM') === format(month, 'yyyy-MM')
        );
        return {
          date: format(month, 'MMM yyyy'),
          revenue: monthPayments.reduce((sum, p) => sum + Number(p.amount), 0),
          count: monthPayments.length,
        };
      });
    }

    // Format recent payments for table
    const tableData = recentPayments.map((payment) => ({
      id: payment.id,
      patientName: `${payment.appointment.patient.firstName} ${payment.appointment.patient.lastName}`,
      patientEmail: payment.appointment.patient.email,
      amount: Number(payment.amount),
      currency: payment.currency,
      method: payment.method,
      appointmentDate: payment.appointment.scheduledAt,
      appointmentType: payment.appointment.type,
      paidAt: payment.paidAt,
    }));

    return NextResponse.json({
      stats: {
        currentPeriod: {
          total: currentTotal,
          count: currentPeriodPayments.length,
          percentageChange: Math.round(percentageChange * 10) / 10,
        },
        today: {
          total: todayTotal,
          count: todayPayments._count,
        },
        thisMonth: {
          total: thisMonthTotal,
          count: thisMonthPayments._count,
        },
        pending: {
          total: pendingTotal,
          count: pendingPayments._count,
        },
      },
      chartData,
      tableData,
      period: {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
        groupBy,
      },
    });
  } catch (error) {
    console.error('Error fetching revenue data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch revenue data' },
      { status: 500 }
    );
  }
}
