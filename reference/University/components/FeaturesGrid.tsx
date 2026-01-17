/**
 * FeaturesGrid Component
 * @description Platform features showcase for University Landing Page
 */

import { motion } from 'framer-motion'
import {
  GraduationCap,
  FileCheck,
  Users,
  Calendar,
  MessageSquare,
  Award,
  BookOpen,
  ClipboardList,
  Settings,
  Bell,
  BarChart3,
  Shield,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { SectionHeading, FeatureCard, StaggerContainer, StaggerItem } from '@/Landing/components/shared'

const features = [
  {
    icon: <FileCheck className="size-6" />,
    title: 'Application Management',
    description:
      'Streamlined admissions with online applications, document verification, and automated status tracking.',
  },
  {
    icon: <GraduationCap className="size-6" />,
    title: 'Scholar Lifecycle',
    description:
      'Complete journey management from registration through milestones, coursework, and final submission.',
  },
  {
    icon: <ClipboardList className="size-6" />,
    title: 'Milestone Tracking',
    description:
      'Define and monitor research milestones with customizable workflows and progress indicators.',
  },
  {
    icon: <BookOpen className="size-6" />,
    title: 'Coursework Management',
    description:
      'Manage course registrations, evaluations, and completion tracking for PhD requirements.',
  },
  {
    icon: <Users className="size-6" />,
    title: 'Committee Management',
    description:
      'Form and manage doctoral committees, track member assignments, and schedule reviews.',
  },
  {
    icon: <Calendar className="size-6" />,
    title: 'Viva Scheduling',
    description:
      'Coordinate oral examinations with automated scheduling, panel management, and result tracking.',
  },
  {
    icon: <MessageSquare className="size-6" />,
    title: 'Communication Hub',
    description:
      'Centralized messaging between scholars, guides, and administrators with notification system.',
  },
  {
    icon: <Bell className="size-6" />,
    title: 'Smart Notifications',
    description:
      'Automated reminders for deadlines, reviews, and important milestones to keep everyone on track.',
  },
  {
    icon: <BarChart3 className="size-6" />,
    title: 'Analytics Dashboard',
    description:
      'Comprehensive insights into program metrics, scholar progress, and departmental performance.',
  },
  {
    icon: <Award className="size-6" />,
    title: 'Convocation Management',
    description:
      'Streamline PhD award reviews, convocation ceremonies, and certificate generation.',
  },
  {
    icon: <Settings className="size-6" />,
    title: 'Flexible Configuration',
    description:
      'Customize workflows, forms, and processes to match your university\'s unique requirements.',
  },
  {
    icon: <Shield className="size-6" />,
    title: 'Secure & Compliant',
    description:
      'Enterprise-grade security with role-based access control and data protection compliance.',
  },
]

export function FeaturesGrid() {
  return (
    <section id="features" className="py-20 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="Platform Features"
          badgeIcon={<GraduationCap className="size-4" />}
          title="Everything You Need to"
          titleHighlight="Digitize PhD Programs"
          description="A comprehensive suite of tools designed to streamline every aspect of doctoral education management."
        />

        <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {features.map((feature, index) => (
            <StaggerItem key={index}>
              <FeatureCard
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
                variant="default"
              />
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
          className="mt-16 text-center"
        >
          <p className="text-muted-foreground">
            And many more features to discover.{' '}
            <a href="#ai" className="text-primary hover:underline font-medium">
              See how AI enhances everything →
            </a>
          </p>
        </motion.div>
      </div>
    </section>
  )
}

// Alternative compact features display
export function FeaturesCompact() {
  const compactFeatures = features.slice(0, 6)

  return (
    <section className="bg-muted/30 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {compactFeatures.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="flex gap-4"
            >
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                {feature.icon}
              </div>
              <div>
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
