/**
 * Token Usage API
 *
 * GET /api/settings/usage - Get token usage statistics
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import {
  startOfDay,
  endOfDay,
  subDays,
  subMonths,
  format,
  eachDayOfInterval,
} from 'date-fns';

// ============================================================================
// GET /api/settings/usage
// ============================================================================

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get period from query params
    const period = request.nextUrl.searchParams.get('period') || '30d';

    // Calculate date range
    const now = new Date();
    let startDate: Date;
    let previousStartDate: Date;
    let previousEndDate: Date;

    switch (period) {
      case '7d':
        startDate = subDays(now, 7);
        previousStartDate = subDays(now, 14);
        previousEndDate = subDays(now, 7);
        break;
      case '90d':
        startDate = subDays(now, 90);
        previousStartDate = subDays(now, 180);
        previousEndDate = subDays(now, 90);
        break;
      case 'year':
        startDate = subMonths(now, 12);
        previousStartDate = subMonths(now, 24);
        previousEndDate = subMonths(now, 12);
        break;
      default: // 30d
        startDate = subDays(now, 30);
        previousStartDate = subDays(now, 60);
        previousEndDate = subDays(now, 30);
    }

    // Fetch current period data
    const [currentUsage, previousUsage, byProvider, byOperation, dailyUsage] =
      await Promise.all([
        // Current period totals
        prisma.tokenUsage.aggregate({
          where: {
            psychiatristId: session.user.id,
            createdAt: { gte: startDate },
          },
          _sum: {
            inputTokens: true,
            outputTokens: true,
            totalTokens: true,
            cost: true,
          },
          _count: true,
        }),

        // Previous period totals (for comparison)
        prisma.tokenUsage.aggregate({
          where: {
            psychiatristId: session.user.id,
            createdAt: { gte: previousStartDate, lt: previousEndDate },
          },
          _sum: {
            totalTokens: true,
            cost: true,
          },
        }),

        // Usage by provider
        prisma.tokenUsage.groupBy({
          by: ['provider'],
          where: {
            psychiatristId: session.user.id,
            createdAt: { gte: startDate },
          },
          _sum: {
            totalTokens: true,
            cost: true,
          },
        }),

        // Usage by operation
        prisma.tokenUsage.groupBy({
          by: ['operation'],
          where: {
            psychiatristId: session.user.id,
            createdAt: { gte: startDate },
          },
          _sum: {
            totalTokens: true,
            cost: true,
          },
        }),

        // Daily usage
        prisma.tokenUsage.findMany({
          where: {
            psychiatristId: session.user.id,
            createdAt: { gte: startDate },
          },
          select: {
            createdAt: true,
            totalTokens: true,
            cost: true,
          },
        }),
      ]);

    // Calculate totals
    const totalTokens = currentUsage._sum.totalTokens || 0;
    const totalCost = Number(currentUsage._sum.cost || 0);
    const previousTokens = previousUsage._sum.totalTokens || 0;
    const previousCost = Number(previousUsage._sum.cost || 0);

    // Calculate comparison percentages
    const tokensChange = previousTokens > 0
      ? ((totalTokens - previousTokens) / previousTokens) * 100
      : totalTokens > 0 ? 100 : 0;

    const costChange = previousCost > 0
      ? ((totalCost - previousCost) / previousCost) * 100
      : totalCost > 0 ? 100 : 0;

    // Process provider data
    const byProviderData: Record<string, { tokens: number; cost: number }> = {};
    for (const p of byProvider) {
      byProviderData[p.provider] = {
        tokens: p._sum.totalTokens || 0,
        cost: Number(p._sum.cost || 0),
      };
    }

    // Process operation data
    const byOperationData: Record<string, { tokens: number; cost: number }> = {};
    for (const o of byOperation) {
      const operation = o.operation || 'other';
      byOperationData[operation] = {
        tokens: o._sum.totalTokens || 0,
        cost: Number(o._sum.cost || 0),
      };
    }

    // Process daily data
    const dateRange = eachDayOfInterval({ start: startDate, end: now });
    const byDayData = dateRange.map((date) => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const dayRecords = dailyUsage.filter(
        (u) => format(new Date(u.createdAt), 'yyyy-MM-dd') === dateStr
      );

      return {
        date: dateStr,
        tokens: dayRecords.reduce((sum, r) => sum + (r.totalTokens || 0), 0),
        cost: dayRecords.reduce((sum, r) => sum + Number(r.cost || 0), 0),
      };
    });

    return NextResponse.json({
      totalTokens,
      totalCost,
      byProvider: byProviderData,
      byOperation: byOperationData,
      byDay: byDayData,
      comparison: {
        tokensChange: Math.round(tokensChange * 10) / 10,
        costChange: Math.round(costChange * 10) / 10,
      },
    });
  } catch (error) {
    console.error('Error fetching usage:', error);
    return NextResponse.json(
      { error: 'Failed to fetch usage data' },
      { status: 500 }
    );
  }
}
