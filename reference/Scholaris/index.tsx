/**
 * Scholaris Product Landing Page
 * @description Main landing page for Scholaris as a product (SaaS)
 */

import { LandingHeader, LandingFooter } from '@/Landing/components/shared'
import { ProductHero } from './components/ProductHero'
import { ProductFeatures } from './components/ProductFeatures'
import { AICapabilities } from './components/AICapabilities'
import { WhyScholaris } from './components/WhyScholaris'
import { PricingTiers } from './components/PricingTiers'
import { ContactDemo } from './components/ContactDemo'

const navItems = [
  { label: 'Features', href: '#features' },
  { label: 'AI', href: '#ai' },
  { label: 'Why Us', href: '#why' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Contact', href: '#contact' },
]

export function ScholarisProdutPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingHeader variant="product" navItems={navItems} />

      <main>
        <ProductHero />
        <ProductFeatures />
        <AICapabilities />
        <WhyScholaris />
        <PricingTiers />
        <ContactDemo />
      </main>

      <LandingFooter variant="product" />
    </div>
  )
}

export default ScholarisProdutPage
