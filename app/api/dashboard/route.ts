/**
 * Dashboard Analytics API
 *
 * GET /api/dashboard - Get dashboard statistics and analytics
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { startOfDay, endOfDay, subDays, subMonths, format, eachDayOfInterval, startOfWeek, endOfWeek, eachWeekOfInterval } from 'date-fns';

/**
 * GET /api/dashboard
 * Get comprehensive dashboard statistics
 */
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
    const today = new Date();
    const startOfToday = startOfDay(today);
    const endOfToday = endOfDay(today);
    const thirtyDaysAgo = subDays(today, 30);
    const sixtyDaysAgo = subDays(today, 60);

    // Fetch all stats in parallel
    const [
      // Patient stats
      totalPatients,
      activePatients,
      newPatientsThisMonth,
      newPatientsPrevMonth,

      // Appointment stats
      todayAppointments,
      upcomingAppointments,
      completedThisMonth,
      completedPrevMonth,
      cancelledThisMonth,

      // Consultation stats
      totalConsultations,
      consultationsThisMonth,
      consultationsPrevMonth,

      // Recent activity
      recentPatients,
      recentAppointments,

      // For trends
      dailyAppointments,
      weeklyConsultations,

      // Appointment status distribution
      appointmentStatusCounts,
    ] = await Promise.all([
      // Patient counts
      prisma.patient.count({
        where: { psychiatristId },
      }),
      prisma.patient.count({
        where: { psychiatristId, isActive: true },
      }),
      prisma.patient.count({
        where: {
          psychiatristId,
          createdAt: { gte: subMonths(today, 1) },
        },
      }),
      prisma.patient.count({
        where: {
          psychiatristId,
          createdAt: {
            gte: subMonths(today, 2),
            lt: subMonths(today, 1),
          },
        },
      }),

      // Appointment counts
      prisma.appointment.count({
        where: {
          psychiatristId,
          scheduledAt: {
            gte: startOfToday,
            lte: endOfToday,
          },
          status: { notIn: ['CANCELLED'] },
        },
      }),
      prisma.appointment.count({
        where: {
          psychiatristId,
          scheduledAt: { gt: today },
          status: { notIn: ['CANCELLED', 'COMPLETED'] },
        },
      }),
      prisma.appointment.count({
        where: {
          psychiatristId,
          status: 'COMPLETED',
          scheduledAt: { gte: subMonths(today, 1) },
        },
      }),
      prisma.appointment.count({
        where: {
          psychiatristId,
          status: 'COMPLETED',
          scheduledAt: {
            gte: subMonths(today, 2),
            lt: subMonths(today, 1),
          },
        },
      }),
      prisma.appointment.count({
        where: {
          psychiatristId,
          status: 'CANCELLED',
          cancelledAt: { gte: subMonths(today, 1) },
        },
      }),

      // Consultation counts
      prisma.consultation.count({
        where: { psychiatristId },
      }),
      prisma.consultation.count({
        where: {
          psychiatristId,
          createdAt: { gte: subMonths(today, 1) },
        },
      }),
      prisma.consultation.count({
        where: {
          psychiatristId,
          createdAt: {
            gte: subMonths(today, 2),
            lt: subMonths(today, 1),
          },
        },
      }),

      // Recent patients
      prisma.patient.findMany({
        where: { psychiatristId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          createdAt: true,
        },
      }),

      // Recent/upcoming appointments
      prisma.appointment.findMany({
        where: {
          psychiatristId,
          scheduledAt: { gte: startOfToday },
          status: { notIn: ['CANCELLED'] },
        },
        orderBy: { scheduledAt: 'asc' },
        take: 10,
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      }),

      // Daily appointments for last 30 days
      prisma.appointment.groupBy({
        by: ['scheduledAt'],
        where: {
          psychiatristId,
          scheduledAt: { gte: thirtyDaysAgo },
        },
        _count: { id: true },
      }),

      // Weekly consultations for last 8 weeks
      prisma.consultation.findMany({
        where: {
          psychiatristId,
          createdAt: { gte: subDays(today, 56) },
        },
        select: {
          id: true,
          status: true,
          createdAt: true,
        },
      }),

      // Appointment status distribution
      prisma.appointment.groupBy({
        by: ['status'],
        where: { psychiatristId },
        _count: { id: true },
      }),
    ]);

    // Calculate trends
    const patientGrowth = newPatientsPrevMonth > 0
      ? Math.round(((newPatientsThisMonth - newPatientsPrevMonth) / newPatientsPrevMonth) * 100)
      : newPatientsThisMonth > 0 ? 100 : 0;

    const consultationGrowth = consultationsPrevMonth > 0
      ? Math.round(((consultationsThisMonth - consultationsPrevMonth) / consultationsPrevMonth) * 100)
      : consultationsThisMonth > 0 ? 100 : 0;

    const appointmentGrowth = completedPrevMonth > 0
      ? Math.round(((completedThisMonth - completedPrevMonth) / completedPrevMonth) * 100)
      : completedThisMonth > 0 ? 100 : 0;

    // Process daily data for chart
    const dateRange = eachDayOfInterval({ start: thirtyDaysAgo, end: today });
    const appointmentsByDay = dateRange.map((date) => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const count = dailyAppointments.filter(
        (a) => format(new Date(a.scheduledAt), 'yyyy-MM-dd') === dateStr
      ).reduce((sum, a) => sum + a._count.id, 0);
      return {
        date: format(date, 'MMM d'),
        appointments: count,
      };
    });

    // Process weekly consultation data
    const weekIntervals = eachWeekOfInterval({ start: subDays(today, 56), end: today });
    const consultationsByWeek = weekIntervals.map((weekStart) => {
      const weekEnd = endOfWeek(weekStart);
      const completed = weeklyConsultations.filter(
        (c) =>
          c.status === 'COMPLETED' &&
          new Date(c.createdAt) >= weekStart &&
          new Date(c.createdAt) <= weekEnd
      ).length;
      const total = weeklyConsultations.filter(
        (c) =>
          new Date(c.createdAt) >= weekStart &&
          new Date(c.createdAt) <= weekEnd
      ).length;
      return {
        week: format(weekStart, 'MMM d'),
        completed,
        total,
      };
    });

    // Process status distribution
    const statusDistribution = appointmentStatusCounts.map((s) => ({
      status: s.status,
      count: s._count.id,
    }));

    return NextResponse.json({
      // KPI Stats
      stats: {
        totalPatients,
        activePatients,
        newPatientsThisMonth,
        patientGrowth,
        todayAppointments,
        upcomingAppointments,
        completedThisMonth,
        appointmentGrowth,
        cancelledThisMonth,
        totalConsultations,
        consultationsThisMonth,
        consultationGrowth,
      },

      // Charts data
      charts: {
        appointmentsByDay,
        consultationsByWeek,
        statusDistribution,
      },

      // Recent activity
      recentPatients,
      recentAppointments: recentAppointments.map((apt) => ({
        id: apt.id,
        patientName: `${apt.patient.firstName} ${apt.patient.lastName}`,
        patientId: apt.patient.id,
        scheduledAt: apt.scheduledAt,
        duration: apt.duration,
        type: apt.type,
        status: apt.status,
        reasonForVisit: apt.reasonForVisit,
      })),
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
}
