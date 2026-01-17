/**
 * Consultations Page
 *
 * Displays all consultations for the psychiatrist with pagination.
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  Plus,
  Stethoscope,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreHorizontal,
} from 'lucide-react';
import { format } from 'date-fns';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConsultationsLoadingState, ConsultationsEmptyState } from '@/components/ui/page-loading-state';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ConsultationStatus, Prisma } from '@prisma/client';

// ============================================================================
// Types
// ============================================================================

interface SearchParams {
  page?: string;
  limit?: string;
  status?: string;
}

// ============================================================================
// Data Fetching
// ============================================================================

async function getConsultations(
  psychiatristId: string,
  page: number = 1,
  limit: number = 10,
  status?: string
) {
  const where: Prisma.ConsultationWhereInput = { psychiatristId };
  if (status && status !== 'all') {
    where.status = status as ConsultationStatus;
  }

  const [consultations, total] = await Promise.all([
    prisma.consultation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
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
            treatment: true,
          },
        },
      },
    }),
    prisma.consultation.count({ where }),
  ]);

  return { consultations, total };
}

async function getStats(psychiatristId: string) {
  const [total, completed, inProgress, notStarted] = await Promise.all([
    prisma.consultation.count({ where: { psychiatristId } }),
    prisma.consultation.count({ where: { psychiatristId, status: ConsultationStatus.COMPLETED } }),
    prisma.consultation.count({ where: { psychiatristId, status: ConsultationStatus.IN_PROGRESS } }),
    prisma.consultation.count({ where: { psychiatristId, status: ConsultationStatus.NOT_STARTED } }),
  ]);

  return { total, completed, inProgress, notStarted };
}

// ============================================================================
// Stats Cards
// ============================================================================

async function StatsCards({ psychiatristId }: { psychiatristId: string }) {
  const stats = await getStats(psychiatristId);

  const statsItems = [
    {
      label: 'Total Consultations',
      value: stats.total,
      icon: Stethoscope,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      label: 'Completed',
      value: stats.completed,
      icon: Calendar,
      color: 'text-green-600 dark:text-green-400',
      bgColor: 'bg-green-500/10',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      icon: Eye,
      color: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-500/10',
    },
    {
      label: 'Not Started',
      value: stats.notStarted,
      icon: Plus,
      color: 'text-yellow-600 dark:text-yellow-400',
      bgColor: 'bg-yellow-500/10',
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
// Consultations List
// ============================================================================

async function ConsultationsList({
  psychiatristId,
  searchParams,
}: {
  psychiatristId: string;
  searchParams: SearchParams;
}) {
  const page = parseInt(searchParams.page || '1', 10);
  const limit = parseInt(searchParams.limit || '10', 10);
  const status = searchParams.status;

  const { consultations, total } = await getConsultations(psychiatristId, page, limit, status);
  const totalPages = Math.ceil(total / limit);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'IN_PROGRESS':
      case 'RECORDING':
      case 'PROCESSING':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'NOT_STARTED':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'FAILED':
        return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  return (
    <>
      {/* Filters */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing {consultations.length} of {total} consultations
        </p>
        <div className="flex items-center gap-2">
          <Select defaultValue={status || 'all'}>
            <SelectTrigger className="w-[150px] h-8">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem value="NOT_STARTED">Not Started</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      {consultations.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Chief Complaint</TableHead>
                <TableHead>Diagnosis</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {consultations.map((consultation) => (
                <TableRow key={consultation.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">
                        {format(
                          consultation.appointment
                            ? new Date(consultation.appointment.scheduledAt)
                            : new Date(consultation.createdAt),
                          'PPP'
                        )}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {format(
                          consultation.appointment
                            ? new Date(consultation.appointment.scheduledAt)
                            : new Date(consultation.createdAt),
                          'p'
                        )}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/patients/${consultation.patient.id}`}
                      className="flex items-center gap-2 hover:underline"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                        {consultation.patient.firstName[0]}
                        {consultation.patient.lastName[0]}
                      </div>
                      <div>
                        <p className="font-medium">
                          {consultation.patient.firstName} {consultation.patient.lastName}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {consultation.patient.phone}
                        </p>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm max-w-[200px] truncate">
                      {consultation.summary?.chiefComplaint || '—'}
                    </p>
                  </TableCell>
                  <TableCell>
                    {consultation.summary?.diagnosis ? (
                      <Badge variant="outline">{consultation.summary.diagnosis}</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(consultation.status)}>
                      {consultation.status.replace('_', ' ')}
                    </Badge>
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
                          <Link href={`/consultations/${consultation.id}`}>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <ConsultationsEmptyState
          title="No consultations found"
          description={
            status && status !== 'all'
              ? 'No consultations match your filter'
              : 'Start a consultation to record session notes'
          }
        />
      )}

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
                    pathname: '/consultations',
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
                    pathname: '/consultations',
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
    <div className="grid gap-4 sm:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i}>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-2">
              <div className="h-8 w-12 bg-muted animate-pulse rounded" />
              <div className="h-4 w-16 bg-muted animate-pulse rounded" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ListSkeleton() {
  return <ConsultationsLoadingState />;
}

// ============================================================================
// Main Page
// ============================================================================

export default async function ConsultationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'PSYCHIATRIST') {
    redirect('/patient');
  }

  const params = await searchParams;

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

      {/* Stats */}
      <Suspense fallback={<StatsSkeleton />}>
        <StatsCards psychiatristId={session.user.id} />
      </Suspense>

      {/* Consultations List */}
      <Suspense fallback={<ListSkeleton />}>
        <ConsultationsList psychiatristId={session.user.id} searchParams={params} />
      </Suspense>
    </div>
  );
}
