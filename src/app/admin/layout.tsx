"use client"

import { usePathname } from "next/navigation"
import { ThemeProvider } from "@/components/admin/theme-provider"
import { AdminSidebar } from "@/components/admin/sidebar"
import { TopBar } from "@/components/admin/topbar"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isFullPage = pathname === "/admin/login" || pathname === "/admin/select-user"

  if (isFullPage) {
    return <ThemeProvider>{children}</ThemeProvider>
  }

  return (
    <ThemeProvider>
      <div className="flex min-h-screen bg-page">
        <AdminSidebar />
        <div className="ml-64 flex flex-1 flex-col">
          <TopBar />
          <main className="flex-1">{children}</main>
        </div>
      </div>
    </ThemeProvider>
  )
}
