"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  Calendar,
  Stethoscope,
  MessageSquare,
  Settings,
  Brain,
  IndianRupee,
  BookOpen,
  Key,
  BarChart3,
  Clock,
  User,
  Palette,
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

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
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

// Navigation items for psychiatrist
const navPsychiatrist = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Patients",
    url: "/patients",
    icon: Users,
  },
  {
    title: "Appointments",
    url: "/appointments",
    icon: Calendar,
  },
  {
    title: "Consultations",
    url: "/consultations",
    icon: Stethoscope,
  },
  {
    title: "Revenue",
    url: "/revenue",
    icon: IndianRupee,
  },
  {
    title: "AI Assistant",
    url: "/chat",
    icon: MessageSquare,
  },
  {
    title: "Knowledge Base",
    url: "/knowledge-base",
    icon: BookOpen,
  },
]

// Configuration navigation with sub-items
const navConfiguration = [
  {
    title: "Configuration",
    url: "/settings",
    icon: Settings,
    items: [
      {
        title: "Practice",
        url: "/settings/practice",
        icon: Clock,
      },
      {
        title: "Profile",
        url: "/settings/profile",
        icon: User,
      },
      {
        title: "API Keys",
        url: "/settings/api-keys",
        icon: Key,
      },
      {
        title: "Usage",
        url: "/settings/usage",
        icon: BarChart3,
      },
      {
        title: "Preferences",
        url: "/settings/preferences",
        icon: Palette,
      },
    ],
  },
]

export function AppSidebar({ user, ...props }: AppSidebarProps) {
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
  const navMainWithActive = navPsychiatrist.map((item) => ({
    ...item,
    isActive: pathname === item.url || pathname?.startsWith(`${item.url}/`),
  }))

  const navConfigWithActive = navConfiguration.map((item) => ({
    ...item,
    isActive: pathname?.startsWith('/settings'),
    items: item.items?.map((subItem) => ({
      ...subItem,
      isActive: pathname === subItem.url,
    })),
  }))

  // Combine navigation
  const finalNavMain = [...navMainWithActive, ...navConfigWithActive]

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
              <Link href="/dashboard">
                <div className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg">
                  <Brain className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">imanas.ai</span>
                  <span className="truncate text-xs text-muted-foreground">
                    Mental Healthcare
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
