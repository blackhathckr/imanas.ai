/**
 * ProductFeatures Component
 * @description Bento grid features showcase for Scholaris Product Landing Page
 */

import { motion } from 'framer-motion'
import {
  Brain,
  Users,
  BarChart3,
  Shield,
  Zap,
  Globe,
  Layers,
  Clock,
  Smartphone,
  Cloud,
  Lock,
  Palette,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { SectionHeading, BentoCard, StaggerContainer, StaggerItem } from '@/Landing/components/shared'

const features = [
  {
    icon: <Brain className="size-6" />,
    title: 'AI-Powered Research',
    description:
      'Acharya AI provides intelligent assistance for research topic generation, literature review, and thesis writing.',
    size: 'lg' as const,
    gradient: 'bg-gradient-to-br from-purple-500/10 to-blue-500/10',
    span: 'lg:col-span-2',
  },
  {
    icon: <Layers className="size-6" />,
    title: 'Complete PhD Lifecycle',
    description:
      'Manage everything from application to convocation in one unified platform.',
    size: 'md' as const,
    gradient: 'bg-gradient-to-br from-primary/10 to-accent/10',
  },
  {
    icon: <Users className="size-6" />,
    title: 'Multi-Role Support',
    description:
      'Tailored experiences for administrators, scholars, guides, coordinators, and faculty.',
    size: 'md' as const,
    gradient: 'bg-gradient-to-br from-green-500/10 to-emerald-500/10',
  },
  {
    icon: <Globe className="size-6" />,
    title: 'Federated Architecture',
    description:
      'Each university gets their own isolated instance with complete data sovereignty.',
    size: 'md' as const,
    gradient: 'bg-gradient-to-br from-blue-500/10 to-cyan-500/10',
  },
  {
    icon: <BarChart3 className="size-6" />,
    title: 'Real-Time Analytics',
    description:
      'Comprehensive dashboards with insights into program metrics and scholar progress.',
    size: 'lg' as const,
    gradient: 'bg-gradient-to-br from-orange-500/10 to-yellow-500/10',
    span: 'lg:col-span-2',
  },
  {
    icon: <Shield className="size-6" />,
    title: 'Enterprise Security',
    description:
      'Role-based access control, encryption, and compliance with data protection standards.',
    size: 'md' as const,
    gradient: 'bg-gradient-to-br from-red-500/10 to-pink-500/10',
  },
  {
    icon: <Palette className="size-6" />,
    title: 'White-Label Ready',
    description:
      'Customize branding, themes, and domains to match your university identity.',
    size: 'md' as const,
    gradient: 'bg-gradient-to-br from-violet-500/10 to-purple-500/10',
  },
  {
    icon: <Zap className="size-6" />,
    title: 'Automated Workflows',
    description:
      'Smart notifications, reminders, and automated status updates keep everyone on track.',
    size: 'md' as const,
    gradient: 'bg-gradient-to-br from-amber-500/10 to-orange-500/10',
  },
  {
    icon: <Cloud className="size-6" />,
    title: 'Cloud-Native',
    description:
      'Scalable infrastructure with 99.9% uptime guarantee and automatic backups.',
    size: 'md' as const,
    gradient: 'bg-gradient-to-br from-sky-500/10 to-blue-500/10',
  },
  {
    icon: <Smartphone className="size-6" />,
    title: 'Mobile Responsive',
    description:
      'Access from anywhere on any device with a fully responsive design.',
    size: 'md' as const,
    gradient: 'bg-gradient-to-br from-teal-500/10 to-green-500/10',
  },
  {
    icon: <Clock className="size-6" />,
    title: 'Quick Deployment',
    description:
      'Get up and running in days, not months. We handle the setup and migration.',
    size: 'md' as const,
    gradient: 'bg-gradient-to-br from-indigo-500/10 to-violet-500/10',
  },
  {
    icon: <Lock className="size-6" />,
    title: 'Data Privacy',
    description:
      'GDPR compliant with data residency options and complete audit trails.',
    size: 'md' as const,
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
          title="Everything Universities Need"
          titleHighlight="Built-In"
          description="A comprehensive platform designed to digitize and streamline PhD program management with enterprise-grade features."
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
            {['Zoom', 'Gmail', 'Slack', 'Notion', 'GitHub'].map((tool) => (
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
