/**
 * Consultations Page
 *
 * Displays all consultations for the psychiatrist.
 * This is a placeholder that will be fully implemented in Phase 2.
 */

import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Plus, Stethoscope, Calendar, FileText } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

async function getConsultations(psychiatristId: string) {
  return prisma.consultation.findMany({
    where: { psychiatristId },
    orderBy: { createdAt: 'desc' },
    take: 20,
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
          type: true,
        },
      },
      summary: {
        select: {
          chiefComplaint: true,
          diagnosis: true,
        },
      },
    },
  });
}

export default async function ConsultationsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'PSYCHIATRIST') {
    redirect('/patient');
  }

  const consultations = await getConsultations(session.user.id);

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Consultations</h1>
          <p className="text-muted-foreground">
            View and manage consultation records
          </p>
        </div>
        <Button asChild>
          <Link href="/consultations/new">
            <Plus className="h-4 w-4 mr-2" />
            New Consultation
          </Link>
        </Button>
      </div>

      {/* Coming Soon Notice */}
      <Card className="border-dashed border-2">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Stethoscope className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Recording & Transcription Coming Soon</h3>
              <p className="text-sm text-muted-foreground">
                Phase 2 will include audio recording during consultations, automatic transcription
                with Whisper, and AI-generated summaries.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Consultations List */}
      {consultations.length > 0 ? (
        <div className="space-y-4">
          {consultations.map((consultation) => (
            <Card key={consultation.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
                      {consultation.patient.firstName[0]}
                      {consultation.patient.lastName[0]}
                    </div>
                    <div>
                      <Link
                        href={`/patients/${consultation.patient.id}`}
                        className="font-medium hover:underline"
                      >
                        {consultation.patient.firstName} {consultation.patient.lastName}
                      </Link>
                      <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {consultation.appointment
                          ? format(new Date(consultation.appointment.scheduledAt), 'PPP')
                          : format(new Date(consultation.createdAt), 'PPP')}
                      </div>
                      {consultation.summary?.chiefComplaint && (
                        <p className="text-sm text-muted-foreground mt-2 max-w-md">
                          {consultation.summary.chiefComplaint}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {consultation.summary?.diagnosis && (
                      <Badge variant="outline">{consultation.summary.diagnosis}</Badge>
                    )}
                    <Badge
                      className={
                        consultation.status === 'COMPLETED'
                          ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400'
                      }
                    >
                      {consultation.status}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Stethoscope className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No consultations yet</h3>
            <p className="text-muted-foreground mb-4 text-center">
              Start a consultation to record session notes
            </p>
            <Button asChild>
              <Link href="/appointments">
                <Calendar className="h-4 w-4 mr-2" />
                View Appointments
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
