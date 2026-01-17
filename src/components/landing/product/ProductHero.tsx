'use client'

/**
 * ProductHero Component
 * @description Hero section for imanas.ai Product Landing Page
 */

import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, Play, CheckCircle2, Building2, Users, Globe } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { staggerContainer, staggerItem } from '@/components/landing'

const trustIndicators = [
  { icon: <Building2 className="size-4" />, value: '100+', label: 'Clinics' },
  { icon: <Users className="size-4" />, value: '50,000+', label: 'Patients' },
  { icon: <Globe className="size-4" />, value: '20+', label: 'Cities' },
]

export function ProductHero() {
  return (
    <section className="relative min-h-screen overflow-hidden pt-20 lg:pt-24">
      {/* Background */}
      <div className="absolute inset-0 -z-10">
        {/* Gradient mesh */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />

        {/* Animated background pattern */}
        <motion.div
          animate={{
            backgroundPosition: ['0% 0%', '100% 100%'],
          }}
          transition={{ duration: 20, repeat: Infinity, repeatType: 'reverse' }}
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage:
              'radial-gradient(circle at center, currentColor 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* Glowing orbs */}
        <motion.div
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.2, 0.4, 0.2],
            x: [-50, 50, -50],
          }}
          transition={{ duration: 12, repeat: Infinity }}
          className="absolute -left-20 top-1/4 size-[500px] rounded-full bg-primary/20 blur-[100px]"
        />
        <motion.div
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.3, 0.5, 0.3],
            x: [50, -50, 50],
          }}
          transition={{ duration: 15, repeat: Infinity }}
          className="absolute -right-20 bottom-1/4 size-[400px] rounded-full bg-accent/20 blur-[100px]"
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
              <span className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 px-4 py-2 text-sm font-medium">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-primary" />
                </span>
                AI-Powered Mental Healthcare
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              variants={staggerItem}
              className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl xl:text-7xl"
            >
              <span className="block">Transform Your</span>
              <span className="block bg-gradient-to-r from-primary via-primary to-accent bg-clip-text text-transparent">
                Psychiatry Practice
              </span>
              <span className="block">With AI</span>
            </motion.h1>

            {/* Subheadline */}
            <motion.p
              variants={staggerItem}
              className="mt-6 text-lg text-muted-foreground sm:text-xl lg:max-w-xl"
            >
              imanas.ai is the complete platform for psychiatrists to record consultations,
              generate AI summaries, manage patients, and grow their practice with
              intelligent insights.
            </motion.p>

            {/* CTAs */}
            <motion.div
              variants={staggerItem}
              className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center lg:justify-start"
            >
              <Button size="lg" asChild className="gap-2 text-base group">
                <Link href="/register">
                  Start Free Trial
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="gap-2 text-base"
                asChild
              >
                <a href="#features">
                  <Play className="size-4" />
                  See How It Works
                </a>
              </Button>
            </motion.div>

            {/* Trust Indicators */}
            <motion.div variants={staggerItem} className="mt-12">
              <p className="mb-4 text-sm text-muted-foreground">
                Trusted by psychiatrists across India
              </p>
              <div className="flex flex-wrap justify-center gap-8 lg:justify-start">
                {trustIndicators.map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 + index * 0.1 }}
                    className="flex items-center gap-2"
                  >
                    <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                      {item.icon}
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{item.value}</p>
                      <p className="text-xs text-muted-foreground">{item.label}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Key Benefits */}
            <motion.div
              variants={staggerItem}
              className="mt-8 flex flex-wrap justify-center gap-4 lg:justify-start"
            >
              {[
                'AI Consultation Summaries',
                'Voice-to-Text Transcription',
                'HIPAA Compliant',
              ].map((benefit, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 rounded-full bg-muted/50 px-3 py-1.5 text-sm"
                >
                  <CheckCircle2 className="size-4 text-green-500" />
                  {benefit}
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Hero Image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, rotateY: 15 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            transition={{ duration: 1, delay: 0.3 }}
            className="relative perspective-1000"
          >
            <div className="relative rounded-2xl border border-border bg-card/50 p-4 shadow-2xl backdrop-blur">
              <div className="aspect-video rounded-lg bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <div className="size-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                    <Play className="size-8 text-primary" />
                  </div>
                  <p className="text-sm">Platform Demo</p>
                </div>
              </div>
            </div>

            {/* Floating badges */}
            <motion.div
              animate={{ y: [-5, 5, -5] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="absolute -left-4 top-1/4 rounded-xl border border-border bg-card/90 p-3 shadow-lg backdrop-blur lg:-left-8"
            >
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-full bg-green-500/10">
                  <CheckCircle2 className="size-4 text-green-500" />
                </div>
                <div>
                  <p className="text-xs font-medium">99.9% Uptime</p>
                  <p className="text-[10px] text-muted-foreground">Enterprise Grade</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [5, -5, 5] }}
              transition={{ duration: 4, repeat: Infinity }}
              className="absolute -right-4 bottom-1/3 rounded-xl border border-border bg-card/90 p-3 shadow-lg backdrop-blur lg:-right-8"
            >
              <div className="flex items-center gap-2">
                <div className="flex size-8 items-center justify-center rounded-full bg-primary/10">
                  <Users className="size-4 text-primary" />
                </div>
                <div>
                  <p className="text-xs font-medium">Multi-tenant</p>
                  <p className="text-[10px] text-muted-foreground">Your own instance</p>
                </div>
              </div>
            </motion.div>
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
          <span className="text-xs text-muted-foreground">Discover more</span>
          <div className="h-10 w-6 rounded-full border-2 border-muted-foreground/30 p-1">
            <motion.div
              animate={{ y: [0, 12, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="size-2 rounded-full bg-primary"
            />
          </div>
        </motion.div>
      </motion.div>
    </section>
  )
}
