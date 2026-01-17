/**
 * Dashboard Page
 *
 * Main dashboard with KPIs, charts, and recent activity for imanas.ai.
 */

import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronRight,
  Users,
  CalendarCheck,
  Stethoscope,
  TrendingUp,
  TrendingDown,
  Clock,
  UserPlus,
} from 'lucide-react';
import { IconTrendingUp, IconTrendingDown } from '@tabler/icons-react';
import { format, formatDistanceToNow } from 'date-fns';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { subMonths, startOfDay, endOfDay } from 'date-fns';
import { DashboardTrendChart } from './_components/dashboard-trend-chart';
import { PracticeTrendChartSkeleton } from './_components/practice-trend-chart';
import { PracticePulseWrapper } from './_components/practice-pulse';

// ============================================================================
// KPI Card Component
// ============================================================================

interface KPICardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  trend?: {
    value: number;
    direction: 'up' | 'down' | 'stable';
    label?: string;
  };
  icon?: React.ReactNode;
}

function KPICard({ title, value, subtitle, trend, icon }: KPICardProps) {
  const TrendIcon = trend?.direction === 'up' ? IconTrendingUp : trend?.direction === 'down' ? IconTrendingDown : null;
  const isPositive = trend?.direction === 'up';

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardDescription className="flex items-center gap-2">
          {icon}
          {title}
        </CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
          {typeof value === 'number' ? value.toLocaleString() : value}
        </CardTitle>
        {trend && TrendIcon && (
          <div className="absolute right-4 top-4">
            <Badge variant="outline" className={trend.direction === 'up' ? 'text-green-600' : 'text-red-600'}>
              <TrendIcon className="size-3 mr-1" />
              {isPositive ? '+' : ''}{trend.value}%
            </Badge>
          </div>
        )}
      </CardHeader>
      <CardContent className="pt-0">
        {subtitle && (
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        )}
        {trend?.label && (
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
            {TrendIcon && <TrendIcon className="size-3" />}
            {trend.label}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function KPICardSkeleton() {
  return (
    <Card className="@container/card">
      <CardHeader>
        <div className="h-4 w-24 bg-muted animate-pulse rounded" />
        <div className="h-8 w-16 bg-muted animate-pulse rounded" />
      </CardHeader>
      <CardContent className="pt-0">
        <div className="h-4 w-32 bg-muted animate-pulse rounded" />
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Dashboard KPIs Server Component
// ============================================================================

async function DashboardKPIs({ psychiatristId }: { psychiatristId: string }) {
  const today = new Date();
  const startOfToday = startOfDay(today);
  const endOfToday = endOfDay(today);

  const [
    totalPatients,
    activePatients,
    newPatientsThisMonth,
    newPatientsPrevMonth,
    todayAppointments,
    upcomingAppointments,
    completedThisMonth,
    completedPrevMonth,
    totalConsultations,
    consultationsThisMonth,
  ] = await Promise.all([
    prisma.patient.count({ where: { psychiatristId } }),
    prisma.patient.count({ where: { psychiatristId, isActive: true } }),
    prisma.patient.count({
      where: { psychiatristId, createdAt: { gte: subMonths(today, 1) } },
    }),
    prisma.patient.count({
      where: {
        psychiatristId,
        createdAt: { gte: subMonths(today, 2), lt: subMonths(today, 1) },
      },
    }),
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
        scheduledAt: { gte: subMonths(today, 1) },
      },
    }),
    prisma.appointment.count({
      where: {
        psychiatristId,
        status: 'COMPLETED',
        scheduledAt: { gte: subMonths(today, 2), lt: subMonths(today, 1) },
      },
    }),
    prisma.consultation.count({ where: { psychiatristId } }),
    prisma.consultation.count({
      where: { psychiatristId, createdAt: { gte: subMonths(today, 1) } },
    }),
  ]);

  const patientGrowth = newPatientsPrevMonth > 0
    ? Math.round(((newPatientsThisMonth - newPatientsPrevMonth) / newPatientsPrevMonth) * 100)
    : newPatientsThisMonth > 0 ? 100 : 0;

  const appointmentGrowth = completedPrevMonth > 0
    ? Math.round(((completedThisMonth - completedPrevMonth) / completedPrevMonth) * 100)
    : completedThisMonth > 0 ? 100 : 0;

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs md:grid-cols-2 lg:grid-cols-4">
      <KPICard
        title="Total Patients"
        value={totalPatients}
        subtitle={`${activePatients} active`}
        icon={<Users className="h-4 w-4" />}
        trend={{
          value: Math.abs(patientGrowth),
          direction: patientGrowth >= 0 ? 'up' : 'down',
          label: `${newPatientsThisMonth} new this month`,
        }}
      />
      <KPICard
        title="Today's Appointments"
        value={todayAppointments}
        subtitle={`${upcomingAppointments} upcoming`}
        icon={<CalendarCheck className="h-4 w-4" />}
        trend={{
          value: Math.abs(appointmentGrowth),
          direction: appointmentGrowth >= 0 ? 'up' : 'down',
          label: `${completedThisMonth} completed this month`,
        }}
      />
      <KPICard
        title="Consultations"
        value={totalConsultations}
        subtitle={`${consultationsThisMonth} this month`}
        icon={<Stethoscope className="h-4 w-4" />}
      />
      <KPICard
        title="New Patients"
        value={newPatientsThisMonth}
        subtitle="This month"
        icon={<UserPlus className="h-4 w-4" />}
        trend={{
          value: Math.abs(patientGrowth),
          direction: patientGrowth >= 0 ? 'up' : 'down',
          label: patientGrowth >= 0 ? 'Growing' : 'Declining',
        }}
      />
    </div>
  );
}

// ============================================================================
// Today's Schedule Component
// ============================================================================

async function TodaySchedule({ psychiatristId }: { psychiatristId: string }) {
  const today = new Date();
  const startOfToday = startOfDay(today);
  const endOfToday = endOfDay(today);

  const appointments = await prisma.appointment.findMany({
    where: {
      psychiatristId,
      scheduledAt: { gte: startOfToday, lte: endOfToday },
      status: { notIn: ['CANCELLED'] },
    },
    orderBy: { scheduledAt: 'asc' },
    include: {
      patient: {
        select: { id: true, firstName: true, lastName: true, phone: true },
      },
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'SCHEDULED': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'CONFIRMED': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
      default: return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Today&apos;s Schedule</CardTitle>
          <CardDescription>{format(today, 'EEEE, MMMM d, yyyy')}</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/appointments">View All</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {appointments.length > 0 ? (
          <div className="space-y-3">
            {appointments.map((apt) => (
              <div
                key={apt.id}
                className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center justify-center bg-muted rounded-lg p-2 min-w-[60px]">
                    <span className="text-sm font-semibold">
                      {format(new Date(apt.scheduledAt), 'HH:mm')}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {apt.duration}min
                    </span>
                  </div>
                  <div>
                    <Link
                      href={`/patients/${apt.patient.id}`}
                      className="font-medium hover:underline"
                    >
                      {apt.patient.firstName} {apt.patient.lastName}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {apt.reasonForVisit || 'General consultation'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={getStatusColor(apt.status)}>
                    {apt.status.replace('_', ' ')}
                  </Badge>
                  <Badge variant="outline">{apt.type.replace('_', ' ')}</Badge>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
            <CalendarCheck className="h-8 w-8 mb-2" />
            <p>No appointments scheduled for today</p>
            <Button variant="link" asChild className="mt-2">
              <Link href="/appointments/new">Schedule an appointment</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Recent Patients Component
// ============================================================================

async function RecentPatients({ psychiatristId }: { psychiatristId: string }) {
  const patients = await prisma.patient.findMany({
    where: { psychiatristId },
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: {
      _count: { select: { consultations: true, appointments: true } },
    },
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Recent Patients</CardTitle>
          <CardDescription>Newly registered patients</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/patients">View All</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {patients.length > 0 ? (
          <div className="space-y-3">
            {patients.map((patient) => (
              <Link
                key={patient.id}
                href={`/patients/${patient.id}`}
                className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
                    {patient.firstName[0]}{patient.lastName[0]}
                  </div>
                  <div>
                    <p className="font-medium">
                      {patient.firstName} {patient.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">{patient.phone}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">
                    {patient._count.consultations} consultations
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Added {formatDistanceToNow(new Date(patient.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
            <Users className="h-8 w-8 mb-2" />
            <p>No patients registered yet</p>
            <Button variant="link" asChild className="mt-2">
              <Link href="/patients/new">Add your first patient</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Practice Pulse Server Component
// ============================================================================

async function PracticePulseData({ psychiatristId }: { psychiatristId: string }) {
  const today = new Date();
  const startOfToday = startOfDay(today);
  const endOfToday = endOfDay(today);

  const [todayAppointments, activeConsultations, recentActivity] = await Promise.all([
    prisma.appointment.count({
      where: {
        psychiatristId,
        scheduledAt: { gte: startOfToday, lte: endOfToday },
        status: { notIn: ['CANCELLED'] },
      },
    }),
    prisma.consultation.count({
      where: {
        psychiatristId,
        status: 'IN_PROGRESS',
      },
    }),
    prisma.patient.count({
      where: {
        psychiatristId,
        createdAt: { gte: startOfToday },
      },
    }),
  ]);

  return (
    <PracticePulseWrapper
      todayAppointments={todayAppointments}
      activeConsultations={activeConsultations}
      recentActivity={recentActivity}
    />
  );
}

// ============================================================================
// Quick Actions Component
// ============================================================================

function QuickActions() {
  const actions = [
    {
      title: 'Add Patient',
      description: 'Register a new patient',
      href: '/patients/new',
      icon: UserPlus,
    },
    {
      title: 'Schedule Appointment',
      description: 'Book a consultation',
      href: '/appointments/new',
      icon: CalendarCheck,
    },
    {
      title: 'Start Consultation',
      description: 'Begin a new session',
      href: '/consultations',
      icon: Stethoscope,
    },
    {
      title: 'AI Assistant',
      description: 'Query patient data',
      href: '/chat',
      icon: TrendingUp,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>Common tasks you can perform</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <action.icon className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium text-sm">{action.title}</p>
                  <p className="text-xs text-muted-foreground">{action.description}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Skeletons
// ============================================================================

function DashboardKPIsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <KPICardSkeleton key={i} />
      ))}
    </div>
  );
}

function CardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="h-5 w-32 bg-muted animate-pulse rounded" />
        <div className="h-4 w-48 bg-muted animate-pulse rounded" />
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-muted animate-pulse rounded" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Main Dashboard Page
// ============================================================================

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'PSYCHIATRIST') {
    redirect('/patient');
  }

  const psychiatristId = session.user.id;

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome back, Dr. {session.user.lastName}!
        </h1>
        <p className="text-muted-foreground">
          Here&apos;s an overview of your practice
        </p>
      </div>

      {/* KPIs */}
      <Suspense fallback={<DashboardKPIsSkeleton />}>
        <DashboardKPIs psychiatristId={psychiatristId} />
      </Suspense>

      {/* Practice Trends Chart */}
      <Suspense fallback={<PracticeTrendChartSkeleton />}>
        <DashboardTrendChart />
      </Suspense>

      {/* Today's Schedule - Full Width */}
      <Suspense fallback={<CardSkeleton />}>
        <TodaySchedule psychiatristId={psychiatristId} />
      </Suspense>

      {/* Recent Patients + Quick Actions + Practice Pulse */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Suspense fallback={<CardSkeleton />}>
          <RecentPatients psychiatristId={psychiatristId} />
        </Suspense>
        <QuickActions />
        <Suspense fallback={<CardSkeleton />}>
          <PracticePulseData psychiatristId={psychiatristId} />
        </Suspense>
      </div>
    </div>
  );
}
