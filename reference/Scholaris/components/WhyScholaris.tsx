/**
 * WhyScholaris Component
 * @description USP and differentiation section for Scholaris Product Landing Page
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
import { cn } from '@/lib/utils'
import { SectionHeading, StaggerContainer, StaggerItem } from '@/Landing/components/shared'

const comparisonFeatures = [
  { feature: 'Complete PhD Lifecycle', scholaris: true, others: false },
  { feature: 'AI Research Assistant', scholaris: true, others: false },
  { feature: 'Federated SaaS Architecture', scholaris: true, others: false },
  { feature: 'White-Label Customization', scholaris: true, others: 'partial' },
  { feature: 'Multi-Role Support (6+ roles)', scholaris: true, others: 'partial' },
  { feature: 'Real-Time Analytics', scholaris: true, others: true },
  { feature: 'Mobile Responsive', scholaris: true, others: true },
  { feature: 'Enterprise Security', scholaris: true, others: 'partial' },
  { feature: 'Dedicated Instance per University', scholaris: true, others: false },
  { feature: 'API Integrations', scholaris: true, others: 'partial' },
]

const usps = [
  {
    icon: <Brain className="size-6" />,
    title: 'AI-First Approach',
    description:
      'Built from the ground up with AI capabilities, not bolted on as an afterthought.',
  },
  {
    icon: <Globe className="size-6" />,
    title: 'True Federated SaaS',
    description:
      'Each university gets isolated infrastructure with complete data sovereignty and control.',
  },
  {
    icon: <Shield className="size-6" />,
    title: 'Academic-Grade Security',
    description:
      'Enterprise security built for academic institutions with compliance certifications.',
  },
  {
    icon: <Users className="size-6" />,
    title: 'Domain Expertise',
    description:
      'Built by a team that understands PhD programs, not generic project management.',
  },
]

const testimonials = [
  {
    quote:
      'Scholaris transformed how we manage our PhD program. The AI features alone have saved our scholars months of work.',
    author: 'Dr. Sarah Chen',
    role: 'Director of Graduate Studies',
    university: 'National University',
  },
  {
    quote:
      'The federated architecture gave us the control we needed while eliminating IT overhead. Implementation was seamless.',
    author: 'Prof. Michael Roberts',
    role: 'Dean of Research',
    university: 'Global Institute of Technology',
  },
  {
    quote:
      'Our scholars love the Acharya AI assistant. It\'s like having a research mentor available 24/7.',
    author: 'Dr. Priya Sharma',
    role: 'PhD Coordinator',
    university: 'Central University',
  },
]

export function WhyScholaris() {
  return (
    <section id="why" className="py-20 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="Why Choose Us"
          badgeIcon={<Star className="size-4" />}
          title="Why Universities Choose"
          titleHighlight="Scholaris"
          description="See how we compare to generic solutions and why leading institutions trust us with their PhD programs."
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
                  <span className="font-bold text-primary">Scholaris</span>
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
              What Universities Say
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
                    <p className="text-xs text-primary">{testimonial.university}</p>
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
