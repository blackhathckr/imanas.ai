'use client'

/**
 * HeroSection Component
 * @description Hero section for Psychiatrist Instance Landing Page
 */

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Play, Sparkles, Users, Award, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { staggerContainer, staggerItem } from '@/components/landing'

export function HeroSection() {
  return (
    <section className="relative min-h-screen overflow-hidden pt-20 lg:pt-24">
      {/* Background Elements */}
      <div className="absolute inset-0 -z-10">
        {/* Gradient mesh */}
        <div className="absolute inset-0 bg-gradient-to-br from-teal-500/5 via-transparent to-cyan-500/5" />

        {/* Animated grid */}
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage:
              'linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />

        {/* Floating orbs */}
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute left-1/4 top-1/4 size-96 rounded-full bg-teal-500/10 blur-3xl"
        />
        <motion.div
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.2, 0.4, 0.2],
          }}
          transition={{ duration: 10, repeat: Infinity }}
          className="absolute bottom-1/4 right-1/4 size-80 rounded-full bg-cyan-500/10 blur-3xl"
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Content */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="text-center lg:text-left"
          >
            {/* Badge */}
            <motion.div variants={staggerItem} className="mb-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-teal-500/20 bg-teal-500/5 px-4 py-1.5 text-sm font-medium text-teal-600">
                <Sparkles className="size-4" />
                Compassionate Mental Healthcare
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              variants={staggerItem}
              className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl xl:text-7xl"
            >
              Your Mental{' '}
              <span className="relative">
                <span className="bg-gradient-to-r from-teal-500 via-teal-500 to-cyan-500 bg-clip-text text-transparent">
                  Wellness Journey
                </span>
                <motion.span
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 0.8, delay: 0.5 }}
                  className="absolute -bottom-2 left-0 h-1 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-full"
                />
              </span>{' '}
              Starts Here
            </motion.h1>

            {/* Subheadline */}
            <motion.p
              variants={staggerItem}
              className="mt-6 text-lg text-muted-foreground sm:text-xl lg:max-w-xl"
            >
              Book your appointment with our expert psychiatrist. Experience compassionate care
              with modern technology - online consultations, easy booking, and personalized treatment.
            </motion.p>

            {/* CTAs */}
            <motion.div
              variants={staggerItem}
              className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center lg:justify-start"
            >
              <Button size="lg" asChild className="gap-2 text-base bg-teal-500 hover:bg-teal-600">
                <Link href="/patient/book">
                  Book Appointment
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="gap-2 text-base"
                asChild
              >
                <a href="#services">
                  <Play className="size-4" />
                  Our Services
                </a>
              </Button>
            </motion.div>

            {/* Stats */}
            <motion.div
              variants={staggerItem}
              className="mt-12 grid grid-cols-3 gap-6 border-t border-border pt-8 lg:max-w-lg"
            >
              {[
                { icon: Users, value: '1000+', label: 'Happy Patients' },
                { icon: Award, value: '15+', label: 'Years Experience' },
                { icon: Calendar, value: '98%', label: 'Satisfaction Rate' },
              ].map((stat, index) => (
                <div key={index} className="text-center lg:text-left">
                  <stat.icon className="mx-auto mb-2 size-5 text-teal-500 lg:mx-0" />
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <div className="text-xs text-muted-foreground">
                    {stat.label}
                  </div>
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Hero Image */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="relative"
          >
            <div className="relative rounded-2xl border border-border bg-card/50 p-6 shadow-2xl backdrop-blur">
              <div className="aspect-square rounded-xl bg-gradient-to-br from-teal-500/20 to-cyan-500/20 flex items-center justify-center">
                <div className="text-center text-muted-foreground p-8">
                  <div className="size-24 mx-auto mb-6 rounded-full bg-teal-500/10 flex items-center justify-center">
                    <Users className="size-12 text-teal-500" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">Dr. Sharma</h3>
                  <p className="text-sm">Psychiatrist & Mental Health Specialist</p>
                  <p className="text-xs mt-2">MBBS, MD (Psychiatry)</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="flex flex-col items-center gap-2"
        >
          <span className="text-xs text-muted-foreground">Scroll to explore</span>
          <div className="h-10 w-6 rounded-full border-2 border-muted-foreground/30 p-1">
            <motion.div
              animate={{ y: [0, 12, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="size-2 rounded-full bg-teal-500"
            />
          </div>
        </motion.div>
      </motion.div>
    </section>
  )
}
