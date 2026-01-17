/**
 * RoleUseCases Component
 * @description Role-based use cases showcase for University Landing Page
 */

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield,
  GraduationCap,
  Users,
  BookOpen,
  ClipboardCheck,
  FileText,
  BarChart3,
  Calendar,
  MessageSquare,
  Settings,
  Award,
  Video,
  Brain,
  Target,
  CheckCircle2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { SectionHeading } from '@/Landing/components/shared'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface RoleData {
  id: string
  label: string
  icon: React.ReactNode
  title: string
  description: string
  features: {
    icon: React.ReactNode
    title: string
    description: string
  }[]
}

const roles: RoleData[] = [
  {
    id: 'admin',
    label: 'Admin',
    icon: <Shield className="size-4" />,
    title: 'University Administration',
    description:
      'Complete control over the PhD program with powerful management tools and analytics.',
    features: [
      {
        icon: <Users className="size-5" />,
        title: 'User Management',
        description: 'Manage scholars, faculty, and staff with role-based access control.',
      },
      {
        icon: <Settings className="size-5" />,
        title: 'System Configuration',
        description: 'Customize workflows, forms, milestones, and program requirements.',
      },
      {
        icon: <BarChart3 className="size-5" />,
        title: 'Analytics Dashboard',
        description: 'Real-time insights into program metrics and scholar progress.',
      },
      {
        icon: <Award className="size-5" />,
        title: 'Convocation Management',
        description: 'Manage PhD awards, ceremonies, and certificate generation.',
      },
    ],
  },
  {
    id: 'scholar',
    label: 'Scholar',
    icon: <GraduationCap className="size-4" />,
    title: 'PhD Scholars',
    description:
      'AI-powered tools and comprehensive tracking for every step of the research journey.',
    features: [
      {
        icon: <Brain className="size-5" />,
        title: 'Acharya AI Assistant',
        description: 'AI-powered research support for topics, hypotheses, and thesis writing.',
      },
      {
        icon: <Target className="size-5" />,
        title: 'Milestone Tracking',
        description: 'Visual progress tracking with deadlines and completion status.',
      },
      {
        icon: <BookOpen className="size-5" />,
        title: 'Coursework Management',
        description: 'Register for courses, track credits, and manage evaluations.',
      },
      {
        icon: <FileText className="size-5" />,
        title: 'Publication Tracking',
        description: 'Log publications, achievements, and research contributions.',
      },
    ],
  },
  {
    id: 'guide',
    label: 'Guide',
    icon: <Users className="size-4" />,
    title: 'Research Guides',
    description:
      'Supervise and mentor scholars with efficient tracking and communication tools.',
    features: [
      {
        icon: <Users className="size-5" />,
        title: 'Scholar Management',
        description: 'View and manage all assigned scholars in one dashboard.',
      },
      {
        icon: <ClipboardCheck className="size-5" />,
        title: 'Milestone Reviews',
        description: 'Conduct and document milestone reviews with structured feedback.',
      },
      {
        icon: <MessageSquare className="size-5" />,
        title: 'Communication',
        description: 'Direct messaging with scholars and committee members.',
      },
      {
        icon: <Calendar className="size-5" />,
        title: 'Committee Coordination',
        description: 'Form and manage doctoral committees for each scholar.',
      },
    ],
  },
  {
    id: 'coordinator',
    label: 'PhD Coordinator',
    icon: <ClipboardCheck className="size-4" />,
    title: 'PhD Coordinators',
    description:
      'Oversee program operations with comprehensive visibility and management tools.',
    features: [
      {
        icon: <BarChart3 className="size-5" />,
        title: 'Program Overview',
        description: 'Complete visibility into all scholars across departments.',
      },
      {
        icon: <Award className="size-5" />,
        title: 'Award Reviews',
        description: 'Review and process PhD award recommendations.',
      },
      {
        icon: <CheckCircle2 className="size-5" />,
        title: 'Compliance Tracking',
        description: 'Ensure all scholars meet program requirements and deadlines.',
      },
      {
        icon: <FileText className="size-5" />,
        title: 'Report Generation',
        description: 'Generate program reports and analytics for stakeholders.',
      },
    ],
  },
  {
    id: 'faculty',
    label: 'Faculty',
    icon: <BookOpen className="size-4" />,
    title: 'Faculty Members',
    description:
      'Teach, evaluate, and participate in doctoral committees with streamlined tools.',
    features: [
      {
        icon: <Video className="size-5" />,
        title: 'Virtual Classrooms',
        description: 'Conduct online sessions with integrated video conferencing.',
      },
      {
        icon: <ClipboardCheck className="size-5" />,
        title: 'Milestone Panels',
        description: 'Serve on review panels and provide structured evaluations.',
      },
      {
        icon: <FileText className="size-5" />,
        title: 'Coursework Vivas',
        description: 'Conduct and evaluate coursework oral examinations.',
      },
      {
        icon: <Calendar className="size-5" />,
        title: 'Session Planning',
        description: 'Schedule and manage teaching sessions and office hours.',
      },
    ],
  },
  {
    id: 'applicant',
    label: 'Applicant',
    icon: <FileText className="size-4" />,
    title: 'PhD Applicants',
    description:
      'Simple, transparent application process with real-time status tracking.',
    features: [
      {
        icon: <FileText className="size-5" />,
        title: 'Online Application',
        description: 'Submit applications with document uploads and form completion.',
      },
      {
        icon: <Target className="size-5" />,
        title: 'Status Tracking',
        description: 'Real-time updates on application status through every stage.',
      },
      {
        icon: <Calendar className="size-5" />,
        title: 'Exam Scheduling',
        description: 'View entrance test and viva schedules with reminders.',
      },
      {
        icon: <CheckCircle2 className="size-5" />,
        title: 'Payment Management',
        description: 'Secure online payment processing for application fees.',
      },
    ],
  },
]

