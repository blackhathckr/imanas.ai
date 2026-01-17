/**
 * Patient Availability API
 *
 * GET /api/patient/availability - Get booked slots for a psychiatrist
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = request.nextUrl;
    const psychiatristId = searchParams.get('psychiatristId');
    const startDate = searchParams.get('start');
    const endDate = searchParams.get('end');

    if (!psychiatristId || !startDate || !endDate) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    // Get all booked appointments for this psychiatrist in the date range
    const bookedAppointments = await prisma.appointment.findMany({
      where: {
        psychiatristId,
        scheduledAt: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
        status: {
          in: ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'],
        },
      },
      select: {
        scheduledAt: true,
      },
    });

    return NextResponse.json({
      bookedSlots: bookedAppointments.map((apt) => apt.scheduledAt.toISOString()),
    });
  } catch (error) {
    console.error('Error fetching availability:', error);
    return NextResponse.json(
      { error: 'Failed to fetch availability' },
      { status: 500 }
    );
  }
}
