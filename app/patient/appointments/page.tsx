/**
 * Patient Appointments Page
 *
 * Table view with stats, search, sort, and pagination.
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { format, isPast } from 'date-fns';
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Plus,
  CalendarCheck,
  CalendarX,
  CalendarClock,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreHorizontal,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PatientAppointmentsEmptyState } from '../_components/patient-empty-states';

// ============================================================================
// Types
// ============================================================================

interface SearchParams {
  page?: string;
  limit?: string;
  status?: string;
  tab?: string;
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

function getPaymentStatusColor(status: string) {
  switch (status) {
    case 'PAID':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
    case 'PENDING':
      return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
    case 'WAIVED':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
    case 'REFUNDED':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
  }
}

// ============================================================================
// Stats Cards Component
// ============================================================================

async function StatsCards({ patientId }: { patientId: string }) {
  const now = new Date();

  const [upcomingCount, completedCount, cancelledCount, pendingPayment] = await Promise.all([
    prisma.appointment.count({
      where: {
        patientId,
        scheduledAt: { gte: now },
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
      },
    }),
    prisma.appointment.count({
      where: {
        patientId,
        status: 'COMPLETED',
      },
    }),
    prisma.appointment.count({
      where: {
        patientId,
        status: 'CANCELLED',
      },
    }),
    prisma.appointment.count({
      where: {
        patientId,
        paymentStatus: 'PENDING',
        status: { notIn: ['CANCELLED'] },
      },
    }),
  ]);

  const statsItems = [
    {
      label: 'Upcoming',
      value: upcomingCount,
      icon: CalendarClock,
      color: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-500/10',
    },
    {
      label: 'Completed',
      value: completedCount,
      icon: CalendarCheck,
      color: 'text-green-600 dark:text-green-400',
      bgColor: 'bg-green-500/10',
    },
    {
      label: 'Cancelled',
      value: cancelledCount,
      icon: CalendarX,
      color: 'text-red-600 dark:text-red-400',
      bgColor: 'bg-red-500/10',
    },
    {
      label: 'Pending Payment',
      value: pendingPayment,
      icon: CreditCard,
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
// Appointments Table Component
// ============================================================================

async function AppointmentsTable({
  patientId,
  type,
  searchParams,
}: {
  patientId: string;
  type: 'upcoming' | 'past';
  searchParams: SearchParams;
}) {
  const page = parseInt(searchParams.page || '1', 10);
  const limit = parseInt(searchParams.limit || '10', 10);
  const now = new Date();

  const where = type === 'upcoming'
    ? {
        patientId,
        scheduledAt: { gte: now },
        status: { in: ['SCHEDULED', 'CONFIRMED'] as const },
      }
    : {
        patientId,
        OR: [
          { scheduledAt: { lt: now } },
          { status: { in: ['COMPLETED', 'CANCELLED', 'NO_SHOW'] as const } },
        ],
      };

  const [appointments, total] = await Promise.all([
    prisma.appointment.findMany({
      where,
      include: {
        psychiatrist: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            psychiatristProfile: {
              select: {
                clinicName: true,
                clinicAddress: true,
              },
            },
          },
        },
        payment: true,
        consultation: {
          select: {
            id: true,
            status: true,
          },
        },
      },
      orderBy: { scheduledAt: type === 'upcoming' ? 'asc' : 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.appointment.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit);

  if (appointments.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <PatientAppointmentsEmptyState
            title={type === 'upcoming' ? 'No Upcoming Appointments' : 'No Past Appointments'}
            description={
              type === 'upcoming'
                ? "You don't have any upcoming appointments scheduled."
                : 'Your appointment history will appear here.'
            }
            actionHref={type === 'upcoming' ? '/patient/book' : undefined}
            actionLabel={type === 'upcoming' ? 'Book Now' : undefined}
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
          Showing {appointments.length} of {total} appointments
        </p>
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date & Time</TableHead>
              <TableHead>Doctor</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              {type === 'upcoming' && <TableHead>Payment</TableHead>}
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
                          {format(scheduledDate, 'MMM d')}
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
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
                        {appointment.psychiatrist.firstName[0]}
                        {appointment.psychiatrist.lastName[0]}
                      </div>
                      <div>
                        <p className="font-medium">
                          Dr. {appointment.psychiatrist.firstName} {appointment.psychiatrist.lastName}
                        </p>
                        {appointment.psychiatrist.psychiatristProfile?.clinicName && (
                          <p className="text-sm text-muted-foreground truncate max-w-[150px]">
                            {appointment.psychiatrist.psychiatristProfile.clinicName}
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-sm">
                      {appointment.type === 'IN_PERSON' ? (
                        <>
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span>In Person</span>
                        </>
                      ) : (
                        <>
                          <Video className="h-4 w-4 text-muted-foreground" />
                          <span>Video Call</span>
                        </>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(appointment.status)}>
                      {appointment.status.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  {type === 'upcoming' && (
                    <TableCell>
                      {appointment.paymentStatus === 'WAIVED' ? (
                        <Badge variant="outline">Waived</Badge>
                      ) : appointment.paymentStatus === 'PAID' ? (
                        <Badge className={getPaymentStatusColor('PAID')}>Paid</Badge>
                      ) : appointment.fee ? (
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/patient/appointments/${appointment.id}/pay`}>
                            <CreditCard className="mr-1 h-3 w-3" />
                            Pay Rs. {Number(appointment.fee)}
                          </Link>
                        </Button>
                      ) : (
                        <Badge variant="outline">N/A</Badge>
                      )}
                    </TableCell>
                  )}
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/patient/appointments/${appointment.id}`}>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        {appointment.consultation && (
                          <DropdownMenuItem asChild>
                            <Link href={`/patient/consultations/${appointment.consultation.id}`}>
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
                    pathname: '/patient/appointments',
                    query: { ...searchParams, page: page - 1, tab: type },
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
                    pathname: '/patient/appointments',
                    query: { ...searchParams, page: page + 1, tab: type },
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

export default async function PatientAppointmentsPage({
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">My Appointments</h1>
            <p className="text-muted-foreground">View and manage your appointments</p>
          </div>
        </div>

        <Card>
          <CardContent className="py-8">
            <PatientAppointmentsEmptyState
              title="No Appointments Yet"
              description="You haven't booked any appointments yet. Find a psychiatrist and book your first appointment."
              actionHref="/patient/book"
              actionLabel="Book Appointment"
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  const params = await searchParams;
  const activeTab = params.tab || 'upcoming';

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Appointments</h1>
          <p className="text-muted-foreground">View and manage your appointments</p>
        </div>
        <Button asChild>
          <Link href="/patient/book">
            <Plus className="mr-2 h-4 w-4" />
            Book Appointment
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <Suspense fallback={<StatsSkeleton />}>
        <StatsCards patientId={patientProfile.patientRecordId} />
      </Suspense>

      {/* Tabs with Tables */}
      <Tabs defaultValue={activeTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="upcoming" asChild>
            <Link href={{ pathname: '/patient/appointments', query: { tab: 'upcoming' } }}>
              Upcoming
            </Link>
          </TabsTrigger>
          <TabsTrigger value="past" asChild>
            <Link href={{ pathname: '/patient/appointments', query: { tab: 'past' } }}>
              Past
            </Link>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-4">
          <Suspense fallback={<TableSkeleton />}>
            <AppointmentsTable
              patientId={patientProfile.patientRecordId}
              type="upcoming"
              searchParams={params}
            />
          </Suspense>
        </TabsContent>

        <TabsContent value="past" className="space-y-4">
          <Suspense fallback={<TableSkeleton />}>
            <AppointmentsTable
              patientId={patientProfile.patientRecordId}
              type="past"
              searchParams={params}
            />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}
