'use client'

import Link from 'next/link'
import { Target, Mail, Phone, Twitter, Linkedin, Github } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FooterLink {
  label: string
  href: string
}

interface FooterSection {
  title: string
  links: FooterLink[]
}

const sections: FooterSection[] = [
  {
    title: 'Platform',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'Smart Features', href: '#smart' },
      { label: 'For Teams', href: '#roles' },
      { label: 'Benefits', href: '#benefits' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Documentation', href: '#' },
      { label: 'Help Center', href: '#' },
      { label: 'Blog', href: '#' },
      { label: 'Case Studies', href: '#' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About imanas.ai', href: '#' },
      { label: 'Careers', href: '#' },
      { label: 'Contact', href: '#' },
      { label: 'Partners', href: '#' },
    ],
  },
]

interface LandingFooterProps {
  variant?: 'product' | 'instance'
  clinicName?: string
}

export function LandingFooter({
  variant = 'product',
  clinicName,
}: LandingFooterProps) {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Main Footer Content */}
        <div className="grid gap-8 lg:grid-cols-5">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary">
                <Target className="size-5 text-white" />
              </div>
              <div>
                <span className="text-xl font-bold">
                  {variant === 'instance' && clinicName ? clinicName : 'imanas.ai'}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {variant === 'instance' ? 'Mental Healthcare' : 'AI-Powered Healthcare Platform'}
                </span>
              </div>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              {variant === 'university'
                ? 'Providing compassionate mental healthcare with modern technology. Your well-being is our priority.'
                : 'Transform your psychiatry practice with AI-powered consultation recording, transcription, and intelligent patient insights.'}
            </p>

            {/* Contact Info */}
            <div className="mt-6 space-y-2">
              <a
                href="mailto:contact@imanas.ai"
                className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <Mail className="size-4" />
                contact@imanas.ai
              </a>
              {/* <a
                href="tel:+1234567890"
                className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <Phone className="size-4" />
                +1 (234) 567-890
              </a> */}
            </div>

            {/* Social Links */}
            <div className="mt-6 flex gap-3">
              {[
                { icon: Twitter, href: '#', label: 'Twitter' },
                { icon: Linkedin, href: '#', label: 'LinkedIn' },
                { icon: Github, href: '#', label: 'GitHub' },
              ].map((social, i) => (
                <a
                  key={i}
                  href={social.href}
                  aria-label={social.label}
                  className="flex size-9 items-center justify-center rounded-full bg-muted transition-all hover:bg-primary hover:text-primary-foreground"
                >
                  <social.icon className="size-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Links Grid */}
          <div className="grid gap-8 sm:grid-cols-3 lg:col-span-3">
            {sections.map((section) => (
              <div key={section.title}>
                <h3 className="text-sm font-semibold uppercase tracking-wider">
                  {section.title}
                </h3>
                <ul className="mt-4 space-y-2">
                  {section.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 md:flex-row">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} {variant === 'instance' && clinicName ? clinicName : 'imanas.ai'}. All rights reserved.
            {variant === 'instance' && (
              <span className="ml-2">
                Powered by <a href="/" className="text-primary hover:underline">imanas.ai</a>
              </span>
            )}
          </p>

          <div className="flex gap-6 text-sm text-muted-foreground">
            <a href="#" className="transition-colors hover:text-foreground">
              Privacy
            </a>
            <a href="#" className="transition-colors hover:text-foreground">
              Terms
            </a>
            <a href="#" className="transition-colors hover:text-foreground">
              Cookies
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
