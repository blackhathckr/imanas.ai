/**
 * Patient Consultations Page
 *
 * Table view with stats, search, and pagination.
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  FileText,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Stethoscope,
  ClipboardCheck,
  Eye,
  MoreHorizontal,
  User,
} from 'lucide-react';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PatientConsultationsEmptyState } from '../_components/patient-empty-states';

// ============================================================================
// Types
// ============================================================================

interface SearchParams {
  page?: string;
  limit?: string;
}

// ============================================================================
// Stats Cards Component
// ============================================================================

async function StatsCards({ patientId }: { patientId: string }) {
  const [totalCount, completedCount, recentMonthCount] = await Promise.all([
    prisma.consultation.count({
      where: {
        patientId,
      },
    }),
    prisma.consultation.count({
      where: {
        patientId,
        status: 'COMPLETED',
      },
    }),
    prisma.consultation.count({
      where: {
        patientId,
        status: 'COMPLETED',
        createdAt: {
          gte: new Date(new Date().setMonth(new Date().getMonth() - 1)),
        },
      },
    }),
  ]);

  // Get count of unique doctors
  const uniqueDoctors = await prisma.consultation.groupBy({
    by: ['psychiatristId'],
    where: {
      patientId,
      status: 'COMPLETED',
    },
  });

  const statsItems = [
    {
      label: 'Total Consultations',
      value: totalCount,
      icon: Stethoscope,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      label: 'Completed',
      value: completedCount,
      icon: ClipboardCheck,
      color: 'text-green-600 dark:text-green-400',
      bgColor: 'bg-green-500/10',
    },
    {
      label: 'This Month',
      value: recentMonthCount,
      icon: Calendar,
      color: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-500/10',
    },
    {
      label: 'Doctors Visited',
      value: uniqueDoctors.length,
      icon: User,
      color: 'text-purple-600 dark:text-purple-400',
      bgColor: 'bg-purple-500/10',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {statsItems.map((stat) => (
        <Card key={stat.label}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-full ${stat.bgColor}`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ============================================================================
// Consultations Table Component
// ============================================================================

async function ConsultationsTable({
  patientId,
  searchParams,
}: {
  patientId: string;
  searchParams: SearchParams;
}) {
  const page = parseInt(searchParams.page || '1', 10);
  const limit = parseInt(searchParams.limit || '10', 10);

  const [consultations, total] = await Promise.all([
    prisma.consultation.findMany({
      where: {
        patientId,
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
            scheduledAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.consultation.count({
      where: {
        patientId,
        status: 'COMPLETED',
      },
    }),
  ]);

  const totalPages = Math.ceil(total / limit);

  if (consultations.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <PatientConsultationsEmptyState
            title="No Completed Consultations"
            description="Your completed consultations will appear here."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {/* Results Summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing {consultations.length} of {total} consultations
        </p>
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Doctor</TableHead>
              <TableHead>Chief Complaint</TableHead>
              <TableHead>Diagnosis</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {consultations.map((consultation) => {
              const consultationDate = consultation.appointment?.scheduledAt || consultation.createdAt;

              return (
                <TableRow key={consultation.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col items-center justify-center rounded-lg p-2 min-w-[60px] bg-muted">
                        <span className="text-xs font-medium text-muted-foreground">
                          {format(new Date(consultationDate), 'MMM d')}
                        </span>
                        <span className="text-sm font-semibold">
                          {format(new Date(consultationDate), 'yyyy')}
                        </span>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {consultation.mode.replace('_', ' ')}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                        {consultation.psychiatrist.firstName[0]}
                        {consultation.psychiatrist.lastName[0]}
                      </div>
                      <div>
                        <p className="font-medium">
                          Dr. {consultation.psychiatrist.firstName} {consultation.psychiatrist.lastName}
                        </p>
                        {consultation.psychiatrist.psychiatristProfile?.specialization && (
                          <p className="text-sm text-muted-foreground truncate max-w-[150px]">
                            {consultation.psychiatrist.psychiatristProfile.specialization}
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm max-w-[200px] truncate">
                      {consultation.summary?.chiefComplaint || '—'}
                    </p>
                  </TableCell>
                  <TableCell>
                    {consultation.summary?.diagnosis ? (
                      <Badge variant="secondary" className="max-w-[150px] truncate">
                        {consultation.summary.diagnosis}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/patient/consultations/${consultation.id}`}>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              asChild={page > 1}
            >
              {page > 1 ? (
                <Link
                  href={{
                    pathname: '/patient/consultations',
                    query: { ...searchParams, page: page - 1 },
                  }}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Link>
              ) : (
                <>
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              asChild={page < totalPages}
            >
              {page < totalPages ? (
                <Link
                  href={{
                    pathname: '/patient/consultations',
                    query: { ...searchParams, page: page + 1 },
                  }}
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Link>
              ) : (
                <>
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

// ============================================================================
// Skeletons
// ============================================================================

function StatsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-4 w-24 bg-muted animate-pulse rounded" />
                <div className="h-8 w-12 bg-muted animate-pulse rounded" />
              </div>
              <div className="h-12 w-12 bg-muted animate-pulse rounded-full" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function TableSkeleton() {
  return (
    <Card>
      <div className="p-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-4 py-4 border-b last:border-0">
            <div className="h-12 w-16 rounded-lg bg-muted animate-pulse" />
            <div className="h-8 w-8 rounded-full bg-muted animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 bg-muted animate-pulse rounded" />
              <div className="h-3 w-24 bg-muted animate-pulse rounded" />
            </div>
            <div className="h-6 w-20 bg-muted animate-pulse rounded" />
          </div>
        ))}
      </div>
    </Card>
  );
}

// ============================================================================
// Main Page
// ============================================================================

export default async function PatientConsultationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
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
          <CardContent className="py-8">
            <PatientConsultationsEmptyState
              title="No Consultations Yet"
              description="Your consultation history will appear here after you complete your first appointment."
              actionHref="/patient/book"
              actionLabel="Book Appointment"
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  const params = await searchParams;

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Consultations</h1>
        <p className="text-muted-foreground">View your consultation history and summaries</p>
      </div>

      {/* Stats */}
      <Suspense fallback={<StatsSkeleton />}>
        <StatsCards patientId={patientProfile.patientRecordId} />
      </Suspense>

      {/* Consultations List */}
      <Suspense fallback={<TableSkeleton />}>
        <ConsultationsTable
          patientId={patientProfile.patientRecordId}
          searchParams={params}
        />
      </Suspense>
    </div>
  );
}