export function RoleUseCases() {
  const [activeRole, setActiveRole] = useState('scholar')

  return (
    <section id="roles" className="py-20 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="For Everyone"
          badgeIcon={<Users className="size-4" />}
          title="Designed for Every"
          titleHighlight="Stakeholder"
          description="Whether you're an administrator, scholar, guide, or faculty member, Scholaris has the tools you need."
        />

        <Tabs
          value={activeRole}
          onValueChange={setActiveRole}
          className="w-full"
        >
          {/* Role Tabs */}
          <TabsList className="mx-auto mb-12 flex h-auto flex-wrap justify-center gap-2 bg-transparent p-0">
            {roles.map((role) => (
              <TabsTrigger
                key={role.id}
                value={role.id}
                className={cn(
                  'flex items-center gap-2 rounded-full border px-4 py-2.5 transition-all',
                  'data-[state=inactive]:border-border data-[state=inactive]:bg-background',
                  'data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground'
                )}
              >
                {role.icon}
                <span className="hidden sm:inline">{role.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Role Content */}
          {roles.map((role) => (
            <TabsContent key={role.id} value={role.id} className="mt-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={role.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="grid gap-8 lg:grid-cols-2"
                >
                  {/* Role Info */}
                  <div className="rounded-2xl bg-gradient-to-br from-primary/5 to-accent/5 p-8 lg:p-10">
                    <div className="mb-6 inline-flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                      {role.icon}
                    </div>
                    <h3 className="text-2xl font-bold lg:text-3xl">{role.title}</h3>
                    <p className="mt-3 text-muted-foreground">{role.description}</p>

                    {/* Stats/highlights could go here */}
                    <div className="mt-8 grid grid-cols-2 gap-4">
                      <div className="rounded-xl bg-background/50 p-4">
                        <p className="text-2xl font-bold text-primary">100%</p>
                        <p className="text-sm text-muted-foreground">Digital Workflow</p>
                      </div>
                      <div className="rounded-xl bg-background/50 p-4">
                        <p className="text-2xl font-bold text-primary">24/7</p>
                        <p className="text-sm text-muted-foreground">Access Available</p>
                      </div>
                    </div>
                  </div>

                  {/* Features Grid */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {role.features.map((feature, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="group rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/30 hover:shadow-md"
                      >
                        <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                          {feature.icon}
                        </div>
                        <h4 className="font-semibold">{feature.title}</h4>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {feature.description}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  )
}
