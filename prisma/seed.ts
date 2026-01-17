/**
 * Database Seed Script for imanas.ai
 *
 * Seeds the database with sample data for development.
 * Run with: npm run db:seed
 */

import { PrismaClient, UserRole, UserStatus, AppointmentStatus, AppointmentType, PaymentStatus, ConsultationStatus, ConsultationMode } from '@prisma/client';
import bcrypt from 'bcrypt';
import { addDays, subDays, subMonths, setHours, setMinutes } from 'date-fns';

const prisma = new PrismaClient();

// ============================================================================
// Helper Functions
// ============================================================================

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

function randomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

// ============================================================================
// Seed Data
// ============================================================================

const SAMPLE_PATIENTS = [
  { firstName: 'Ramesh', lastName: 'Kumar', phone: '+91 98765 43210', gender: 'Male', diagnosis: 'Generalized Anxiety Disorder' },
  { firstName: 'Priya', lastName: 'Sharma', phone: '+91 98765 43211', gender: 'Female', diagnosis: 'Major Depressive Disorder' },
  { firstName: 'Amit', lastName: 'Patel', phone: '+91 98765 43212', gender: 'Male', diagnosis: 'Bipolar Disorder Type II' },
  { firstName: 'Sunita', lastName: 'Devi', phone: '+91 98765 43213', gender: 'Female', diagnosis: 'Post-Traumatic Stress Disorder' },
  { firstName: 'Raj', lastName: 'Singh', phone: '+91 98765 43214', gender: 'Male', diagnosis: 'Obsessive-Compulsive Disorder' },
  { firstName: 'Meera', lastName: 'Gupta', phone: '+91 98765 43215', gender: 'Female', diagnosis: 'Panic Disorder' },
  { firstName: 'Vikram', lastName: 'Reddy', phone: '+91 98765 43216', gender: 'Male', diagnosis: 'Social Anxiety Disorder' },
  { firstName: 'Anjali', lastName: 'Nair', phone: '+91 98765 43217', gender: 'Female', diagnosis: 'Adjustment Disorder' },
  { firstName: 'Deepak', lastName: 'Verma', phone: '+91 98765 43218', gender: 'Male', diagnosis: 'Insomnia Disorder' },
  { firstName: 'Kavita', lastName: 'Joshi', phone: '+91 98765 43219', gender: 'Female', diagnosis: 'Generalized Anxiety Disorder' },
];

const CHIEF_COMPLAINTS = [
  'Feeling anxious and worried most of the time',
  'Difficulty sleeping and loss of appetite',
  'Mood swings and irritability',
  'Recurring intrusive thoughts',
  'Panic attacks and heart palpitations',
  'Social withdrawal and low motivation',
  'Difficulty concentrating at work',
  'Persistent sadness and hopelessness',
];

const SUMMARIES = [
  'Patient reports ongoing anxiety symptoms with some improvement since last visit. Discussed coping strategies and medication compliance. Will continue current treatment plan.',
  'Follow-up for depression management. Patient showing gradual improvement in mood and energy levels. Adjusted medication dosage as discussed.',
  'Patient experiencing increased stress due to work-related issues. Reviewed relaxation techniques and scheduled additional therapy session.',
  'Routine follow-up. Patient stable on current medication regimen. No significant side effects reported. Continue monthly monitoring.',
];

// ============================================================================
// Main Seed Function
// ============================================================================

