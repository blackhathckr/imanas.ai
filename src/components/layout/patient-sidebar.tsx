"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Calendar,
  History,
  FileText,
  Settings,
  Brain,
} from "lucide-react"

import { NavMain } from "@/components/layout/nav-main"
import { NavUser } from "@/components/layout/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

interface PatientSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user?: {
    id: string
    email: string
    firstName: string
    lastName: string
    avatar?: string | null
    role: string
    phone?: string | null
  }
}

// Navigation items for patient
const navPatient = [
  {
    title: "Dashboard",
    url: "/patient",
    icon: LayoutDashboard,
  },
  {
    title: "Book Appointment",
    url: "/patient/book",
    icon: Calendar,
  },
  {
    title: "My Appointments",
    url: "/patient/appointments",
    icon: History,
  },
  {
    title: "Consultations",
    url: "/patient/consultations",
    icon: FileText,
  },
]

// Settings navigation
const navSettings = [
  {
    title: "Settings",
    url: "/patient/settings",
    icon: Settings,
  },
]

export function PatientSidebar({ user, ...props }: PatientSidebarProps) {
  const pathname = usePathname()

  // Format user data for NavUser component
  const userData = user ? {
    name: `${user.firstName} ${user.lastName}`,
    email: user.email,
    avatar: user.avatar || undefined,
    role: user.role,
  } : {
    name: "Guest",
    email: "guest@example.com",
    avatar: undefined,
  }

  // Add active state to nav items
  const navMainWithActive = navPatient.map((item) => ({
    ...item,
    isActive: item.url === '/patient'
      ? pathname === '/patient'
      : pathname === item.url || pathname?.startsWith(`${item.url}/`),
  }))

  const navSettingsWithActive = navSettings.map((item) => ({
    ...item,
    isActive: pathname === item.url || pathname?.startsWith(`${item.url}/`),
  }))

  // Combine navigation
  const finalNavMain = [...navMainWithActive, ...navSettingsWithActive]

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              size="lg"
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link href="/patient">
                <div className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg">
                  <Brain className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">imanas.ai</span>
                  <span className="truncate text-xs text-muted-foreground">
                    Patient Portal
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={finalNavMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
    </Sidebar>
  )
}
