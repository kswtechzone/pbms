import { ThemeProvider } from "@/components/admin/theme-provider"
import { SuperAdminSidebar } from "@/components/superadmin/sidebar"

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <div className="flex min-h-screen bg-page">
        <SuperAdminSidebar />
        <div className="ml-64 flex-1">{children}</div>
      </div>
    </ThemeProvider>
  )
}
