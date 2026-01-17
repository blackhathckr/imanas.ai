/**
 * AIShowcase Component
 * @description Acharya AI features showcase for University Landing Page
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
  CheckCircle2,
  ArrowRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SectionHeading, StaggerContainer, StaggerItem } from '@/Landing/components/shared'

const aiFeatures = [
  {
    icon: <Lightbulb className="size-5" />,
    title: 'Research Topic Generation',
    description: 'Generate innovative research topics based on trends, gaps in literature, and your area of interest.',
    color: 'from-amber-500/20 to-orange-500/20',
  },
  {
    icon: <CheckCircle2 className="size-5" />,
    title: 'Topic Validation',
    description: 'Validate your research topic against existing literature with Shodhganga integration.',
    color: 'from-green-500/20 to-emerald-500/20',
  },
  {
    icon: <BookOpen className="size-5" />,
    title: 'Literature Review Assistance',
    description: 'Get AI-powered summaries and insights from relevant academic papers and publications.',
    color: 'from-blue-500/20 to-cyan-500/20',
  },
  {
    icon: <FlaskConical className="size-5" />,
    title: 'Hypothesis Generation',
    description: 'Generate null and alternative hypotheses with appropriate testing methodologies.',
    color: 'from-purple-500/20 to-violet-500/20',
  },
  {
    icon: <FileText className="size-5" />,
    title: 'Research Proposal Drafting',
    description: 'AI-assisted proposal writing with structured templates and content suggestions.',
    color: 'from-pink-500/20 to-rose-500/20',
  },
  {
    icon: <Zap className="size-5" />,
    title: 'Test Data Generation',
    description: 'Generate sample datasets for testing your research methodology and analysis.',
    color: 'from-yellow-500/20 to-amber-500/20',
  },
  {
    icon: <FileText className="size-5" />,
    title: 'Thesis Skeleton',
    description: 'Create a structured thesis outline with chapters and sections tailored to your research.',
    color: 'from-indigo-500/20 to-blue-500/20',
  },
  {
    icon: <MessageSquare className="size-5" />,
    title: 'Viva Question Prediction',
    description: 'Prepare for your defense with AI-predicted questions based on your thesis content.',
    color: 'from-teal-500/20 to-cyan-500/20',
  },
]

export function AIShowcase() {
  return (
    <section id="ai" className="relative overflow-hidden py-20 lg:py-32">
      {/* Background */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-b from-muted/50 via-background to-background" />
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 10, repeat: Infinity }}
          className="absolute left-1/2 top-1/2 size-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/5 blur-3xl"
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
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5">
              <Brain className="size-4 text-primary" />
              <span className="text-sm font-medium text-primary">Powered by AI</span>
            </div>

            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              Meet{' '}
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Acharya AI
              </span>
            </h2>

            <p className="mt-4 text-lg text-muted-foreground">
              Your intelligent research companion. Acharya AI assists scholars throughout
              their PhD journey with cutting-edge AI capabilities designed specifically
              for academic research.
            </p>

            {/* AI Chat Preview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-lg"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
                  <Sparkles className="size-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Acharya AI</p>
                  <p className="text-xs text-muted-foreground">Research Assistant</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-sm text-muted-foreground">
                    "Help me generate research topics in machine learning for healthcare"
                  </p>
                </div>
                <div className="rounded-lg bg-primary/5 border border-primary/10 p-3">
                  <p className="text-sm">
                    I've identified 5 trending research areas combining ML and healthcare:
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <span className="size-1.5 rounded-full bg-primary" />
                      Predictive diagnostics using deep learning
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="size-1.5 rounded-full bg-primary" />
                      Personalized treatment recommendations
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="size-1.5 rounded-full bg-primary" />
                      Medical image analysis automation
                    </li>
                  </ul>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                <span>Streaming response...</span>
                <span className="flex items-center gap-1">
                  <Zap className="size-3 text-primary" />
                  Powered by Mistral
                </span>
              </div>
            </motion.div>

            {/* Daily Insights */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 }}
              className="mt-6 flex items-center gap-4 rounded-xl border border-border bg-muted/30 p-4"
            >
              <div className="flex size-12 items-center justify-center rounded-full bg-accent/10">
                <Lightbulb className="size-6 text-accent" />
              </div>
              <div>
                <p className="font-medium">Daily AI Insights</p>
                <p className="text-sm text-muted-foreground">
                  Get personalized research tips and productivity suggestions every day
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
                  className={cn(
                    'group relative overflow-hidden rounded-xl border border-border p-5 transition-all duration-300',
                    'hover:border-primary/30 hover:shadow-lg'
                  )}
                >
                  {/* Gradient background */}
                  <div
                    className={cn(
                      'absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100',
                      `bg-gradient-to-br ${feature.color}`
                    )}
                  />

                  <div className="relative">
                    <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-all group-hover:bg-primary group-hover:text-primary-foreground">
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
            All AI features are designed to assist, not replace, academic rigor and research ethics
          </div>
        </motion.div>
      </div>
    </section>
  )
}
