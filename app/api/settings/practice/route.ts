/**
 * Practice Settings API
 *
 * GET /api/settings/practice - Get practice settings
 * PUT /api/settings/practice - Update practice settings
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { z } from 'zod';

// ============================================================================
// Validation Schema
// ============================================================================

const dayScheduleSchema = z.object({
  enabled: z.boolean(),
  start: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  end: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
});

const workingHoursSchema = z.object({
  monday: dayScheduleSchema,
  tuesday: dayScheduleSchema,
  wednesday: dayScheduleSchema,
  thursday: dayScheduleSchema,
  friday: dayScheduleSchema,
  saturday: dayScheduleSchema,
  sunday: dayScheduleSchema,
});

const practiceSettingsSchema = z.object({
  slotDuration: z.number().min(15).max(120),
  bufferTime: z.number().min(0).max(60),
  consultationFee: z.number().min(0).nullable(),
  isAcceptingNew: z.boolean(),
  workingHours: workingHoursSchema,
});

// ============================================================================
// GET /api/settings/practice
// ============================================================================

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const profile = await prisma.psychiatristProfile.findUnique({
      where: { userId: session.user.id },
      select: {
        slotDuration: true,
        bufferTime: true,
        consultationFee: true,
        isAcceptingNew: true,
        workingHours: true,
      },
    });

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    return NextResponse.json({
      slotDuration: profile.slotDuration,
      bufferTime: profile.bufferTime,
      consultationFee: profile.consultationFee ? Number(profile.consultationFee) : null,
      isAcceptingNew: profile.isAcceptingNew,
      workingHours: profile.workingHours,
    });
  } catch (error) {
    console.error('Error fetching practice settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch practice settings' },
      { status: 500 }
    );
  }
}

// ============================================================================
// PUT /api/settings/practice
// ============================================================================

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = practiceSettingsSchema.parse(body);

    // Validate working hours - end time must be after start time
    for (const [day, schedule] of Object.entries(validatedData.workingHours)) {
      if (schedule.enabled) {
        const startMinutes =
          parseInt(schedule.start.split(':')[0]) * 60 +
          parseInt(schedule.start.split(':')[1]);
        const endMinutes =
          parseInt(schedule.end.split(':')[0]) * 60 +
          parseInt(schedule.end.split(':')[1]);

        if (endMinutes <= startMinutes) {
          return NextResponse.json(
            { error: `Invalid hours for ${day}: end time must be after start time` },
            { status: 400 }
          );
        }
      }
    }

    const profile = await prisma.psychiatristProfile.update({
      where: { userId: session.user.id },
      data: {
        slotDuration: validatedData.slotDuration,
        bufferTime: validatedData.bufferTime,
        consultationFee: validatedData.consultationFee,
        isAcceptingNew: validatedData.isAcceptingNew,
        workingHours: validatedData.workingHours,
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'UPDATE',
        entityType: 'PsychiatristProfile',
        entityId: profile.id,
        changes: {
          type: 'practice_settings_updated',
          slotDuration: validatedData.slotDuration,
          bufferTime: validatedData.bufferTime,
          consultationFee: validatedData.consultationFee,
          isAcceptingNew: validatedData.isAcceptingNew,
        },
      },
    });

    return NextResponse.json({
      message: 'Practice settings updated successfully',
      slotDuration: profile.slotDuration,
      bufferTime: profile.bufferTime,
      consultationFee: profile.consultationFee ? Number(profile.consultationFee) : null,
      isAcceptingNew: profile.isAcceptingNew,
      workingHours: profile.workingHours,
    });
  } catch (error) {
    console.error('Error updating practice settings:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update practice settings' },
      { status: 500 }
    );
  }
}