async function main() {
  console.log('🌱 Starting database seed for imanas.ai...\n');

  // Clear existing data
  console.log('🗑️  Clearing existing data...');
  await prisma.chatMessage.deleteMany();
  await prisma.chatSession.deleteMany();
  await prisma.tokenUsage.deleteMany();
  await prisma.aPIKeyConfig.deleteMany();
  await prisma.consultationSummary.deleteMany();
  await prisma.transcript.deleteMany();
  await prisma.evaluationChecklist.deleteMany();
  await prisma.consultation.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.psychiatristProfile.deleteMany();
  await prisma.patientProfile.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();

  // Create psychiatrist user
  console.log('\n👨‍⚕️ Creating psychiatrist user...');
  const psychiatrist = await prisma.user.create({
    data: {
      email: 'rajesh.mehta@imanas.ai',
      passwordHash: await hashPassword('rajesh.mehta@imanas.ai'),
      firstName: 'Rajesh',
      lastName: 'Mehta',
      phone: '+91 99999 00000',
      role: UserRole.PSYCHIATRIST,
      status: UserStatus.ACTIVE,
      emailVerified: new Date(),
      psychiatristProfile: {
        create: {
          specialization: 'Psychiatry',
          licenseNumber: 'MCI-123456',
          qualifications: 'MBBS, MD (Psychiatry)',
          consultationFee: 1500,
          clinicName: 'Mind Wellness Clinic',
          clinicAddress: 'Mumbai, Maharashtra, India',
          bio: 'Experienced psychiatrist specializing in anxiety disorders, depression, and mood disorders.',
        },
      },
    },
  });
  console.log(`   ✅ Created: Dr. ${psychiatrist.firstName} ${psychiatrist.lastName} (${psychiatrist.email})`);

  // Create sample patients
  console.log('\n👥 Creating sample patients...');
  const patients = [];
  for (const patientData of SAMPLE_PATIENTS) {
    const patient = await prisma.patient.create({
      data: {
        psychiatristId: psychiatrist.id,
        firstName: patientData.firstName,
        lastName: patientData.lastName,
        phone: patientData.phone,
        email: `${patientData.firstName.toLowerCase()}.${patientData.lastName.toLowerCase()}@email.com`,
        gender: patientData.gender,
        dateOfBirth: randomDate(new Date('1970-01-01'), new Date('2000-12-31')),
        address: 'Mumbai, Maharashtra, India',
        previousDiagnosis: patientData.diagnosis,
        medicalHistory: 'No significant medical history. Non-smoker, occasional alcohol.',
        createdAt: randomDate(subMonths(new Date(), 6), subMonths(new Date(), 1)),
      },
    });
    patients.push(patient);
    console.log(`   ✅ Created: ${patient.firstName} ${patient.lastName}`);
  }

  // Create appointments
  console.log('\n📅 Creating appointments...');
  const appointmentTypes = [AppointmentType.IN_PERSON, AppointmentType.TELEMEDICINE];
  const appointments = [];

  for (const patient of patients) {
    // Create 2-4 appointments per patient
    const numAppointments = Math.floor(Math.random() * 3) + 2;

    for (let i = 0; i < numAppointments; i++) {
      const isPast = i < numAppointments - 1;
      const scheduledAt = isPast
        ? setMinutes(setHours(randomDate(subMonths(new Date(), 3), subDays(new Date(), 1)), 10 + Math.floor(Math.random() * 8)), 0)
        : setMinutes(setHours(addDays(new Date(), Math.floor(Math.random() * 14) + 1), 10 + Math.floor(Math.random() * 8)), 0);

      const status = isPast
        ? randomItem([AppointmentStatus.COMPLETED, AppointmentStatus.COMPLETED, AppointmentStatus.NO_SHOW])
        : randomItem([AppointmentStatus.SCHEDULED, AppointmentStatus.CONFIRMED]);

      const appointment = await prisma.appointment.create({
        data: {
          psychiatristId: psychiatrist.id,
          patientId: patient.id,
          scheduledAt,
          duration: randomItem([30, 45, 60]),
          type: randomItem(appointmentTypes),
          status,
          reasonForVisit: randomItem(CHIEF_COMPLAINTS),
          fee: 1500,
          paymentStatus: status === AppointmentStatus.COMPLETED ? PaymentStatus.PAID : PaymentStatus.PENDING,
          createdAt: subDays(scheduledAt, Math.floor(Math.random() * 7) + 1),
        },
      });
      appointments.push(appointment);
    }
  }
  console.log(`   ✅ Created ${appointments.length} appointments`);

  // Create consultations for completed appointments
  console.log('\n🩺 Creating consultations...');
  const completedAppointments = appointments.filter((a) => a.status === AppointmentStatus.COMPLETED);

  for (const appointment of completedAppointments) {
    const patient = patients.find((p) => p.id === appointment.patientId);

    const consultation = await prisma.consultation.create({
      data: {
        psychiatristId: psychiatrist.id,
        patientId: appointment.patientId,
        appointmentId: appointment.id,
        mode: ConsultationMode.IN_PERSON,
        status: ConsultationStatus.COMPLETED,
        startedAt: appointment.scheduledAt,
        endedAt: new Date(appointment.scheduledAt.getTime() + (Math.floor(Math.random() * 1800) + 600) * 1000),
        notes: `Patient ${patient?.firstName} presented with ${appointment.reasonForVisit}. Conducted mental status examination. Discussed treatment options and coping strategies.`,
        createdAt: appointment.scheduledAt,
      },
    });

    // Create summary for consultation
    await prisma.consultationSummary.create({
      data: {
        consultationId: consultation.id,
        chiefComplaint: appointment.reasonForVisit || randomItem(CHIEF_COMPLAINTS),
        summary: randomItem(SUMMARIES),
        keywords: ['anxiety', 'depression', 'therapy', 'medication', 'follow-up'],
        diagnosis: patient?.previousDiagnosis || 'Assessment in progress',
        treatment: 'Continue current treatment plan with regular monitoring.',
        medications: 'Continue current medications as prescribed.',
        followUpNotes: 'Return in 2-4 weeks. Call if symptoms worsen.',
        nextSteps: 'Schedule next appointment. Review medication efficacy.',
        generatedAt: appointment.scheduledAt,
      },
    });
  }
  console.log(`   ✅ Created ${completedAppointments.length} consultations with summaries`);

  // Create some today's appointments
  console.log("\n📆 Creating today's appointments...");
  const today = new Date();
  const todayPatients = patients.slice(0, 3);

  for (let i = 0; i < todayPatients.length; i++) {
    const scheduledAt = setMinutes(setHours(today, 10 + i * 2), 0);

    await prisma.appointment.create({
      data: {
        psychiatristId: psychiatrist.id,
        patientId: todayPatients[i].id,
        scheduledAt,
        duration: 45,
        type: AppointmentType.IN_PERSON,
        status: i === 0 ? AppointmentStatus.COMPLETED : AppointmentStatus.CONFIRMED,
        reasonForVisit: randomItem(CHIEF_COMPLAINTS),
        fee: 1500,
        paymentStatus: i === 0 ? PaymentStatus.PAID : PaymentStatus.PENDING,
      },
    });
  }
  console.log(`   ✅ Created 3 appointments for today`);

  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('🎉 Seed completed successfully!\n');
  console.log('📊 Summary:');
  console.log(`   • 1 Psychiatrist (Dr. ${psychiatrist.firstName} ${psychiatrist.lastName})`);
  console.log(`   • ${patients.length} Patients`);
  console.log(`   • ${appointments.length + 3} Appointments`);
  console.log(`   • ${completedAppointments.length} Consultations with AI Summaries`);
  console.log('\n🔐 Login Credentials:');
  console.log('   Email: rajesh.mehta@imanas.ai');
  console.log('   Password: rajesh.mehta@imanas.ai');
  console.log('\n');
}

// ============================================================================
// Execute
// ============================================================================

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
