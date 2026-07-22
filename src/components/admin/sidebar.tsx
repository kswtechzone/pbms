"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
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
  Package,
  Tag,
  Receipt,
  UserRound,
  TrendingUp,
  PauseCircle,
  MonitorSmartphone,
  Settings,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useTheme } from "@/components/admin/theme-provider"
import { getPermissions } from "@/lib/permissions"

const MODULE_MAP: Record<string, { routes: string[]; fundamental: boolean }> = {
  dashboard: { routes: ["/admin/dashboard"], fundamental: true },
  services: { routes: ["/admin/services"], fundamental: true },
  staff: { routes: ["/admin/staff"], fundamental: true },
  gallery: { routes: ["/admin/gallery"], fundamental: false },
  bookings: { routes: ["/admin/bookings"], fundamental: false },
  pos: { routes: ["/admin/pos", "/admin/parked-invoices"], fundamental: true },
  attendance: { routes: ["/admin/attendance"], fundamental: false },
  users: { routes: ["/admin/users"], fundamental: false },
  inventory: { routes: ["/admin/inventory"], fundamental: true },
  coupons: { routes: ["/admin/coupons"], fundamental: true },
  sales: { routes: ["/admin/sales", "/admin/registers", "/admin/product-movement"], fundamental: true },
}

