'use client'

/**
 * ProductFeatures Component
 * @description Bento grid features showcase for imanas.ai Product Landing Page
 */

import { motion } from 'framer-motion'
import {
  Brain,
  Users,
  BarChart3,
  Shield,
  Globe,
  Layers,
  Clock,
  Smartphone,
  Lock,
  Palette,
  Mic,
  Calendar,
  CreditCard,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { SectionHeading, BentoCard, StaggerContainer, StaggerItem } from '@/components/landing'

interface Feature {
  icon: LucideIcon
  title: string
  description: string
  size: 'sm' | 'md' | 'lg'
  gradient: string
  span?: string
}

const features: Feature[] = [
  {
    icon: Mic,
    title: 'AI Consultation Recording',
    description:
      'Record patient consultations with automatic transcription and AI-powered summary generation.',
    size: 'lg',
    gradient: 'bg-gradient-to-br from-purple-500/10 to-blue-500/10',
    span: 'lg:col-span-2',
  },
  {
    icon: Brain,
    title: 'Smart Summaries',
    description:
      'Get AI-generated consultation summaries with key insights and treatment notes.',
    size: 'md',
    gradient: 'bg-gradient-to-br from-primary/10 to-accent/10',
  },
  {
    icon: Users,
    title: 'Patient Management',
    description:
      'Complete patient records, history tracking, and appointment management.',
    size: 'md',
    gradient: 'bg-gradient-to-br from-green-500/10 to-emerald-500/10',
  },
  {
    icon: Globe,
    title: 'Multi-tenant Architecture',
    description:
      'Each psychiatrist gets their own isolated instance with complete data privacy.',
    size: 'md',
    gradient: 'bg-gradient-to-br from-blue-500/10 to-cyan-500/10',
  },
  {
    icon: BarChart3,
    title: 'Revenue Analytics',
    description:
      'Track earnings, payments, and financial insights with comprehensive dashboards.',
    size: 'lg',
    gradient: 'bg-gradient-to-br from-orange-500/10 to-yellow-500/10',
    span: 'lg:col-span-2',
  },
  {
    icon: Shield,
    title: 'HIPAA Compliant',
    description:
      'Enterprise-grade security with encryption and healthcare compliance standards.',
    size: 'md',
    gradient: 'bg-gradient-to-br from-red-500/10 to-pink-500/10',
  },
  {
    icon: Palette,
    title: 'White-Label Ready',
    description:
      'Customize branding, themes, and domains to match your clinic identity.',
    size: 'md',
    gradient: 'bg-gradient-to-br from-violet-500/10 to-purple-500/10',
  },
  {
    icon: Calendar,
    title: 'Online Booking',
    description:
      'Let patients book appointments online with automated reminders and confirmations.',
    size: 'md',
    gradient: 'bg-gradient-to-br from-amber-500/10 to-orange-500/10',
  },
  {
    icon: CreditCard,
    title: 'Payment Integration',
    description:
      'Accept payments via Razorpay with automatic invoicing and receipt generation.',
    size: 'md',
    gradient: 'bg-gradient-to-br from-sky-500/10 to-blue-500/10',
  },
  {
    icon: Smartphone,
    title: 'Mobile Responsive',
    description:
      'Access from anywhere on any device with a fully responsive design.',
    size: 'md',
    gradient: 'bg-gradient-to-br from-teal-500/10 to-green-500/10',
  },
  {
    icon: Clock,
    title: 'Quick Setup',
    description:
      'Get up and running in minutes. We handle the technical setup for you.',
    size: 'md',
    gradient: 'bg-gradient-to-br from-indigo-500/10 to-violet-500/10',
  },
  {
    icon: Lock,
    title: 'Data Privacy',
    description:
      'Patient data is encrypted and stored securely with complete audit trails.',
    size: 'md',
    gradient: 'bg-gradient-to-br from-rose-500/10 to-red-500/10',
  },
]

export function ProductFeatures() {
  return (
    <section id="features" className="py-20 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="Platform Features"
          badgeIcon={<Layers className="size-4" />}
          title="Everything Psychiatrists Need"
          titleHighlight="Built-In"
          description="A comprehensive platform designed to streamline your practice with AI-powered tools and enterprise-grade features."
        />

        {/* Bento Grid */}
        <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => (
            <StaggerItem
              key={index}
              className={cn(
                feature.span,
                feature.size === 'lg' && 'sm:col-span-2'
              )}
            >
              <BentoCard
                icon={feature.icon}
                title={feature.title}
                description={feature.description}
                size={feature.size}
                gradient={feature.gradient}
                className="h-full"
              />
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Integration logos placeholder */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
          className="mt-16 text-center"
        >
          <p className="mb-6 text-sm text-muted-foreground">
            Integrates with your existing tools
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 opacity-50">
            {['Razorpay', 'Google Calendar', 'WhatsApp', 'Zoom', 'Email'].map((tool) => (
              <div
                key={tool}
                className="rounded-lg border border-border bg-muted/30 px-6 py-3 text-sm font-medium"
              >
                {tool}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
