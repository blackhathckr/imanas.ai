/**
 * Patient Detail API
 *
 * GET /api/patients/[id] - Get patient details
 * PATCH /api/patients/[id] - Update patient
 * DELETE /api/patients/[id] - Soft delete patient
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { updatePatientSchema } from '@/lib/validations/patient';
import { ZodError } from 'zod';

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/patients/[id]
 * Get patient details with consultation history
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

    const patient = await prisma.patient.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
      include: {
        appointments: {
          orderBy: { scheduledAt: 'desc' },
          take: 10,
        },
        consultations: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            summary: {
              select: {
                id: true,
                chiefComplaint: true,
                summary: true,
                keywords: true,
                diagnosis: true,
                generatedAt: true,
              },
            },
            checklist: {
              select: {
                id: true,
                score: true,
                completedAt: true,
              },
            },
          },
        },
        _count: {
          select: {
            appointments: true,
            consultations: true,
          },
        },
      },
    });

    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    return NextResponse.json(patient);
  } catch (error) {
    console.error('Error fetching patient:', error);
    return NextResponse.json(
      { error: 'Failed to fetch patient' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/patients/[id]
 * Update patient details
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

    // Check if patient exists and belongs to this psychiatrist
    const existingPatient = await prisma.patient.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
    });

    if (!existingPatient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    const body = await request.json();
    const validatedData = updatePatientSchema.parse(body);

    // Update patient
    const patient = await prisma.patient.update({
      where: { id },
      data: {
        ...validatedData,
        email: validatedData.email || null,
        emergencyPhone: validatedData.emergencyPhone || null,
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'UPDATE',
        entityType: 'Patient',
        entityId: patient.id,
        changes: validatedData,
      },
    });

    return NextResponse.json(patient);
  } catch (error) {
    console.error('Error updating patient:', error);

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
      { error: 'Failed to update patient' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/patients/[id]
 * Soft delete patient (set isActive to false)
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

    // Check if patient exists and belongs to this psychiatrist
    const existingPatient = await prisma.patient.findFirst({
      where: {
        id,
        psychiatristId: session.user.id,
      },
    });

    if (!existingPatient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    // Soft delete - set isActive to false
    await prisma.patient.update({
      where: { id },
      data: { isActive: false },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'DELETE',
        entityType: 'Patient',
        entityId: id,
        changes: { isActive: false },
      },
    });

    return NextResponse.json({ message: 'Patient deleted successfully' });
  } catch (error) {
    console.error('Error deleting patient:', error);
    return NextResponse.json(
      { error: 'Failed to delete patient' },
      { status: 500 }
    );
  }
}
