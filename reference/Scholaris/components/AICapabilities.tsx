/**
 * AICapabilities Component
 * @description AI capabilities deep-dive for Scholaris Product Landing Page
 */

import { motion } from 'framer-motion'
import {
  Brain,
  Sparkles,
  Lightbulb,
  BookOpen,
  FlaskConical,
  FileText,
  MessageSquare,
  Zap,
  Target,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Clock,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SectionHeading, StaggerContainer, StaggerItem } from '@/Landing/components/shared'

const aiCapabilities = [
  {
    icon: <Lightbulb className="size-5" />,
    title: 'Research Topic Generation',
    description: 'Generate innovative research topics based on current trends and literature gaps.',
  },
  {
    icon: <Target className="size-5" />,
    title: 'Topic Validation',
    description: 'Validate uniqueness against existing research with Shodhganga integration.',
  },
  {
    icon: <BookOpen className="size-5" />,
    title: 'Literature Review',
    description: 'AI-powered summaries and insights from relevant academic publications.',
  },
  {
    icon: <FlaskConical className="size-5" />,
    title: 'Hypothesis Generation',
    description: 'Generate null and alternative hypotheses with testing methodologies.',
  },
  {
    icon: <FileText className="size-5" />,
    title: 'Proposal Drafting',
    description: 'AI-assisted proposal writing with structured templates.',
  },
  {
    icon: <Zap className="size-5" />,
    title: 'Test Data Generation',
    description: 'Generate sample datasets for methodology testing.',
  },
  {
    icon: <FileText className="size-5" />,
    title: 'Thesis Skeleton',
    description: 'Create structured thesis outlines tailored to research.',
  },
  {
    icon: <MessageSquare className="size-5" />,
    title: 'Viva Preparation',
    description: 'AI-predicted defense questions based on thesis content.',
  },
]

const comparisonData = [
  { metric: 'Research Planning Time', without: '4-6 weeks', with: '3-5 days', improvement: '80%' },
  { metric: 'Literature Review', without: '2-3 months', with: '2-3 weeks', improvement: '75%' },
  { metric: 'Proposal Drafting', without: '3-4 weeks', with: '1 week', improvement: '70%' },
  { metric: 'Viva Preparation', without: '2-3 weeks', with: '2-3 days', improvement: '85%' },
]

export function AICapabilities() {
  return (
    <section id="ai" className="relative overflow-hidden bg-muted/30 py-20 lg:py-32">
      {/* Background */}
      <div className="absolute inset-0 -z-10">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.2, 0.1],
          }}
          transition={{ duration: 10, repeat: Infinity }}
          className="absolute left-1/4 top-1/4 size-[600px] rounded-full bg-primary/20 blur-[120px]"
        />
        <motion.div
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.15, 0.25, 0.15],
          }}
          transition={{ duration: 12, repeat: Infinity }}
          className="absolute bottom-1/4 right-1/4 size-[500px] rounded-full bg-accent/20 blur-[120px]"
        />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="AI-Powered"
          badgeIcon={<Brain className="size-4" />}
          title="Accelerate Research with"
          titleHighlight="Acharya AI"
          description="Our proprietary AI engine is designed specifically for academic research, helping scholars work smarter, not harder."
        />

        <div className="grid gap-16 lg:grid-cols-2 lg:gap-20">
          {/* Left: AI Capabilities Grid */}
          <div>
            <h3 className="mb-6 text-xl font-bold">AI-Powered Capabilities</h3>
            <StaggerContainer className="grid gap-4 sm:grid-cols-2">
              {aiCapabilities.map((capability, index) => (
                <StaggerItem key={index}>
                  <motion.div
                    whileHover={{ scale: 1.02, x: 4 }}
                    className="group flex gap-4 rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/30 hover:shadow-md"
                  >
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                      {capability.icon}
                    </div>
                    <div>
                      <h4 className="font-medium">{capability.title}</h4>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {capability.description}
                      </p>
                    </div>
                  </motion.div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>

          {/* Right: Comparison & Benefits */}
          <div>
            <h3 className="mb-6 text-xl font-bold">The AI Advantage</h3>

            {/* Comparison Table */}
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <div className="grid grid-cols-4 gap-4 border-b border-border bg-muted/50 p-4 text-sm font-medium">
                <div>Task</div>
                <div className="text-center text-destructive">Without AI</div>
                <div className="text-center text-green-500">With AI</div>
                <div className="text-center">Saved</div>
              </div>
              {comparisonData.map((row, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="grid grid-cols-4 gap-4 border-b border-border p-4 text-sm last:border-b-0"
                >
                  <div className="font-medium">{row.metric}</div>
                  <div className="text-center text-muted-foreground">{row.without}</div>
                  <div className="text-center text-green-500 font-medium">{row.with}</div>
                  <div className="text-center">
                    <span className="rounded-full bg-green-500/10 px-2 py-0.5 text-xs font-bold text-green-500">
                      {row.improvement} faster
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Key Stats */}
            <div className="mt-6 grid grid-cols-3 gap-4">
              {[
                { icon: <TrendingUp />, value: '3x', label: 'Faster Research' },
                { icon: <Clock />, value: '500+', label: 'Hours Saved/Year' },
                { icon: <Users />, value: '94%', label: 'User Satisfaction' },
              ].map((stat, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className="rounded-xl border border-border bg-card p-4 text-center"
                >
                  <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    {stat.icon}
                  </div>
                  <p className="text-2xl font-bold text-primary">{stat.value}</p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* AI Chat Demo */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="mt-16 mx-auto max-w-4xl"
        >
          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5 p-8 lg:p-10">
            <div className="flex items-start gap-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Sparkles className="size-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold">Meet Acharya AI</h3>
                <p className="mt-2 text-muted-foreground">
                  Your intelligent research companion that understands academic context,
                  respects research ethics, and provides actionable insights throughout
                  the PhD journey.
                </p>

                <div className="mt-6 space-y-3">
                  <div className="rounded-lg bg-background/50 p-4 text-sm">
                    <p className="text-muted-foreground italic">
                      "Generate 5 research topics in machine learning for sustainable agriculture"
                    </p>
                  </div>
                  <div className="rounded-lg border border-primary/20 bg-background/80 p-4">
                    <p className="text-sm">
                      Based on current trends and literature gaps, here are 5 promising research areas:
                    </p>
                    <ul className="mt-2 space-y-1.5 text-sm">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="size-4 text-green-500" />
                        Precision crop yield prediction using satellite imagery and deep learning
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="size-4 text-green-500" />
                        Automated pest detection with edge computing for remote farms
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="size-4 text-green-500" />
                        Water optimization using reinforcement learning in irrigation systems
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Zap className="size-4 text-primary" />
                    Powered by Mistral AI
                  </div>
                  <Button size="sm" asChild className="gap-2">
                    <a href="#contact">
                      See Full Demo
                      <ArrowRight className="size-4" />
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Disclaimer */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-8 text-center"
        >
          <p className="inline-flex items-center gap-2 rounded-full bg-muted/50 px-4 py-2 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 text-green-500" />
            AI assists research while maintaining academic integrity and ethics
          </p>
        </motion.div>
      </div>
    </section>
  )
}
