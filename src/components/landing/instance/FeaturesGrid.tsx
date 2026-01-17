'use client'

/**
 * FeaturesGrid Component
 * @description Services showcase for Psychiatrist Instance Landing Page
 */

import { motion } from 'framer-motion'
import {
  Brain,
  Heart,
  Users,
  Calendar,
  MessageSquare,
  Video,
  Pill,
  Clock,
  Shield,
  Stethoscope,
  FileText,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { SectionHeading, FeatureCard, StaggerContainer, StaggerItem } from '@/components/landing'

interface Service {
  icon: LucideIcon
  title: string
  description: string
}

const services: Service[] = [
  {
    icon: Brain,
    title: 'Anxiety & Depression',
    description:
      'Expert treatment for anxiety disorders, depression, and mood-related conditions with personalized care plans.',
  },
  {
    icon: Heart,
    title: 'Stress Management',
    description:
      'Learn effective techniques to manage work stress, burnout, and life pressures for better mental health.',
  },
  {
    icon: Users,
    title: 'Relationship Counseling',
    description:
      'Guidance for couples and families dealing with communication issues, conflicts, and emotional challenges.',
  },
  {
    icon: Pill,
    title: 'Medication Management',
    description:
      'Careful evaluation and management of psychiatric medications with regular follow-ups and adjustments.',
  },
  {
    icon: Video,
    title: 'Video Consultations',
    description:
      'Convenient online consultations from the comfort of your home with the same quality of care.',
  },
  {
    icon: Calendar,
    title: 'Easy Booking',
    description:
      'Book appointments online 24/7. Choose your preferred time slot and get instant confirmation.',
  },
  {
    icon: MessageSquare,
    title: 'Follow-up Support',
    description:
      'Continuous support between sessions with secure messaging and timely responses.',
  },
  {
    icon: Clock,
    title: 'Flexible Timings',
    description:
      'Morning, evening, and weekend appointments available to fit your busy schedule.',
  },
  {
    icon: Stethoscope,
    title: 'Comprehensive Assessment',
    description:
      'Thorough psychological evaluation to understand your unique needs and create effective treatment plans.',
  },
  {
    icon: FileText,
    title: 'Treatment Records',
    description:
      'Access your consultation history, prescriptions, and treatment progress through our patient portal.',
  },
  {
    icon: Shield,
    title: 'Complete Privacy',
    description:
      'Your information is completely confidential. We follow strict privacy and security standards.',
  },
  {
    icon: Sparkles,
    title: 'Holistic Approach',
    description:
      'Combining therapy, medication, and lifestyle changes for comprehensive mental wellness.',
  },
]

export function FeaturesGrid() {
  return (
    <section id="services" className="py-20 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="Our Services"
          badgeIcon={<Heart className="size-4" />}
          title="Comprehensive Mental"
          titleHighlight="Healthcare Services"
          description="We offer a wide range of mental health services tailored to your unique needs, delivered with compassion and expertise."
        />

        <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {services.map((service, index) => (
            <StaggerItem key={index}>
              <FeatureCard
                icon={service.icon}
                title={service.title}
                description={service.description}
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
            Have questions about our services?{' '}
            <a href="#contact" className="text-teal-500 hover:underline font-medium">
              Contact us for more information →
            </a>
          </p>
        </motion.div>
      </div>
    </section>
  )
}
