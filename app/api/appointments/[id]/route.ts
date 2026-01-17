/**
 * Appointment Detail API
 *
 * GET /api/appointments/[id] - Get appointment details
 * PATCH /api/appointments/[id] - Update appointment
 * DELETE /api/appointments/[id] - Cancel appointment
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { updateAppointmentSchema, cancelAppointmentSchema } from '@/lib/validations/appointment';
import { ZodError } from 'zod';

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/appointments/[id]
 * Get appointment details
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    const { id } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const appointment = await prisma.appointment.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
      include: {
        patient: true,
        consultation: {
          include: {
            transcript: true,
            summary: true,
            checklist: {
              include: {
                template: true,
              },
            },
          },
        },
      },
    });

    if (!appointment) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
    }

    return NextResponse.json(appointment);
  } catch (error) {
    console.error('Error fetching appointment:', error);
    return NextResponse.json(
      { error: 'Failed to fetch appointment' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/appointments/[id]
 * Update appointment details
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    const { id } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check if appointment exists and belongs to this psychiatrist
    const existingAppointment = await prisma.appointment.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
    });

    if (!existingAppointment) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
    }

    const body = await request.json();
    const validatedData = updateAppointmentSchema.parse(body);

    // If rescheduling, check for conflicts
    if (validatedData.scheduledAt) {
      const conflictingAppointment = await prisma.appointment.findFirst({
        where: {
          psychiatristId: session.user.id,
          scheduledAt: validatedData.scheduledAt,
          id: { not: id },
          status: {
            notIn: ['CANCELLED', 'COMPLETED', 'NO_SHOW'],
          },
        },
      });

      if (conflictingAppointment) {
        return NextResponse.json(
          { error: 'There is already an appointment scheduled at this time' },
          { status: 409 }
        );
      }
    }

    // Update appointment
    const appointment = await prisma.appointment.update({
      where: { id },
      data: validatedData,
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
          },
        },
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'UPDATE',
        entityType: 'Appointment',
        entityId: appointment.id,
        changes: validatedData,
      },
    });

    return NextResponse.json(appointment);
  } catch (error) {
    console.error('Error updating appointment:', error);

    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: error.errors.map((e) => ({
            field: e.path.join('.'),
            message: e.message,
          })),
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update appointment' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/appointments/[id]
 * Cancel appointment
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    const { id } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check if appointment exists and belongs to this psychiatrist
    const existingAppointment = await prisma.appointment.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
    });

    if (!existingAppointment) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
    }

    // Get cancel reason from body if provided
    let cancelReason: string | undefined;
    try {
      const body = await request.json();
      const validatedData = cancelAppointmentSchema.parse(body);
      cancelReason = validatedData.cancelReason;
    } catch {
      // No body or invalid body - that's okay, cancel reason is optional
    }

    // Cancel appointment
    await prisma.appointment.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelReason,
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'UPDATE',
        entityType: 'Appointment',
        entityId: id,
        changes: {
          status: 'CANCELLED',
          cancelReason,
        },
      },
    });

    return NextResponse.json({ message: 'Appointment cancelled successfully' });
  } catch (error) {
    console.error('Error cancelling appointment:', error);
    return NextResponse.json(
      { error: 'Failed to cancel appointment' },
      { status: 500 }
    );
  }
}
