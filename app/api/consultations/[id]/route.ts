/**
 * Consultation Detail API
 *
 * GET /api/consultations/[id] - Get consultation details
 * PATCH /api/consultations/[id] - Update consultation
 * DELETE /api/consultations/[id] - Delete consultation
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { z } from 'zod';
import { ZodError } from 'zod';
import { ConsultationStatus } from '@prisma/client';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// ============================================================================
// Schemas
// ============================================================================

const updateConsultationSchema = z.object({
  status: z.nativeEnum(ConsultationStatus).optional(),
  notes: z.string().max(10000).optional(),
  audioUrl: z.string().url().optional(),
  audioDuration: z.number().int().positive().optional(),
});

// ============================================================================
// GET /api/consultations/[id]
// ============================================================================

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

    const consultation = await prisma.consultation.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
      include: {
        patient: true,
        appointment: true,
        transcript: true,
        summary: true,
        checklist: {
          include: {
            template: true,
          },
        },
      },
    });

    if (!consultation) {
      return NextResponse.json({ error: 'Consultation not found' }, { status: 404 });
    }

    return NextResponse.json(consultation);
  } catch (error) {
    console.error('Error fetching consultation:', error);
    return NextResponse.json(
      { error: 'Failed to fetch consultation' },
      { status: 500 }
    );
  }
}

// ============================================================================
// PATCH /api/consultations/[id]
// ============================================================================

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

    const existingConsultation = await prisma.consultation.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
    });

    if (!existingConsultation) {
      return NextResponse.json({ error: 'Consultation not found' }, { status: 404 });
    }

    const body = await request.json();
    const validatedData = updateConsultationSchema.parse(body);

    // Update consultation
    const consultation = await prisma.consultation.update({
      where: { id },
      data: validatedData,
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        appointment: {
          select: {
            id: true,
            scheduledAt: true,
          },
        },
      },
    });

    // If status changed to COMPLETED, update appointment too
    if (validatedData.status === 'COMPLETED' && existingConsultation.appointmentId) {
      await prisma.appointment.update({
        where: { id: existingConsultation.appointmentId },
        data: { status: 'COMPLETED' },
      });
    }

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'UPDATE',
        entityType: 'Consultation',
        entityId: consultation.id,
        changes: validatedData,
      },
    });

    return NextResponse.json(consultation);
  } catch (error) {
    console.error('Error updating consultation:', error);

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
      { error: 'Failed to update consultation' },
      { status: 500 }
    );
  }
}

// ============================================================================
// DELETE /api/consultations/[id]
// ============================================================================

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

    const existingConsultation = await prisma.consultation.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
    });

    if (!existingConsultation) {
      return NextResponse.json({ error: 'Consultation not found' }, { status: 404 });
    }

    // Delete consultation and related records
    await prisma.$transaction([
      // Delete summary if exists
      prisma.consultationSummary.deleteMany({
        where: { consultationId: id },
      }),
      // Delete transcript if exists
      prisma.transcript.deleteMany({
        where: { consultationId: id },
      }),
      // Delete checklists
      prisma.evaluationChecklist.deleteMany({
        where: { consultationId: id },
      }),
      // Delete consultation
      prisma.consultation.delete({
        where: { id },
      }),
    ]);

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'DELETE',
        entityType: 'Consultation',
        entityId: id,
        changes: { deleted: true },
      },
    });

    return NextResponse.json({ message: 'Consultation deleted successfully' });
  } catch (error) {
    console.error('Error deleting consultation:', error);
    return NextResponse.json(
      { error: 'Failed to delete consultation' },
      { status: 500 }
    );
  }
}
