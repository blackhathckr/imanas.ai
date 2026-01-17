'use client'

/**
 * BookingProcess Component
 * @description How it works section for Psychiatrist Instance Landing Page
 */

import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import {
  Zap,
  Calendar,
  Video,
  FileText,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { SectionHeading, StaggerContainer, StaggerItem } from '@/components/landing'

const benefits = [
  {
    icon: <Zap className="size-6" />,
    title: 'Quick Booking',
    value: '2 min',
    description: 'Book appointment in minutes',
  },
  {
    icon: <Calendar className="size-6" />,
    title: 'Flexible Times',
    value: '7 days',
    description: 'Available throughout the week',
  },
  {
    icon: <Video className="size-6" />,
    title: 'Video Option',
    value: 'Online',
    description: 'Consult from anywhere',
  },
  {
    icon: <FileText className="size-6" />,
    title: 'Digital Records',
    value: '100%',
    description: 'Access anytime via portal',
  },
]

const steps = [
  {
    step: '01',
    title: 'Book Online',
    description: 'Choose your preferred date and time slot from our online calendar.',
  },
  {
    step: '02',
    title: 'Confirm & Pay',
    description: 'Complete your booking with secure online payment via Razorpay.',
  },
  {
    step: '03',
    title: 'Get Reminder',
    description: 'Receive confirmation and reminder notifications before your appointment.',
  },
  {
    step: '04',
    title: 'Consult',
    description: 'Visit the clinic or join video call at your scheduled time.',
  },
]

export function BookingProcess() {
  const containerRef = useRef<HTMLDivElement>(null)
  const isInView = useInView(containerRef, { once: true, margin: '-100px' })

  return (
    <section id="booking" className="relative py-20 lg:py-32">
      {/* Background */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-background via-muted/30 to-background" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="How It Works"
          badgeIcon={<Zap className="size-4" />}
          title="Easy Appointment"
          titleHighlight="Booking"
          description="Book your consultation in just a few simple steps. We've made the process as easy as possible."
        />

        {/* Benefits Stats */}
        <StaggerContainer className="mb-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit, index) => (
            <StaggerItem key={index}>
              <motion.div
                whileHover={{ scale: 1.05, y: -8 }}
                className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 text-center transition-all hover:shadow-xl"
              >
                {/* Background gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-teal-500/5 to-cyan-500/5 opacity-0 transition-opacity group-hover:opacity-100" />

                <div className="relative">
                  <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-xl bg-teal-500/10 text-teal-500 transition-all group-hover:bg-teal-500 group-hover:text-white">
                    {benefit.icon}
                  </div>
                  <motion.p
                    initial={{ scale: 0.5, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1, type: 'spring' }}
                    className="text-3xl font-bold text-teal-500"
                  >
                    {benefit.value}
                  </motion.p>
                  <p className="mt-1 font-medium">{benefit.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {benefit.description}
                  </p>
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* Steps Timeline */}
        <div ref={containerRef}>
          <h3 className="mb-8 text-center text-2xl font-bold">
            Simple 4-Step Process
          </h3>
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-4 top-0 hidden h-full w-0.5 bg-gradient-to-b from-teal-500 via-teal-500/50 to-teal-500 lg:left-1/2 lg:block lg:-translate-x-1/2" />

            <div className="space-y-8 lg:space-y-0">
              {steps.map((step, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: index * 0.15 }}
                  className={`relative flex flex-col lg:flex-row ${index % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'}`}
                >
                  {/* Step number */}
                  <div className="absolute left-0 flex size-9 items-center justify-center rounded-full border-4 border-background bg-teal-500 text-sm font-bold text-white lg:left-1/2 lg:-translate-x-1/2">
                    {index + 1}
                  </div>

                  {/* Content */}
                  <div
                    className={`ml-14 rounded-xl border border-border bg-card p-5 lg:ml-0 lg:w-[calc(50%-2rem)] ${index % 2 === 0 ? 'lg:mr-auto lg:pr-8' : 'lg:ml-auto lg:pl-8'}`}
                  >
                    <span className="text-xs font-bold text-teal-500 uppercase tracking-wider">
                      Step {step.step}
                    </span>
                    <h4 className="mt-1 text-lg font-bold">{step.title}</h4>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
          className="mt-16 text-center"
        >
          <Button size="lg" asChild className="gap-2 bg-teal-500 hover:bg-teal-600">
            <Link href="/patient/book">
              Book Your Appointment Now
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </motion.div>
      </div>
    </section>
  )
}
