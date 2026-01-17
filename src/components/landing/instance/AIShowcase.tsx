'use client'

/**
 * AIShowcase Component
 * @description AI benefits showcase for Patient Landing Page
 */

import { motion } from 'framer-motion'
import {
  Brain,
  Sparkles,
  FileText,
  MessageSquare,
  Zap,
  CheckCircle2,
  Clock,
  Shield,
  Bell,
  Calendar,
} from 'lucide-react'
import { SectionHeading, StaggerContainer, StaggerItem } from '@/components/landing'

const aiFeatures = [
  {
    icon: <FileText className="size-5" />,
    title: 'Consultation Summaries',
    description: 'Receive clear summaries of your sessions highlighting key points and next steps.',
    color: 'from-teal-500/20 to-cyan-500/20',
  },
  {
    icon: <Bell className="size-5" />,
    title: 'Smart Reminders',
    description: 'Get timely reminders for appointments, medications, and follow-ups.',
    color: 'from-green-500/20 to-emerald-500/20',
  },
  {
    icon: <Calendar className="size-5" />,
    title: 'Easy Scheduling',
    description: 'Book and reschedule appointments instantly with our smart booking system.',
    color: 'from-blue-500/20 to-cyan-500/20',
  },
  {
    icon: <MessageSquare className="size-5" />,
    title: 'Secure Messaging',
    description: 'Communicate with your doctor between sessions through our secure platform.',
    color: 'from-purple-500/20 to-violet-500/20',
  },
  {
    icon: <Clock className="size-5" />,
    title: 'Progress Tracking',
    description: 'Monitor your mental health journey with visual progress indicators.',
    color: 'from-orange-500/20 to-amber-500/20',
  },
  {
    icon: <Shield className="size-5" />,
    title: 'Privacy First',
    description: 'Your health information is encrypted and completely confidential.',
    color: 'from-red-500/20 to-pink-500/20',
  },
]

export function AIShowcase() {
  return (
    <section id="technology" className="relative overflow-hidden py-20 lg:py-32">
      {/* Background */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-b from-muted/50 via-background to-background" />
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 10, repeat: Infinity }}
          className="absolute left-1/2 top-1/2 size-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-500/5 blur-3xl"
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-16 lg:grid-cols-2 lg:gap-20">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            {/* Badge */}
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal-500/20 bg-teal-500/5 px-4 py-1.5">
              <Brain className="size-4 text-teal-500" />
              <span className="text-sm font-medium text-teal-600">Modern Technology</span>
            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Experience{' '}
              <span className="bg-gradient-to-r from-teal-500 to-cyan-500 bg-clip-text text-transparent">
                Seamless Care
              </span>
            </h2>

            <p className="mt-4 text-lg text-muted-foreground">
              Our platform uses modern technology to enhance your healthcare experience.
              From easy booking to secure communication, everything is designed with your
              comfort and convenience in mind.
            </p>

            {/* Benefits Preview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-lg"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="flex size-10 items-center justify-center rounded-full bg-teal-500/10">
                  <Sparkles className="size-5 text-teal-500" />
                </div>
                <div>
                  <p className="font-medium">Patient Portal</p>
                  <p className="text-xs text-muted-foreground">Your health dashboard</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-lg bg-muted/50 p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Next Appointment</span>
                    <span className="font-medium text-teal-500">Tomorrow, 10:00 AM</span>
                  </div>
                </div>
                <div className="rounded-lg border border-teal-500/20 bg-teal-500/5 p-3">
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="size-4 text-green-500" />
                    <span>Prescription ready for pickup</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Quick Stats */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 }}
              className="mt-6 flex items-center gap-4 rounded-xl border border-border bg-muted/30 p-4"
            >
              <div className="flex size-12 items-center justify-center rounded-full bg-teal-500/10">
                <Zap className="size-6 text-teal-500" />
              </div>
              <div>
                <p className="font-medium">Quick & Easy</p>
                <p className="text-sm text-muted-foreground">
                  Book appointments in under 2 minutes
                </p>
              </div>
            </motion.div>
          </motion.div>

          {/* Right Features Grid */}
          <StaggerContainer className="grid gap-4 sm:grid-cols-2">
            {aiFeatures.map((feature, index) => (
              <StaggerItem key={index}>
                <motion.div
                  whileHover={{ scale: 1.02, y: -4 }}
                  className="group relative overflow-hidden rounded-xl border border-border p-5 transition-all duration-300 hover:border-teal-500/30 hover:shadow-lg"
                >
                  {/* Gradient background */}
                  <div
                    className={`absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 bg-gradient-to-br ${feature.color}`}
                  />

                  <div className="relative">
                    <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-teal-500/10 text-teal-500 transition-all group-hover:bg-teal-500 group-hover:text-white">
                      {feature.icon}
                    </div>
                    <h3 className="font-semibold">{feature.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </motion.div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>

        {/* Bottom Note */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6 }}
          className="mt-16 text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full bg-muted/50 px-4 py-2 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 text-green-500" />
            Your data is secure and private. We never share your information.
          </div>
        </motion.div>
      </div>
    </section>
  )
}
