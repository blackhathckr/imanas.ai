/**
 * Patient Consultations Page
 *
 * View consultation history and summaries.
 */

import { redirect } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import { FileText, Calendar, User, ChevronRight, Stethoscope } from 'lucide-react';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default async function PatientConsultationsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  // Get patient profile
  const patientProfile = await prisma.patientProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!patientProfile?.patientRecordId) {
    return (
      <div className="flex flex-1 flex-col gap-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Consultations</h1>
          <p className="text-muted-foreground">View your consultation history and summaries</p>
        </div>

        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-medium">No Consultations Yet</h3>
            <p className="mt-2 text-sm text-muted-foreground max-w-sm">
              Your consultation history will appear here after you complete your first appointment.
            </p>
            <Button className="mt-6" asChild>
              <Link href="/patient/book">Book Appointment</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Get consultations
  const consultations = await prisma.consultation.findMany({
    where: {
      patientId: patientProfile.patientRecordId,
      status: 'COMPLETED',
    },
    include: {
      psychiatrist: {
        select: {
          firstName: true,
          lastName: true,
          psychiatristProfile: {
            select: {
              specialization: true,
              clinicName: true,
            },
          },
        },
      },
      summary: {
        select: {
          chiefComplaint: true,
          summary: true,
          diagnosis: true,
          keywords: true,
        },
      },
      appointment: {
        select: {
          type: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Consultations</h1>
        <p className="text-muted-foreground">
          View your consultation history and summaries ({consultations.length} total)
        </p>
      </div>

      {/* Consultations List */}
      {consultations.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Stethoscope className="h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-medium">No Completed Consultations</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Your completed consultations will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {consultations.map((consultation) => (
            <Card key={consultation.id} className="hover:border-primary/50 transition-colors">
              <CardContent className="p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-medium">
                      {consultation.psychiatrist.firstName[0]}
                      {consultation.psychiatrist.lastName[0]}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">
                        Dr. {consultation.psychiatrist.firstName} {consultation.psychiatrist.lastName}
                      </p>
                      {consultation.psychiatrist.psychiatristProfile?.specialization && (
                        <p className="text-sm text-muted-foreground">
                          {consultation.psychiatrist.psychiatristProfile.specialization}
                        </p>
                      )}
                      <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        {format(new Date(consultation.createdAt), 'PPP')}
                        <Badge variant="outline" className="ml-2">
                          {consultation.mode.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/patient/consultations/${consultation.id}`}>
                      View Details
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>

                {/* Summary Preview */}
                {consultation.summary && (
                  <div className="mt-4 pt-4 border-t space-y-3">
                    {consultation.summary.chiefComplaint && (
                      <div>
                        <p className="text-sm font-medium">Chief Complaint</p>
                        <p className="text-sm text-muted-foreground">
                          {consultation.summary.chiefComplaint}
                        </p>
                      </div>
                    )}

                    <div>
                      <p className="text-sm font-medium">Summary</p>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {consultation.summary.summary}
                      </p>
                    </div>

                    {consultation.summary.keywords && consultation.summary.keywords.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {consultation.summary.keywords.slice(0, 5).map((keyword) => (
                          <Badge key={keyword} variant="secondary" className="text-xs">
                            {keyword}
                          </Badge>
                        ))}
                        {consultation.summary.keywords.length > 5 && (
                          <Badge variant="outline" className="text-xs">
                            +{consultation.summary.keywords.length - 5} more
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
