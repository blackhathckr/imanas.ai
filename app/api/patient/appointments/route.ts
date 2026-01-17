/**
 * Patient Appointments API
 *
 * GET /api/patient/appointments - Get patient's appointments
 * POST /api/patient/appointments - Book a new appointment
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { z } from 'zod';

// ============================================================================
// Validation Schema
// ============================================================================

const bookAppointmentSchema = z.object({
  psychiatristId: z.string().min(1),
  scheduledAt: z.string().datetime(),
  type: z.enum(['IN_PERSON', 'TELEMEDICINE']),
  reasonForVisit: z.string().optional(),
  duration: z.number().default(30),
});

// ============================================================================
// GET /api/patient/appointments
// ============================================================================

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PATIENT') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get patient profile and record
    const patientProfile = await prisma.patientProfile.findUnique({
      where: { userId: session.user.id },
    });

    if (!patientProfile?.patientRecordId) {
      return NextResponse.json({ appointments: [] });
    }

    const { searchParams } = request.nextUrl;
    const status = searchParams.get('status');
    const upcoming = searchParams.get('upcoming') === 'true';

    const appointments = await prisma.appointment.findMany({
      where: {
        patientId: patientProfile.patientRecordId,
        ...(status && { status: status as any }),
        ...(upcoming && {
          scheduledAt: { gte: new Date() },
          status: { in: ['SCHEDULED', 'CONFIRMED'] },
        }),
      },
      include: {
        psychiatrist: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            psychiatristProfile: {
              select: {
                clinicName: true,
                clinicAddress: true,
              },
            },
          },
        },
        payment: true,
      },
      orderBy: { scheduledAt: upcoming ? 'asc' : 'desc' },
    });

    return NextResponse.json({ appointments });
  } catch (error) {
    console.error('Error fetching appointments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch appointments' },
      { status: 500 }
    );
  }
}

// ============================================================================
// POST /api/patient/appointments
// ============================================================================

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'PATIENT') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = bookAppointmentSchema.parse(body);

    // Get psychiatrist and their profile
    const psychiatrist = await prisma.user.findUnique({
      where: { id: validatedData.psychiatristId },
      include: {
        psychiatristProfile: true,
      },
    });

    if (!psychiatrist || psychiatrist.role !== 'PSYCHIATRIST') {
      return NextResponse.json(
        { error: 'Psychiatrist not found' },
        { status: 404 }
      );
    }

    if (!psychiatrist.psychiatristProfile?.isAcceptingNew) {
      return NextResponse.json(
        { error: 'Psychiatrist is not accepting new patients' },
        { status: 400 }
      );
    }

    const scheduledAt = new Date(validatedData.scheduledAt);

    // Check if slot is still available
    const existingAppointment = await prisma.appointment.findFirst({
      where: {
        psychiatristId: validatedData.psychiatristId,
        scheduledAt,
        status: { in: ['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'] },
      },
    });

    if (existingAppointment) {
      return NextResponse.json(
        { error: 'This time slot is no longer available' },
        { status: 409 }
      );
    }

    // Get or create patient record
    let patientProfile = await prisma.patientProfile.findUnique({
      where: { userId: session.user.id },
    });

    let patientRecord;

    if (patientProfile?.patientRecordId) {
      patientRecord = await prisma.patient.findUnique({
        where: { id: patientProfile.patientRecordId },
      });
    }

    // Create patient record if doesn't exist for this psychiatrist
    if (!patientRecord || patientRecord.psychiatristId !== validatedData.psychiatristId) {
      // Check if patient record exists for this psychiatrist
      patientRecord = await prisma.patient.findFirst({
        where: {
          userId: session.user.id,
          psychiatristId: validatedData.psychiatristId,
        },
      });

      if (!patientRecord) {
        // Create new patient record
        const user = await prisma.user.findUnique({
          where: { id: session.user.id },
        });

        if (!user) {
          return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        patientRecord = await prisma.patient.create({
          data: {
            userId: session.user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone || '',
            psychiatristId: validatedData.psychiatristId,
            dateOfBirth: patientProfile?.dateOfBirth,
            gender: patientProfile?.gender,
            address: patientProfile?.address,
            emergencyContact: patientProfile?.emergencyContact,
            emergencyPhone: patientProfile?.emergencyPhone,
            medicalHistory: patientProfile?.medicalHistory,
            allergies: patientProfile?.allergies,
            currentMedications: patientProfile?.currentMedications,
          },
        });

        // Update patient profile with patient record id
        await prisma.patientProfile.update({
          where: { userId: session.user.id },
          data: { patientRecordId: patientRecord.id },
        });
      }
    }

    // Create appointment
    const consultationFee = psychiatrist.psychiatristProfile?.consultationFee;

    const appointment = await prisma.appointment.create({
      data: {
        patientId: patientRecord.id,
        psychiatristId: validatedData.psychiatristId,
        scheduledAt,
        duration: validatedData.duration,
        type: validatedData.type,
        status: 'SCHEDULED',
        bookedByUserId: session.user.id,
        bookedByRole: 'PATIENT',
        reasonForVisit: validatedData.reasonForVisit,
        fee: consultationFee,
        paymentStatus: consultationFee ? 'PENDING' : 'WAIVED',
      },
      include: {
        psychiatrist: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    // Create payment record if there's a fee
    if (consultationFee) {
      await prisma.payment.create({
        data: {
          appointmentId: appointment.id,
          amount: consultationFee,
          currency: 'INR',
          method: 'RAZORPAY',
          status: 'PENDING',
        },
      });
    }

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        entityType: 'Appointment',
        entityId: appointment.id,
        changes: {
          type: 'appointment_booked',
          psychiatristId: validatedData.psychiatristId,
          scheduledAt: scheduledAt.toISOString(),
        },
      },
    });

    // Create notification for psychiatrist
    await prisma.notification.create({
      data: {
        userId: validatedData.psychiatristId,
        type: 'NEW_APPOINTMENT',
        title: 'New Appointment Booked',
        message: `${session.user.firstName} ${session.user.lastName} has booked an appointment for ${scheduledAt.toLocaleDateString()} at ${scheduledAt.toLocaleTimeString()}.`,
        actionUrl: `/appointments/${appointment.id}`,
      },
    });

    return NextResponse.json({
      message: 'Appointment booked successfully',
      appointment,
      paymentUrl: consultationFee ? `/patient/appointments/${appointment.id}/pay` : null,
    }, { status: 201 });
  } catch (error) {
    console.error('Error booking appointment:', error);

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
      { error: 'Failed to book appointment' },
      { status: 500 }
    );
  }
}
