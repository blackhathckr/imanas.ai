'use client'

/**
 * WhyImanas Component
 * @description USP and differentiation section for imanas.ai Product Landing Page
 */

import { motion } from 'framer-motion'
import {
  CheckCircle2,
  X,
  Star,
  Shield,
  Zap,
  Globe,
  Brain,
  Users,
  Quote,
} from 'lucide-react'
import { SectionHeading, StaggerContainer, StaggerItem } from '@/components/landing'

const comparisonFeatures = [
  { feature: 'AI Consultation Summaries', imanas: true, others: false },
  { feature: 'Voice Recording & Transcription', imanas: true, others: false },
  { feature: 'Multi-tenant Architecture', imanas: true, others: false },
  { feature: 'White-Label Customization', imanas: true, others: 'partial' },
  { feature: 'Patient Portal', imanas: true, others: 'partial' },
  { feature: 'Online Booking', imanas: true, others: true },
  { feature: 'Payment Integration', imanas: true, others: true },
  { feature: 'HIPAA Compliance', imanas: true, others: 'partial' },
  { feature: 'Revenue Analytics', imanas: true, others: false },
  { feature: 'Dedicated Instance per Doctor', imanas: true, others: false },
]

const usps = [
  {
    icon: <Brain className="size-6" />,
    title: 'AI-First Approach',
    description:
      'Built from the ground up with AI capabilities for mental healthcare, not bolted on as an afterthought.',
  },
  {
    icon: <Globe className="size-6" />,
    title: 'Your Own Platform',
    description:
      'Each psychiatrist gets their own branded platform with isolated data and customization options.',
  },
  {
    icon: <Shield className="size-6" />,
    title: 'Healthcare-Grade Security',
    description:
      'Enterprise security built for healthcare with HIPAA compliance and encryption.',
  },
  {
    icon: <Users className="size-6" />,
    title: 'Built for Psychiatrists',
    description:
      'Designed by a team that understands mental healthcare, not generic clinic software.',
  },
]

const testimonials = [
  {
    quote:
      'imanas.ai has transformed my practice. The AI summaries save me hours every week, and my patients love the modern booking experience.',
    author: 'Dr. Priya Sharma',
    role: 'Psychiatrist',
    clinic: 'Mumbai',
  },
  {
    quote:
      'Finally, a platform that understands what psychiatrists need. The voice recording and auto-transcription is a game changer.',
    author: 'Dr. Rahul Mehta',
    role: 'Clinical Psychologist',
    clinic: 'Delhi',
  },
  {
    quote:
      'The patient portal and online booking have increased my appointments by 30%. Highly recommend for any mental health professional.',
    author: 'Dr. Anjali Desai',
    role: 'Psychiatrist',
    clinic: 'Bangalore',
  },
]

export function WhyImanas() {
  return (
    <section id="why" className="py-20 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="Why Choose Us"
          badgeIcon={<Star className="size-4" />}
          title="Why Psychiatrists Choose"
          titleHighlight="imanas.ai"
          description="See how we compare to generic clinic software and why mental health professionals trust us."
        />

        <div className="grid gap-16 lg:gap-20">
          {/* Comparison Table */}
          <div>
            <h3 className="mb-6 text-center text-xl font-bold">
              Feature Comparison
            </h3>
            <div className="overflow-hidden rounded-2xl border border-border">
              {/* Header */}
              <div className="grid grid-cols-3 border-b border-border bg-muted/50">
                <div className="p-4 text-sm font-medium">Feature</div>
                <div className="border-x border-border bg-primary/5 p-4 text-center">
                  <span className="font-bold text-primary">imanas.ai</span>
                </div>
                <div className="p-4 text-center text-sm font-medium text-muted-foreground">
                  Other Solutions
                </div>
              </div>

              {/* Rows */}
              {comparisonFeatures.map((row, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.05 }}
                  className="grid grid-cols-3 border-b border-border last:border-b-0"
                >
                  <div className="p-4 text-sm">{row.feature}</div>
                  <div className="flex items-center justify-center border-x border-border bg-primary/5 p-4">
                    <CheckCircle2 className="size-5 text-green-500" />
                  </div>
                  <div className="flex items-center justify-center p-4">
                    {row.others === true ? (
                      <CheckCircle2 className="size-5 text-green-500" />
                    ) : row.others === 'partial' ? (
                      <span className="rounded-full bg-yellow-500/10 px-2 py-0.5 text-xs text-yellow-600">
                        Partial
                      </span>
                    ) : (
                      <X className="size-5 text-destructive/50" />
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* USPs Grid */}
          <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {usps.map((usp, index) => (
              <StaggerItem key={index}>
                <motion.div
                  whileHover={{ y: -8 }}
                  className="group h-full rounded-2xl border border-border bg-card p-6 transition-all hover:border-primary/30 hover:shadow-xl"
                >
                  <div className="mb-4 flex size-14 items-center justify-center rounded-xl bg-primary/10 text-primary transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                    {usp.icon}
                  </div>
                  <h4 className="mb-2 text-lg font-bold">{usp.title}</h4>
                  <p className="text-sm text-muted-foreground">{usp.description}</p>
                </motion.div>
              </StaggerItem>
            ))}
          </StaggerContainer>

          {/* Testimonials */}
          <div>
            <h3 className="mb-8 text-center text-xl font-bold">
              What Doctors Say
            </h3>
            <div className="grid gap-6 md:grid-cols-3">
              {testimonials.map((testimonial, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="relative rounded-2xl border border-border bg-card p-6"
                >
                  <Quote className="absolute right-4 top-4 size-8 text-muted/20" />
                  <div className="mb-4 flex gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className="size-4 fill-yellow-500 text-yellow-500"
                      />
                    ))}
                  </div>
                  <p className="mb-6 text-sm italic text-muted-foreground">
                    "{testimonial.quote}"
                  </p>
                  <div className="border-t border-border pt-4">
                    <p className="font-medium">{testimonial.author}</p>
                    <p className="text-xs text-muted-foreground">
                      {testimonial.role}
                    </p>
                    <p className="text-xs text-primary">{testimonial.clinic}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
