/**
 * Database Clean Script for imanas.ai
 *
 * Wipes the database clean and inserts only doctor credentials.
 * Run with: pnpm run db:clean
 */

import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

async function main() {
  console.log('🧹 Starting database clean for imanas.ai...\n');

  // Clear existing data
  console.log('🗑️  Clearing all existing data...');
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
  console.log('   ✅ Database cleared\n');

  // Create psychiatrist user only
  console.log('👨‍⚕️ Creating psychiatrist user...');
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

  // Summary
  console.log('\n' + '='.repeat(50));
  console.log('🎉 Clean completed successfully!\n');
  console.log('📊 Summary:');
  console.log(`   • 1 Psychiatrist (Dr. ${psychiatrist.firstName} ${psychiatrist.lastName})`);
  console.log('   • 0 Patients');
  console.log('   • 0 Appointments');
  console.log('   • 0 Consultations');
  console.log('\n🔐 Login Credentials:');
  console.log('   Email: rajesh.mehta@imanas.ai');
  console.log('   Password: rajesh.mehta@imanas.ai');
  console.log('\n');
}

main()
  .catch((e) => {
    console.error('❌ Clean failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
