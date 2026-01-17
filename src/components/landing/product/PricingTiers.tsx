'use client'

/**
 * PricingTiers Component
 * @description Pricing section for imanas.ai Product Landing Page
 */

import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Sparkles,
  Building2,
  Rocket,
  Crown,
  ArrowRight,
  HelpCircle,
} from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SectionHeading, StaggerContainer, StaggerItem } from '@/components/landing'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface PricingTier {
  name: string
  icon: React.ReactNode
  description: string
  price: string
  priceNote: string
  features: {
    text: string
    tooltip?: string
    highlighted?: boolean
  }[]
  cta: string
  popular?: boolean
  gradient?: string
}

const pricingTiers: PricingTier[] = [
  {
    name: 'Starter',
    icon: <Rocket className="size-5" />,
    description: 'Perfect for solo practitioners getting started.',
    price: '₹2,999',
    priceNote: 'per month',
    features: [
      { text: 'Up to 100 patients' },
      { text: 'Voice recording & transcription' },
      { text: 'AI consultation summaries' },
      { text: 'Online booking' },
      { text: 'Email support' },
      { text: 'Basic analytics' },
    ],
    cta: 'Start Free Trial',
  },
  {
    name: 'Professional',
    icon: <Building2 className="size-5" />,
    description: 'Full-featured solution for growing practices.',
    price: '₹5,999',
    priceNote: 'per month',
    features: [
      { text: 'Unlimited patients' },
      { text: 'Everything in Starter' },
      { text: 'Payment integration (Razorpay)', highlighted: true },
      { text: 'Revenue analytics dashboard' },
      { text: 'Priority support' },
      { text: 'Custom branding' },
      { text: 'Patient portal' },
      { text: 'WhatsApp notifications' },
    ],
    cta: 'Start Free Trial',
    popular: true,
    gradient: 'from-primary/20 to-accent/20',
  },
  {
    name: 'Enterprise',
    icon: <Crown className="size-5" />,
    description: 'Custom solution for clinics and hospital groups.',
    price: 'Custom',
    priceNote: 'contact for pricing',
    features: [
      { text: 'Multi-doctor support' },
      { text: 'Everything in Professional' },
      { text: 'Dedicated instance', highlighted: true },
      { text: 'White-label solution' },
      { text: 'Custom integrations' },
      { text: 'Dedicated account manager' },
      { text: 'SLA guarantee (99.9%)' },
      { text: 'On-premise option' },
      { text: 'Custom AI training' },
    ],
    cta: 'Contact Sales',
  },
]

const faqs = [
  {
    question: 'Is there a free trial?',
    answer:
      'Yes! We offer a 14-day free trial on Starter and Professional plans. No credit card required.',
  },
  {
    question: 'Can I switch plans later?',
    answer:
      'Absolutely. You can upgrade or downgrade your plan at any time. Changes take effect immediately.',
  },
  {
    question: 'Is my patient data secure?',
    answer:
      'Yes. We use enterprise-grade encryption and are HIPAA compliant. Your data is stored securely in India.',
  },
  {
    question: 'What payment methods do you accept?',
    answer:
      'We accept all major credit/debit cards, UPI, and net banking via Razorpay. Annual plans get 2 months free.',
  },
]

export function PricingTiers() {
  return (
    <section id="pricing" className="bg-muted/30 py-20 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="Pricing"
          badgeIcon={<Sparkles className="size-4" />}
          title="Simple, Transparent"
          titleHighlight="Pricing"
          description="Choose the plan that fits your practice. All plans include core AI features with no hidden fees."
        />

        {/* Pricing Cards */}
        <StaggerContainer className="grid gap-8 lg:grid-cols-3">
          {pricingTiers.map((tier, index) => (
            <StaggerItem key={index}>
              <motion.div
                whileHover={{ y: -8 }}
                className={cn(
                  'relative h-full overflow-hidden rounded-2xl border bg-card transition-all',
                  tier.popular
                    ? 'border-primary shadow-2xl'
                    : 'border-border hover:border-primary/30 hover:shadow-xl'
                )}
              >
                {/* Popular badge */}
                {tier.popular && (
                  <div className="absolute -right-12 top-6 rotate-45 bg-primary px-12 py-1 text-xs font-bold text-primary-foreground">
                    Most Popular
                  </div>
                )}

                {/* Gradient background for popular */}
                {tier.gradient && (
                  <div
                    className={cn(
                      'absolute inset-0 bg-gradient-to-br opacity-50',
                      tier.gradient
                    )}
                  />
                )}

                <div className="relative p-6 lg:p-8">
                  {/* Header */}
                  <div className="mb-6">
                    <div className="mb-4 flex items-center gap-3">
                      <div
                        className={cn(
                          'flex size-10 items-center justify-center rounded-lg',
                          tier.popular
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-foreground'
                        )}
                      >
                        {tier.icon}
                      </div>
                      <h3 className="text-xl font-bold">{tier.name}</h3>
                    </div>
                    <p className="text-sm text-muted-foreground">{tier.description}</p>
                  </div>

                  {/* Price */}
                  <div className="mb-6">
                    <div className="flex items-baseline gap-2">
                      <span className="text-4xl font-bold">{tier.price}</span>
                      <span className="text-muted-foreground">{tier.priceNote}</span>
                    </div>
                  </div>

                  {/* Features */}
                  <ul className="mb-8 space-y-3">
                    <TooltipProvider>
                      {tier.features.map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-start gap-3">
                          <CheckCircle2
                            className={cn(
                              'mt-0.5 size-4 shrink-0',
                              feature.highlighted ? 'text-primary' : 'text-green-500'
                            )}
                          />
                          <span
                            className={cn(
                              'text-sm',
                              feature.highlighted && 'font-medium text-primary'
                            )}
                          >
                            {feature.text}
                            {feature.tooltip && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <HelpCircle className="ml-1 inline size-3 text-muted-foreground" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">{feature.tooltip}</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </span>
                        </li>
                      ))}
                    </TooltipProvider>
                  </ul>

                  {/* CTA */}
                  <Button
                    className={cn('w-full gap-2', tier.popular && 'shadow-lg')}
                    variant={tier.popular ? 'default' : 'outline'}
                    asChild
                  >
                    <Link href={tier.name === 'Enterprise' ? '#contact' : '/register'}>
                      {tier.cta}
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Additional Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-12 text-center"
        >
          <p className="text-muted-foreground">
            All plans include secure cloud hosting, automatic updates, and 24/7 system monitoring.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Need a custom solution?{' '}
            <a href="#contact" className="text-primary hover:underline font-medium">
              Contact our sales team
            </a>
          </p>
        </motion.div>

        {/* FAQs */}
        <div className="mt-20">
          <h3 className="mb-8 text-center text-xl font-bold">
            Frequently Asked Questions
          </h3>
          <div className="mx-auto max-w-3xl grid gap-4 sm:grid-cols-2">
            {faqs.map((faq, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="rounded-xl border border-border bg-card p-5"
              >
                <h4 className="mb-2 font-medium">{faq.question}</h4>
                <p className="text-sm text-muted-foreground">{faq.answer}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
