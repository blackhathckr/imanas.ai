/**
 * Patients API
 *
 * GET /api/patients - List all patients for the psychiatrist
 * POST /api/patients - Create a new patient
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { auth } from '@/lib/auth/auth-options';
import { createPatientSchema, patientQuerySchema } from '@/lib/validations/patient';
import { ZodError, z } from 'zod';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

// Extended schema with login creation
const createPatientWithLoginSchema = createPatientSchema.extend({
  createLogin: z.boolean().optional().default(false),
  password: z.string().min(6).optional(),
});

// Generate a random password
function generatePassword(length = 12): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';
  let password = '';
  const randomBytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    password += chars[randomBytes[i] % chars.length];
  }
  return password;
}

/**
 * GET /api/patients
 * List all patients for the authenticated psychiatrist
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

    // Parse query parameters
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const query = patientQuerySchema.parse(searchParams);

    // Build where clause
    const where: Prisma.PatientWhereInput = {
      psychiatristId: session.user.id,
    };

    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }

    if (query.search) {
      where.OR = [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    // Fetch patients with pagination
    const [patients, total] = await Promise.all([
      prisma.patient.findMany({
        where,
        orderBy: { [query.sortBy]: query.sortOrder },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          _count: {
            select: {
              appointments: true,
              consultations: true,
            },
          },
        },
      }),
      prisma.patient.count({ where }),
    ]);

    return NextResponse.json({
      patients,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    });
  } catch (error) {
    console.error('Error fetching patients:', error);

    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: 'Invalid query parameters',
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to fetch patients' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/patients
 * Create a new patient, optionally with a login account
 */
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
    const validatedData = createPatientWithLoginSchema.parse(body);

    const { createLogin, password: providedPassword, ...patientData } = validatedData;

    // Validate email is provided if creating login
    if (createLogin && !patientData.email) {
      return NextResponse.json(
        { error: 'Email is required when creating a login account' },
        { status: 400 }
      );
    }

    // Check if email already exists (for user account)
    if (createLogin && patientData.email) {
      const existingUser = await prisma.user.findUnique({
        where: { email: patientData.email },
      });

      if (existingUser) {
        return NextResponse.json(
          { error: 'An account with this email already exists' },
          { status: 409 }
        );
      }
    }

    // Generate or use provided password
    const plainPassword = providedPassword || generatePassword();
    let userId: string | null = null;
    let userCreated = false;

    // Create user account if requested
    if (createLogin && patientData.email) {
      const hashedPassword = await bcrypt.hash(plainPassword, 12);

      const user = await prisma.user.create({
        data: {
          email: patientData.email,
          passwordHash: hashedPassword,
          firstName: patientData.firstName,
          lastName: patientData.lastName,
          phone: patientData.phone,
          role: 'PATIENT',
          status: 'ACTIVE',
        },
      });

      userId = user.id;
      userCreated = true;

      // Create patient profile for the user
      await prisma.patientProfile.create({
        data: {
          userId: user.id,
          dateOfBirth: patientData.dateOfBirth,
          gender: patientData.gender,
          bloodGroup: patientData.bloodGroup,
          address: patientData.address,
          emergencyContact: patientData.emergencyContact,
          emergencyPhone: patientData.emergencyPhone,
          medicalHistory: patientData.medicalHistory,
          allergies: patientData.allergies,
          currentMedications: patientData.currentMedications,
        },
      });
    }

    // Create patient record (linked to psychiatrist)
    const patient = await prisma.patient.create({
      data: {
        firstName: patientData.firstName,
        lastName: patientData.lastName,
        email: patientData.email || null,
        phone: patientData.phone,
        dateOfBirth: patientData.dateOfBirth,
        gender: patientData.gender,
        address: patientData.address,
        bloodGroup: patientData.bloodGroup,
        emergencyContact: patientData.emergencyContact,
        emergencyPhone: patientData.emergencyPhone || null,
        medicalHistory: patientData.medicalHistory,
        allergies: patientData.allergies,
        currentMedications: patientData.currentMedications,
        previousDiagnosis: patientData.previousDiagnosis,
        notes: patientData.notes,
        psychiatristId: session.user.id,
        userId: userId,
      },
    });

    // Link patient profile to patient record
    if (userId) {
      await prisma.patientProfile.update({
        where: { userId },
        data: { patientRecordId: patient.id },
      });
    }

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: 'CREATE',
        entityType: 'Patient',
        entityId: patient.id,
        changes: {
          firstName: patient.firstName,
          lastName: patient.lastName,
          email: patient.email,
          loginCreated: userCreated,
        },
      },
    });

    // Return patient with login credentials if created
    return NextResponse.json({
      ...patient,
      loginCreated: userCreated,
      credentials: userCreated ? {
        email: patientData.email,
        password: plainPassword,
        loginUrl: `${process.env.NEXTAUTH_URL}/login`,
      } : null,
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating patient:', error);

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
      { error: 'Failed to create patient' },
      { status: 500 }
    );
  }
}
