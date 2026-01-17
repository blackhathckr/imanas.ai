'use client'

/**
 * ContactSection Component
 * @description Contact information for Psychiatrist Instance Landing Page
 */

import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Calendar,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ContactSectionProps {
  clinicName?: string
  doctorName?: string
  address?: string
  phone?: string
  email?: string
  workingHours?: { days: string; time: string }[]
}

export function ContactSection({
  clinicName = 'MindCare Clinic',
  doctorName = 'Dr. Sharma',
  address = '123 Healthcare Avenue, Medical District, Mumbai - 400001',
  phone = '+91 98765 43210',
  email = 'contact@mindcareclinic.in',
  workingHours = [
    { days: 'Monday - Friday', time: '10:00 AM - 7:00 PM' },
    { days: 'Saturday', time: '10:00 AM - 2:00 PM' },
    { days: 'Sunday', time: 'Closed' },
  ],
}: ContactSectionProps) {
  return (
    <section id="contact" className="relative py-20 lg:py-32 bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left: Content */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-teal-500/10 px-4 py-2 text-sm font-medium text-teal-600">
              <MapPin className="size-4" />
              Visit Us
            </span>

            <h2 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to Start Your
              <br />
              <span className="bg-gradient-to-r from-teal-500 to-cyan-500 bg-clip-text text-transparent">
                Healing Journey?
              </span>
            </h2>

            <p className="mt-4 text-lg text-muted-foreground">
              Book your first appointment today or reach out to us with any questions.
              We&apos;re here to help you every step of the way.
            </p>

            <div className="mt-8 space-y-6">
              {/* Address */}
              <div className="flex items-start gap-4">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-500">
                  <MapPin className="size-6" />
                </div>
                <div>
                  <h3 className="font-semibold">{clinicName}</h3>
                  <p className="text-sm text-muted-foreground">{address}</p>
                </div>
              </div>

              {/* Phone */}
              <a
                href={`tel:${phone.replace(/\s/g, '')}`}
                className="flex items-start gap-4 group"
              >
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-green-500/10 text-green-500 transition-colors group-hover:bg-green-500 group-hover:text-white">
                  <Phone className="size-6" />
                </div>
                <div>
                  <h3 className="font-semibold">Phone</h3>
                  <p className="text-sm text-muted-foreground">{phone}</p>
                </div>
              </a>

              {/* Email */}
              <a
                href={`mailto:${email}`}
                className="flex items-start gap-4 group"
              >
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500 transition-colors group-hover:bg-blue-500 group-hover:text-white">
                  <Mail className="size-6" />
                </div>
                <div>
                  <h3 className="font-semibold">Email</h3>
                  <p className="text-sm text-muted-foreground">{email}</p>
                </div>
              </a>
            </div>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Button size="lg" asChild className="gap-2 group bg-teal-500 hover:bg-teal-600">
                <Link href="/patient/book">
                  <Calendar className="size-5" />
                  Book Appointment
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href={`tel:${phone.replace(/\s/g, '')}`}>
                  <Phone className="size-4 mr-2" />
                  Call Now
                </a>
              </Button>
            </div>
          </motion.div>

          {/* Right: Working Hours Card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <div className="rounded-2xl border border-border bg-card p-8 shadow-lg">
              <div className="flex items-center gap-3 mb-6">
                <div className="flex size-12 items-center justify-center rounded-xl bg-teal-500/10 text-teal-500">
                  <Clock className="size-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold">Working Hours</h3>
                  <p className="text-sm text-muted-foreground">When you can visit us</p>
                </div>
              </div>

              <div className="space-y-4">
                {workingHours.map((schedule, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-lg bg-muted/50 px-4 py-3"
                  >
                    <span className="font-medium">{schedule.days}</span>
                    <span className={schedule.time === 'Closed' ? 'text-red-500' : 'text-teal-500'}>
                      {schedule.time}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-6 rounded-xl bg-teal-500/10 p-4">
                <p className="text-sm">
                  <strong className="text-teal-600">Note:</strong> Video consultations
                  are available during all working hours. Emergency consultations can
                  be arranged outside regular hours.
                </p>
              </div>

              {/* Map Placeholder */}
              <div className="mt-6 h-48 rounded-xl bg-muted flex items-center justify-center border border-dashed border-border">
                <div className="text-center text-muted-foreground">
                  <MapPin className="size-8 mx-auto mb-2" />
                  <p className="text-sm">Map Integration</p>
                  <p className="text-xs">Coming Soon</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