export function AdminSidebar() {
  const pathname = usePathname()
  const { theme, toggle } = useTheme()
  const [enabledModules, setEnabledModules] = useState<string[] | null>(null)

  useEffect(() => {
    fetch("/api/admin/business")
      .then((r) => r.json())
      .then((d) => {
        if (d.data?.enabledModules) {
          setEnabledModules(d.data.enabledModules)
        }
      })
      .catch(() => {})
  }, [])

  const perms = getPermissions("admin")

  function isModuleEnabled(href: string): boolean {
    if (enabledModules === null) return true
    for (const [key, { routes, fundamental }] of Object.entries(MODULE_MAP)) {
      if (routes.includes(href)) {
        return fundamental || enabledModules.includes(key)
      }
    }
    return true
  }

  const [activeTab, setActiveTab] = useState<"pos" | "sales" | "general" | "profile" | "customers" | "settings">(() => {
    if (pathname.startsWith("/admin/inventory") || pathname.startsWith("/admin/coupons") || pathname.startsWith("/admin/sales") || pathname.startsWith("/admin/product-movement") || pathname.startsWith("/admin/registers") || pathname.startsWith("/admin/parked-invoices")) return "sales"
    if (pathname.startsWith("/admin/pos")) return "pos"
    if (pathname.startsWith("/admin/customers")) return "customers"
    if (pathname.startsWith("/admin/dashboard") || pathname.startsWith("/admin/services") || pathname.startsWith("/admin/bookings")) return "general"
    if (pathname.startsWith("/admin/devices")) return "settings"
    return "pos"
  })

  const allPosItems = [
    ...(perms.canAccessPos ? [{ href: "/admin/pos", label: "POS", icon: ShoppingCart }] : []),
  ]

  const allSalesItems = [
    ...(perms.canManageBookings ? [{ href: "/admin/sales", label: "Sales History", icon: Receipt }] : []),
    ...(perms.canAccessPos ? [{ href: "/admin/registers", label: "Register", icon: Store }] : []),
    ...(perms.canAccessPos ? [{ href: "/admin/parked-invoices", label: "Parked Invoices", icon: PauseCircle }] : []),
    ...(perms.canManageServices ? [{ href: "/admin/inventory", label: "Inventory", icon: Package }] : []),
    ...(perms.canManageServices ? [{ href: "/admin/coupons", label: "Coupons", icon: Tag }] : []),
    ...(perms.canManageBookings ? [{ href: "/admin/product-movement", label: "Product Movement", icon: TrendingUp }] : []),
  ]

  const allGeneralItems = [
    ...(perms.canViewAnalytics ? [{ href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard }] : []),
    ...(perms.canManageServices ? [{ href: "/admin/services", label: "Services", icon: Scissors }] : []),
    ...(perms.canManageBookings ? [{ href: "/admin/bookings", label: "Bookings", icon: Calendar }] : []),
  ]

  const allProfileItems = [
    ...(perms.canManageBusiness ? [{ href: "/admin/profile", label: "Profile", icon: User }] : []),
    ...(perms.canManageStaff ? [{ href: "/admin/staff", label: "Staff", icon: Users }] : []),
    ...(perms.canViewAttendance ? [{ href: "/admin/attendance", label: "Attendance", icon: ClipboardCheck }] : []),
    ...(perms.canManageUsers ? [{ href: "/admin/users", label: "Users", icon: UserCog }] : []),
    ...(perms.canManageServices ? [{ href: "/admin/gallery", label: "Gallery", icon: ImageIcon }] : []),
  ]

  const allCustomerItems = [
    ...(perms.canManageBookings ? [{ href: "/admin/customers", label: "Customers", icon: UserRound }] : []),
  ]

  const allSettingsItems = [
    ...(perms.canManageBusiness ? [{ href: "/admin/settings", label: "Settings", icon: Settings }] : []),
    ...(perms.canManageUsers ? [{ href: "/admin/devices", label: "Devices", icon: MonitorSmartphone }] : []),
  ]

  const posItems = allPosItems.filter((item) => isModuleEnabled(item.href))
  const salesItems = allSalesItems.filter((item) => isModuleEnabled(item.href))
  const generalItems = allGeneralItems.filter((item) => isModuleEnabled(item.href))
  const profileItems = allProfileItems.filter((item) => isModuleEnabled(item.href))
  const customerItems = allCustomerItems.filter((item) => isModuleEnabled(item.href))
  const settingsItems = allSettingsItems.filter((item) => isModuleEnabled(item.href))

  const currentItems = activeTab === "pos" ? posItems : activeTab === "sales" ? salesItems : activeTab === "general" ? generalItems : activeTab === "profile" ? profileItems : activeTab === "settings" ? settingsItems : customerItems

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
            onClick={() => setActiveTab("pos")}
            onContextMenu={(e) => { e.preventDefault(); window.open("/admin/pos", "_blank") }}
            className={cn(
              "relative flex items-center justify-center rounded-lg p-2.5 transition-all",
              activeTab === "pos"
                ? "bg-primary-bg text-primary"
                : "text-secondary-text hover:bg-sidebar-hover hover:text-primary-text",
            )}
            title="POS"
          >
            {activeTab === "pos" && (
              <span className="absolute -left-1.5 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
            )}
            <ShoppingCart className="h-5 w-5" />
          </button>
          <button
            onClick={() => setActiveTab("sales")}
            onContextMenu={(e) => { e.preventDefault(); window.open("/admin/sales", "_blank") }}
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
            <Receipt className="h-5 w-5" />
          </button>
          <button
            onClick={() => setActiveTab("general")}
            onContextMenu={(e) => { e.preventDefault(); window.open("/admin/dashboard", "_blank") }}
            className={cn(
              "relative flex items-center justify-center rounded-lg p-2.5 transition-all",
              activeTab === "general"
                ? "bg-primary-bg text-primary"
                : "text-secondary-text hover:bg-sidebar-hover hover:text-primary-text",
            )}
            title="General"
          >
            {activeTab === "general" && (
              <span className="absolute -left-1.5 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
            )}
            <BarChart3 className="h-5 w-5" />
          </button>
          <button
            onClick={() => setActiveTab("profile")}
            onContextMenu={(e) => { e.preventDefault(); window.open("/admin/profile", "_blank") }}
            className={cn(
              "relative flex items-center justify-center rounded-lg p-2.5 transition-all",
              activeTab === "profile"
                ? "bg-primary-bg text-primary"
                : "text-secondary-text hover:bg-sidebar-hover hover:text-primary-text",
            )}
            title="Profile"
          >
            {activeTab === "profile" && (
              <span className="absolute -left-1.5 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
            )}
            <Building2 className="h-5 w-5" />
          </button>
          <button
            onClick={() => setActiveTab("customers")}
            onContextMenu={(e) => { e.preventDefault(); window.open("/admin/customers", "_blank") }}
            className={cn(
              "relative flex items-center justify-center rounded-lg p-2.5 transition-all",
              activeTab === "customers"
                ? "bg-primary-bg text-primary"
                : "text-secondary-text hover:bg-sidebar-hover hover:text-primary-text",
            )}
            title="Customers"
          >
            {activeTab === "customers" && (
              <span className="absolute -left-1.5 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
            )}
            <UserRound className="h-5 w-5" />
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            onContextMenu={(e) => { e.preventDefault(); window.open("/admin/settings", "_blank") }}
            className={cn(
              "relative flex items-center justify-center rounded-lg p-2.5 transition-all",
              activeTab === "settings"
                ? "bg-primary-bg text-primary"
                : "text-secondary-text hover:bg-sidebar-hover hover:text-primary-text",
            )}
            title="Settings"
          >
            {activeTab === "settings" && (
              <span className="absolute -left-1.5 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
            )}
            <Settings className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col">
          <div className="px-3 py-3">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-text">
              {activeTab === "pos" ? "POS" : activeTab === "sales" ? "Sales" : activeTab === "general" ? "General" : activeTab === "profile" ? "Profile" : activeTab === "settings" ? "Settings" : "Customers"}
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
