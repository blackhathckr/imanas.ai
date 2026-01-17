/**
 * Appointments List Page
 *
 * Displays all appointments for the psychiatrist with filters and calendar view.
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  Plus,
  Search,
  Filter,
  Calendar,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Eye,
  Edit,
  X,
  Clock,
  User,
} from 'lucide-react';
import { format, startOfDay, endOfDay, addDays, subDays, isToday, isTomorrow, isPast } from 'date-fns';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { appointmentQuerySchema } from '@/lib/validations/appointment';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { DatePicker } from '@/components/ui/date-picker';
import { Prisma, AppointmentStatus, AppointmentType } from '@prisma/client';

// ============================================================================
// Types
// ============================================================================

interface SearchParams {
  page?: string;
  limit?: string;
  patientId?: string;
  status?: string;
  type?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: string;
  view?: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

function getStatusColor(status: string) {
  switch (status) {
    case 'COMPLETED':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
    case 'IN_PROGRESS':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
    case 'SCHEDULED':
      return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
    case 'CONFIRMED':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
    case 'CANCELLED':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    case 'NO_SHOW':
      return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
  }
}

function getTypeColor(type: string) {
  switch (type) {
    case 'IN_PERSON':
      return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400';
    case 'VIDEO_CALL':
      return 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400';
    case 'PHONE_CALL':
      return 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400';
    case 'FOLLOW_UP':
      return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400';
    case 'EMERGENCY':
      return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400';
    default:
      return '';
  }
}

function getDateLabel(date: Date) {
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  return format(date, 'EEE, MMM d');
}

// ============================================================================
// Appointment List Component
// ============================================================================

async function AppointmentList({
  psychiatristId,
  searchParams,
}: {
  psychiatristId: string;
  searchParams: SearchParams;
}) {
  // Parse and validate query params
  const query = appointmentQuerySchema.parse({
    ...searchParams,
    status: searchParams.status as AppointmentStatus | undefined,
    type: searchParams.type as AppointmentType | undefined,
  });

  // Build where clause
  const where: Prisma.AppointmentWhereInput = {
    psychiatristId,
  };

  if (query.patientId) {
    where.patientId = query.patientId;
  }

  if (query.status) {
    where.status = query.status;
  }

  if (query.type) {
    where.type = query.type;
  }

  if (query.startDate || query.endDate) {
    where.scheduledAt = {};
    if (query.startDate) {
      where.scheduledAt.gte = startOfDay(query.startDate);
    }
    if (query.endDate) {
      where.scheduledAt.lte = endOfDay(query.endDate);
    }
  }

  // Fetch appointments with pagination
  const [appointments, total] = await Promise.all([
    prisma.appointment.findMany({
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
        consultation: {
          select: {
            id: true,
            status: true,
          },
        },
      },
    }),
    prisma.appointment.count({ where }),
  ]);

  const totalPages = Math.ceil(total / query.limit);

  return (
    <>
      {/* Results Summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Showing {appointments.length} of {total} appointments
        </p>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Sort by:</span>
          <Select defaultValue={query.sortBy}>
            <SelectTrigger className="w-[140px] h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="scheduledAt">Date</SelectItem>
              <SelectItem value="createdAt">Created</SelectItem>
              <SelectItem value="status">Status</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Appointments Table */}
      {appointments.length > 0 ? (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date & Time</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments.map((appointment) => {
                const scheduledDate = new Date(appointment.scheduledAt);
                const isUpcoming = !isPast(scheduledDate);

                return (
                  <TableRow key={appointment.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex flex-col items-center justify-center rounded-lg p-2 min-w-[60px] ${
                            isUpcoming ? 'bg-primary/10' : 'bg-muted'
                          }`}
                        >
                          <span className="text-xs font-medium text-muted-foreground">
                            {getDateLabel(scheduledDate)}
                          </span>
                          <span className="text-sm font-semibold">
                            {format(scheduledDate, 'HH:mm')}
                          </span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {appointment.duration} min
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/patients/${appointment.patient.id}`}
                        className="flex items-center gap-2 hover:underline"
                      >
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                          {appointment.patient.firstName[0]}
                          {appointment.patient.lastName[0]}
                        </div>
                        <div>
                          <p className="font-medium">
                            {appointment.patient.firstName} {appointment.patient.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {appointment.patient.phone}
                          </p>
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getTypeColor(appointment.type)}>
                        {appointment.type.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(appointment.status)}>
                        {appointment.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm text-muted-foreground max-w-[200px] truncate">
                        {appointment.reasonForVisit || '—'}
                      </p>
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
                            <Link href={`/appointments/${appointment.id}`}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </Link>
                          </DropdownMenuItem>
                          {appointment.status !== 'COMPLETED' && appointment.status !== 'CANCELLED' && (
                            <>
                              <DropdownMenuItem asChild>
                                <Link href={`/appointments/${appointment.id}/edit`}>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem className="text-red-600">
                                <X className="h-4 w-4 mr-2" />
                                Cancel
                              </DropdownMenuItem>
                            </>
                          )}
                          {appointment.consultation && (
                            <DropdownMenuItem asChild>
                              <Link href={`/consultations/${appointment.consultation.id}`}>
                                <Calendar className="h-4 w-4 mr-2" />
                                View Consultation
                              </Link>
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <CalendarCheck className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No appointments found</h3>
            <p className="text-muted-foreground mb-4 text-center">
              {searchParams.status || searchParams.type
                ? 'No appointments match your filters'
                : 'Get started by scheduling your first appointment'}
            </p>
            <Button asChild>
              <Link href="/appointments/new">
                <Plus className="h-4 w-4 mr-2" />
                Schedule Appointment
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {query.page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={query.page <= 1}
              asChild={query.page > 1}
            >
              {query.page > 1 ? (
                <Link
                  href={{
                    pathname: '/appointments',
                    query: { ...searchParams, page: query.page - 1 },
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
              disabled={query.page >= totalPages}
              asChild={query.page < totalPages}
            >
              {query.page < totalPages ? (
                <Link
                  href={{
                    pathname: '/appointments',
                    query: { ...searchParams, page: query.page + 1 },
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
// Today's Overview Component
// ============================================================================

async function TodaysOverview({ psychiatristId }: { psychiatristId: string }) {
  const today = new Date();
  const startOfToday = startOfDay(today);
  const endOfToday = endOfDay(today);

  const [todayCount, upcomingCount, completedCount, cancelledCount] = await Promise.all([
    prisma.appointment.count({
      where: {
        psychiatristId,
        scheduledAt: { gte: startOfToday, lte: endOfToday },
        status: { notIn: ['CANCELLED'] },
      },
    }),
    prisma.appointment.count({
      where: {
        psychiatristId,
        scheduledAt: { gt: today },
        status: { notIn: ['CANCELLED', 'COMPLETED'] },
      },
    }),
    prisma.appointment.count({
      where: {
        psychiatristId,
        status: 'COMPLETED',
        scheduledAt: { gte: startOfToday, lte: endOfToday },
      },
    }),
    prisma.appointment.count({
      where: {
        psychiatristId,
        status: 'CANCELLED',
        cancelledAt: { gte: startOfToday, lte: endOfToday },
      },
    }),
  ]);

  const statsCards = [
    {
      label: "Today's Appointments",
      value: todayCount,
      icon: Calendar,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      label: 'Upcoming',
      value: upcomingCount,
      icon: Clock,
      color: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-500/10',
    },
    {
      label: 'Completed Today',
      value: completedCount,
      icon: CalendarCheck,
      color: 'text-green-600 dark:text-green-400',
      bgColor: 'bg-green-500/10',
    },
    {
      label: 'Cancelled Today',
      value: cancelledCount,
      icon: X,
      color: 'text-red-600 dark:text-red-400',
      bgColor: 'bg-red-500/10',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {statsCards.map((stat) => (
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
// Loading Skeleton
// ============================================================================

function AppointmentListSkeleton() {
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

function OverviewSkeleton() {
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

// ============================================================================
// Filter Form Component
// ============================================================================

function FilterForm({ searchParams }: { searchParams: SearchParams }) {
  const startDateValue = searchParams.startDate ? new Date(searchParams.startDate) : undefined;
  const endDateValue = searchParams.endDate ? new Date(searchParams.endDate) : undefined;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:flex-wrap">
      <Select defaultValue={searchParams.status ?? 'all'}>
        <SelectTrigger className="w-[150px]">
          <Filter className="h-4 w-4 mr-2" />
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Status</SelectItem>
          <SelectItem value="SCHEDULED">Scheduled</SelectItem>
          <SelectItem value="CONFIRMED">Confirmed</SelectItem>
          <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
          <SelectItem value="COMPLETED">Completed</SelectItem>
          <SelectItem value="CANCELLED">Cancelled</SelectItem>
          <SelectItem value="NO_SHOW">No Show</SelectItem>
        </SelectContent>
      </Select>

      <Select defaultValue={searchParams.type ?? 'all'}>
        <SelectTrigger className="w-[150px]">
          <SelectValue placeholder="Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Types</SelectItem>
          <SelectItem value="IN_PERSON">In Person</SelectItem>
          <SelectItem value="VIDEO_CALL">Video Call</SelectItem>
          <SelectItem value="PHONE_CALL">Phone Call</SelectItem>
          <SelectItem value="FOLLOW_UP">Follow Up</SelectItem>
          <SelectItem value="EMERGENCY">Emergency</SelectItem>
        </SelectContent>
      </Select>

      <DatePicker
        value={startDateValue}
        placeholder="From date"
        className="w-[180px]"
      />

      <DatePicker
        value={endDateValue}
        placeholder="To date"
        className="w-[180px]"
      />
    </div>
  );
}

// ============================================================================
// Main Page
// ============================================================================

export default async function AppointmentsPage({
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
          <h1 className="text-2xl font-bold tracking-tight">Appointments</h1>
          <p className="text-muted-foreground">Manage your appointment schedule</p>
        </div>
        <Button asChild>
          <Link href="/appointments/new">
            <Plus className="h-4 w-4 mr-2" />
            Schedule Appointment
          </Link>
        </Button>
      </div>

      {/* Today's Overview */}
      <Suspense fallback={<OverviewSkeleton />}>
        <TodaysOverview psychiatristId={session.user.id} />
      </Suspense>

      {/* Filters */}
      <FilterForm searchParams={params} />

      {/* Appointments List */}
      <Suspense fallback={<AppointmentListSkeleton />}>
        <AppointmentList psychiatristId={session.user.id} searchParams={params} />
      </Suspense>
    </div>
  );
}
