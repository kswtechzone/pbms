"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Scissors,
  Users,
  Calendar,
  ShoppingCart,
  LogOut,
  Store,
  Sun,
  Moon,
  User,
  BarChart3,
  Building2,
  ClipboardCheck,
  UserCog,
  Image as ImageIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useTheme } from "@/components/admin/theme-provider"
import { useState } from "react"
import { getPermissions } from "@/lib/permissions"

export function AdminSidebar() {
  const pathname = usePathname()
  const { theme, toggle } = useTheme()

  const perms = getPermissions("admin")

  const [activeTab, setActiveTab] = useState<"business" | "sales">(() => {
    if (pathname.startsWith("/admin/profile") || pathname.startsWith("/admin/staff") || pathname.startsWith("/admin/attendance")) return "business"
    return "sales"
  })

  const businessProfileItems = [
    ...(perms.canManageBusiness ? [{ href: "/admin/profile", label: "Profile", icon: User }] : []),
    ...(perms.canManageStaff ? [{ href: "/admin/staff", label: "Staff", icon: Users }] : []),
    ...(perms.canViewAttendance ? [{ href: "/admin/attendance", label: "Attendance", icon: ClipboardCheck }] : []),
    ...(perms.canManageUsers ? [{ href: "/admin/users", label: "Users", icon: UserCog }] : []),
  ]

  const salesItems = [
    ...(perms.canViewAnalytics ? [{ href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard }] : []),
    ...(perms.canManageServices ? [{ href: "/admin/services", label: "Services", icon: Scissors }] : []),
    ...(perms.canManageServices ? [{ href: "/admin/gallery", label: "Gallery", icon: ImageIcon }] : []),
    ...(perms.canManageBookings ? [{ href: "/admin/bookings", label: "Bookings", icon: Calendar }] : []),
    ...(perms.canAccessPos ? [{ href: "/admin/pos", label: "POS", icon: ShoppingCart }] : []),
  ]

  const currentItems = activeTab === "business" ? businessProfileItems : salesItems

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-border bg-sidebar">
      <div className="flex items-center gap-2 border-b border-border px-4 py-4">
        <Store className="h-6 w-6 shrink-0 text-primary" />
        <div className="truncate">
          <p className="text-sm font-semibold text-primary-text">KSWMS</p>
          <p className="text-[10px] text-muted-text">Management System</p>
        </div>
      </div>

      <div className="flex flex-1">
        <div className="flex w-14 shrink-0 flex-col items-center gap-1 border-r border-border py-3">
          <button
            onClick={() => setActiveTab("business")}
            className={cn(
              "relative flex items-center justify-center rounded-lg p-2.5 transition-all",
              activeTab === "business"
                ? "bg-primary-bg text-primary"
                : "text-secondary-text hover:bg-sidebar-hover hover:text-primary-text",
            )}
            title="Business Profile"
          >
            {activeTab === "business" && (
              <span className="absolute -left-1.5 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
            )}
            <Building2 className="h-5 w-5" />
          </button>
          <button
            onClick={() => setActiveTab("sales")}
            className={cn(
              "relative flex items-center justify-center rounded-lg p-2.5 transition-all",
              activeTab === "sales"
                ? "bg-primary-bg text-primary"
                : "text-secondary-text hover:bg-sidebar-hover hover:text-primary-text",
            )}
            title="Sales"
          >
            {activeTab === "sales" && (
              <span className="absolute -left-1.5 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
            )}
            <BarChart3 className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col">
          <div className="px-3 py-3">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-text">
              {activeTab === "business" ? "Business Profile" : "Sales"}
            </p>
          </div>

          <nav className="flex-1 space-y-1 px-3">
            {currentItems.length === 0 && (
              <p className="px-3 text-xs text-muted-text">No items available</p>
            )}
            {currentItems.map((link) => {
              const Icon = link.icon
              const active = pathname === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                    active
                      ? "bg-primary-bg text-primary"
                      : "text-secondary-text hover:bg-sidebar-hover hover:text-primary-text",
                  )}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
                  )}
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              )
            })}
          </nav>


        </div>
      </div>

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
          href="/admin/login"
          onClick={async (e) => {
            e.preventDefault()
            sessionStorage.removeItem("kswms_current_user")
            await fetch("/api/admin/logout", { method: "POST" })
            window.location.href = "/admin/login"
          }}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-secondary-text transition-colors hover:bg-sidebar-hover hover:text-primary-text"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </a>
      </div>
    </aside>
  )
}
