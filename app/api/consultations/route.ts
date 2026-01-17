/**
 * Consultations API
 *
 * GET /api/consultations - List all consultations for the psychiatrist
 * POST /api/consultations - Create a new consultation
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { z } from 'zod';
import { ZodError } from 'zod';
import { Prisma, ConsultationStatus, ConsultationMode } from '@prisma/client';

// ============================================================================
// Schemas
// ============================================================================

const createConsultationSchema = z.object({
  patientId: z.string().cuid('Invalid patient ID'),
  appointmentId: z.string().cuid('Invalid appointment ID').optional(),
  notes: z.string().max(10000).optional(),
  mode: z.nativeEnum(ConsultationMode).optional().default('IN_PERSON'),
});

const consultationQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(10),
  patientId: z.string().cuid().optional(),
  status: z.nativeEnum(ConsultationStatus).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'status']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

// ============================================================================
// GET /api/consultations
// ============================================================================

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const query = consultationQuerySchema.parse(searchParams);

    const where: Prisma.ConsultationWhereInput = {
      psychiatristId: session.user.id,
    };

    if (query.patientId) {
      where.patientId = query.patientId;
    }

    if (query.status) {
      where.status = query.status;
    }

    const [consultations, total] = await Promise.all([
      prisma.consultation.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
            },
          },
          appointment: {
            select: {
              id: true,
              scheduledAt: true,
              type: true,
            },
          },
          summary: {
            select: {
              id: true,
              chiefComplaint: true,
              diagnosis: true,
            },
          },
          transcript: {
            select: {
              id: true,
              status: true,
            },
          },
        },
      }),
      prisma.consultation.count({ where }),
    ]);

    return NextResponse.json({
      consultations,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    });
  } catch (error) {
    console.error('Error fetching consultations:', error);

    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: 'Invalid query parameters', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to fetch consultations' },
      { status: 500 }
    );
  }
}

// ============================================================================
// POST /api/consultations
// ============================================================================

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PSYCHIATRIST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = createConsultationSchema.parse(body);

    // Verify patient belongs to this psychiatrist
    const patient = await prisma.patient.findFirst({
      where: {
        id: validatedData.patientId,
        psychiatristId: session.user.id,
      },
    });

    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    // If appointment ID provided, verify it
    if (validatedData.appointmentId) {
      const appointment = await prisma.appointment.findFirst({
        where: {
          id: validatedData.appointmentId,
          psychiatristId: session.user.id,
          patientId: validatedData.patientId,
        },
      });

      if (!appointment) {
        return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
      }

      // Check if consultation already exists for this appointment
      const existingConsultation = await prisma.consultation.findFirst({
        where: { appointmentId: validatedData.appointmentId },
      });

      if (existingConsultation) {
        return NextResponse.json(
          { error: 'Consultation already exists for this appointment' },
          { status: 409 }
        );
      }
    }

    // Create consultation
    const consultation = await prisma.consultation.create({
      data: {
        patientId: validatedData.patientId,
        psychiatristId: session.user.id,
        appointmentId: validatedData.appointmentId,
        notes: validatedData.notes,
        mode: validatedData.mode,
        status: 'IN_PROGRESS',
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    // Update appointment status if linked
    if (validatedData.appointmentId) {
      await prisma.appointment.update({
        where: { id: validatedData.appointmentId },
        data: { status: 'IN_PROGRESS' },
      });
    }

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        entityType: 'Consultation',
        entityId: consultation.id,
        changes: {
          patientId: consultation.patientId,
          appointmentId: consultation.appointmentId,
        },
      },
    });

    return NextResponse.json(consultation, { status: 201 });
  } catch (error) {
    console.error('Error creating consultation:', error);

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
      { error: 'Failed to create consultation' },
      { status: 500 }
    );
  }
}
