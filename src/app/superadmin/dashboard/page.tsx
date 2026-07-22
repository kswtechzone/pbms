"use client"

import { useEffect, useState } from "react"
import { Building2, Users, Scissors, CalendarDays, DollarSign, Clock } from "lucide-react"
import { useCurrency } from "@/lib/hooks"

interface SAData {
  totalBusinesses: number
  totalUsers: number
  totalStaff: number
  totalServices: number
  totalBookings: number
  totalRevenue: number
  pendingBookings: number
  recentBusinesses: Array<{
    id: string
    name: string
    slug: string
    createdAt: string
    _count: { bookings: number; users: number; services: number }
  }>
}

export default function SuperAdminDashboardPage() {
  const [data, setData] = useState<SAData | null>(null)
  const [loading, setLoading] = useState(true)
  const fmt = useCurrency()

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch("/api/superadmin/dashboard")
        const json = await res.json()
        setData(json.data)
      } catch {
        console.error("Failed to fetch")
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="p-8">
        <div className="mb-8 h-8 w-64 animate-pulse rounded bg-card" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      </div>
    )
  }

  const stats = data ? [
    { label: "Total Businesses", value: data.totalBusinesses, icon: Building2, color: "text-primary", bg: "bg-primary-bg" },
    { label: "Total Users", value: data.totalUsers, icon: Users, color: "text-info", bg: "bg-info-bg" },
    { label: "Total Bookings", value: data.totalBookings, icon: CalendarDays, color: "text-success", bg: "bg-success-bg" },
    { label: "Revenue (All)", value: fmt(data.totalRevenue), icon: DollarSign, color: "text-warning", bg: "bg-warning-bg" },
    { label: "Services", value: data.totalServices, icon: Scissors, color: "text-primary", bg: "bg-primary-bg" },
    { label: "Staff", value: data.totalStaff, icon: Users, color: "text-info", bg: "bg-info-bg" },
    { label: "Pending Bookings", value: data.pendingBookings, icon: Clock, color: "text-warning", bg: "bg-warning-bg" },
  ] : []

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary-text">Superadmin Dashboard</h1>
        <p className="text-sm text-secondary-text">SaaS platform overview across all businesses</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <div className={stat.bg + " rounded-lg p-2.5"}>
                  <Icon className={stat.color + " h-5 w-5"} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-primary-text">{stat.value}</p>
                  <p className="text-xs text-secondary-text">{stat.label}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-8">
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-sm font-semibold text-primary-text">Recent Businesses</h2>
          {data?.recentBusinesses.length === 0 ? (
            <p className="text-sm text-muted-text">No businesses registered yet</p>
          ) : (
            <div className="space-y-3">
              {data?.recentBusinesses.map((b) => (
                <div key={b.id} className="flex items-center justify-between rounded-lg border border-border-light px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-primary-text">{b.name}</p>
                    <p className="text-xs text-muted-text">/{b.slug}</p>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-secondary-text">
                    <span>{b._count.users} users</span>
                    <span>{b._count.services} services</span>
                    <span>{b._count.bookings} bookings</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
