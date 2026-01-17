/**
 * Psychiatrist Instance Landing Page
 *
 * Landing page for individual psychiatrist instances.
 * This is what patients see when they visit a psychiatrist's hosted platform.
 */

import {
  LandingHeader,
  LandingFooter,
  InstanceHero,
  InstanceFeatures,
  InstanceAIShowcase,
  BookingProcess,
  ContactSection,
} from '@/components/landing'

const navItems = [
  { label: 'Services', href: '#services' },
  { label: 'Technology', href: '#technology' },
  { label: 'Booking', href: '#booking' },
  { label: 'Contact', href: '#contact' },
]

// TODO: In production, these would come from the database based on the instance
const instanceConfig = {
  doctorName: 'Dr. Sharma',
  specialization: 'Psychiatrist & Mental Health Specialist',
  clinicName: 'MindCare Clinic',
  address: '123 Healthcare Avenue, Medical District, Mumbai - 400001',
  phone: '+91 98765 43210',
  email: 'contact@mindcareclinic.in',
  workingHours: [
    { days: 'Monday - Friday', time: '10:00 AM - 7:00 PM' },
    { days: 'Saturday', time: '10:00 AM - 2:00 PM' },
    { days: 'Sunday', time: 'Closed' },
  ],
}

export const metadata = {
  title: `${instanceConfig.clinicName} - ${instanceConfig.doctorName}`,
  description: `Book an appointment with ${instanceConfig.doctorName}, ${instanceConfig.specialization}. Online and in-person consultations available.`,
}

export default function InstanceLandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingHeader variant="instance" navItems={navItems} clinicName={instanceConfig.clinicName} />
      <main>
        <InstanceHero />
        <InstanceFeatures />
        <InstanceAIShowcase />
        <BookingProcess />
        <ContactSection
          clinicName={instanceConfig.clinicName}
          doctorName={instanceConfig.doctorName}
          address={instanceConfig.address}
          phone={instanceConfig.phone}
          email={instanceConfig.email}
          workingHours={instanceConfig.workingHours}
        />
      </main>
      <LandingFooter variant="instance" clinicName={instanceConfig.clinicName} />
    </div>
  )
}
