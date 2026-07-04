"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Building2,
  Users,
  LogOut,
  Shield,
  Sun,
  Moon,
  User,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useTheme } from "@/components/admin/theme-provider"

const links = [
  { href: "/superadmin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/superadmin/businesses", label: "Businesses", icon: Building2 },
  { href: "/superadmin/users", label: "Users", icon: Users },
  { href: "/superadmin/profile", label: "Profile", icon: User },
]

export function SuperAdminSidebar() {
  const pathname = usePathname()
  const { theme, toggle } = useTheme()

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-border bg-sidebar">
      <div className="flex items-center gap-3 border-b border-border px-6 py-5">
        <Shield className="h-7 w-7 text-primary" />
        <div>
          <p className="text-sm font-semibold text-primary-text">KSWMS</p>
          <p className="text-xs text-muted-text">Superadmin Panel</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {links.map((link) => {
          const Icon = link.icon
          const active = pathname === link.href
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-primary-bg text-primary"
                  : "text-secondary-text hover:bg-sidebar-hover hover:text-primary-text",
              )}
            >
              <Icon className="h-4 w-4" />
              {link.label}
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-border p-3 space-y-1">
        <button
          onClick={toggle}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-secondary-text transition-colors hover:bg-sidebar-hover hover:text-primary-text"
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
          {theme === "dark" ? "Light Mode" : "Dark Mode"}
        </button>

        <a
          href="/superadmin/login"
          onClick={async (e) => {
            e.preventDefault()
            await fetch("/api/superadmin/logout", { method: "POST" })
            window.location.href = "/superadmin/login"
          }}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-secondary-text transition-colors hover:bg-sidebar-hover hover:text-primary-text"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </a>
      </div>
    </aside>
  )
}
