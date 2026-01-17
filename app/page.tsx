/**
 * imanas.ai Product Landing Page
 *
 * Main landing page showcasing the AI-powered mental healthcare platform.
 */

import {
  LandingHeader,
  LandingFooter,
  ProductHero,
  ProductFeatures,
  AICapabilities,
  WhyImanas,
  PricingTiers,
  ContactDemo,
} from '@/components/landing'

const navItems = [
  { label: 'Features', href: '#features' },
  { label: 'AI', href: '#ai' },
  { label: 'Why Us', href: '#why' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Contact', href: '#contact' },
]

export const metadata = {
  title: 'imanas.ai - AI-Powered Mental Healthcare Platform',
  description: 'Transform your psychiatry practice with AI-powered consultation recording, transcription, smart summaries, and intelligent patient insights.',
  keywords: ['mental health', 'psychiatry', 'AI', 'transcription', 'healthcare', 'patient management'],
}

export default function ProductLandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingHeader variant="product" navItems={navItems} />
      <main>
        <ProductHero />
        <ProductFeatures />
        <AICapabilities />
        <WhyImanas />
        <PricingTiers />
        <ContactDemo />
      </main>
      <LandingFooter variant="product" />
    </div>
  )
}
