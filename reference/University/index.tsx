/**
 * University Landing Page
 * @description Main landing page for universities using Scholaris
 */

import { LandingHeader, LandingFooter } from '@/Landing/components/shared'
import { HeroSection } from './components/HeroSection'
import { FeaturesGrid } from './components/FeaturesGrid'
import { AIShowcase } from './components/AIShowcase'
import { RoleUseCases } from './components/RoleUseCases'
import { DigitizationBenefits } from './components/DigitizationBenefits'

const navItems = [
  { label: 'Features', href: '#features' },
  { label: 'AI', href: '#ai' },
  { label: 'Roles', href: '#roles' },
  { label: 'Benefits', href: '#benefits' },
]

export function UniversityLandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingHeader variant="university" navItems={navItems} />

      <main>
        <HeroSection />
        <FeaturesGrid />
        <AIShowcase />
        <RoleUseCases />
        <DigitizationBenefits />
      </main>

      <LandingFooter variant="university" universityName="University" />
    </div>
  )
}

export default UniversityLandingPage
