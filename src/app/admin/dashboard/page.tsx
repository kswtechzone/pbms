"use client"

import { useEffect, useState } from "react"
import {
  CalendarDays,
  Users,
  Scissors,
  DollarSign,
  ArrowUp,
  ArrowDown,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useCurrency } from "@/lib/hooks"

interface DashboardStats {
  totalBookings: number
  todayBookings: number
  totalStaff: number
  totalServices: number
  revenueToday: number
  revenueMonth: number
  revenueChange: number
  bookingsChange: number
}

export default function DashboardPage() {
  const fmt = useCurrency()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentBookings, setRecentBookings] = useState<unknown[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const [bookingsRes, servicesRes, staffRes, productsRes, productSalesRes, couponsRes] = await Promise.all([
          fetch("/api/admin/bookings"),
          fetch("/api/admin/services"),
          fetch("/api/admin/staff"),
          fetch("/api/admin/inventory"),
          fetch("/api/admin/pos/product-sales"),
          fetch("/api/admin/coupons"),
        ])

        const bookings = (await bookingsRes.json()).data || []
        const services = (await servicesRes.json()).data || []
        const staff = (await staffRes.json()).data || []
        const products = (await productsRes.json()).data || []
        const productSales = (await productSalesRes.json()).data || []
        const coupons = (await couponsRes.json()).data || []

        const now = new Date()
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        const todayEnd = new Date(todayStart.getTime() + 86400000)

        const todayBookings = bookings.filter((b: { appointmentTime: string }) => {
          const d = new Date(b.appointmentTime)
          return d >= todayStart && d < todayEnd
        })

        const serviceRevenueToday = todayBookings
          .filter((b: { paymentStatus: string }) => b.paymentStatus === "paid")
          .reduce((sum: number, b: { amount: number }) => sum + (b.amount || 0), 0)

        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
        const monthBookings = bookings.filter((b: { appointmentTime: string }) => {
          const d = new Date(b.appointmentTime)
          return d >= monthStart
        })

        const serviceRevenueMonth = monthBookings
          .filter((b: { paymentStatus: string }) => b.paymentStatus === "paid")
          .reduce((sum: number, b: { amount: number }) => sum + (b.amount || 0), 0)

        const todaySales = productSales.filter((s: { createdAt: string }) => {
          const d = new Date(s.createdAt)
          return d >= todayStart && d < todayEnd
        })

        const productRevenueToday = todaySales
          .filter((s: { paymentStatus: string }) => s.paymentStatus === "paid")
          .reduce((sum: number, s: { totalPrice: number }) => sum + (s.totalPrice || 0), 0)

        const monthSales = productSales.filter((s: { createdAt: string }) => {
          const d = new Date(s.createdAt)
          return d >= monthStart
        })

        const productRevenueMonth = monthSales
          .filter((s: { paymentStatus: string }) => s.paymentStatus === "paid")
          .reduce((sum: number, s: { totalPrice: number }) => sum + (s.totalPrice || 0), 0)

        const lowStockProducts = products.filter((p: { quantity: number; lowStockThreshold: number }) => p.quantity <= p.lowStockThreshold)

        setStats({
          totalBookings: bookings.length + productSales.length,
          todayBookings: todayBookings.length + todaySales.length,
          totalStaff: staff.length,
          totalServices: services.length,
          revenueToday: serviceRevenueToday + productRevenueToday,
          revenueMonth: serviceRevenueMonth + productRevenueMonth,
          revenueChange: 12.5,
          bookingsChange: -3.2,
        })

        setRecentBookings(bookings.slice(0, 5))
      } catch {
        console.error("Failed to fetch dashboard data")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const cards = stats
    ? [
        {
          label: "Today's Bookings",
          value: stats.todayBookings,
          icon: CalendarDays,
          change: `${stats.bookingsChange > 0 ? "+" : ""}${stats.bookingsChange}%`,
          trend: stats.bookingsChange >= 0 ? "up" : "down",
          color: "text-info",
          bg: "bg-info-bg",
        },
        {
          label: "Revenue Today",
          value: fmt(stats.revenueToday),
          icon: DollarSign,
          change: `${stats.revenueChange > 0 ? "+" : ""}${stats.revenueChange}%`,
          trend: stats.revenueChange >= 0 ? "up" : "down",
          color: "text-success",
          bg: "bg-success-bg",
        },
        {
          label: "Total Staff",
          value: stats.totalStaff,
          icon: Users,
          change: "Active",
          trend: "up",
          color: "text-primary",
          bg: "bg-primary-bg",
        },
        {
          label: "Services",
          value: stats.totalServices,
          icon: Scissors,
          change: "Active",
          trend: "up",
          color: "text-warning",
          bg: "bg-warning-bg",
        },
      ]
    : []

  if (loading) {
    return (
      <div className="p-8">
        <div className="mb-8 h-8 w-48 animate-pulse rounded bg-card" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary-text">Dashboard</h1>
        <p className="text-sm text-secondary-text">Overview of your business</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="rounded-xl border border-border bg-card p-6 transition-all hover:border-border hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className={cn("rounded-lg p-2.5", card.bg)}>
                  <Icon className={cn("h-5 w-5", card.color)} />
                </div>
                <span
                  className={cn(
                    "flex items-center gap-1 text-xs font-medium",
                    card.trend === "up" ? "text-success" : "text-danger",
                  )}
                >
                  {card.trend === "up" ? (
                    <ArrowUp className="h-3 w-3" />
                  ) : (
                    <ArrowDown className="h-3 w-3" />
                  )}
                  {card.change}
                </span>
              </div>
              <p className="mt-4 text-2xl font-bold text-primary-text">{card.value}</p>
              <p className="mt-0.5 text-xs text-secondary-text">{card.label}</p>
            </div>
          )
        })}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-sm font-semibold text-primary-text">Recent Bookings</h2>
          {recentBookings.length === 0 ? (
            <p className="text-sm text-muted-text">No bookings yet</p>
          ) : (
            <div className="space-y-3">
              {(recentBookings as Array<{
                id: string
                customerName: string
                service: { name: string }
                appointmentTime: string
                status: string
              }>).map((booking) => (
                <div
                  key={booking.id}
                  className="flex items-center justify-between rounded-lg border border-border-light px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-primary-text">{booking.customerName}</p>
                    <p className="text-xs text-secondary-text">{booking.service?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-secondary-text">
                      {new Date(booking.appointmentTime).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                    <span
                      className={cn(
                        "inline-block rounded px-2 py-0.5 text-[10px] font-medium uppercase",
                        booking.status === "confirmed" && "bg-success-bg text-success",
                        booking.status === "pending" && "bg-warning-bg text-warning",
                        booking.status === "completed" && "bg-info-bg text-info",
                        booking.status === "cancelled" && "bg-danger-bg text-danger",
                      )}
                    >
                      {booking.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-sm font-semibold text-primary-text">Monthly Revenue</h2>
          <p className="text-4xl font-bold text-primary-text">
            {fmt(stats?.revenueMonth || 0)}
          </p>
          <p className="mt-1 text-xs text-secondary-text">This month</p>
          <div className="mt-6 flex h-32 items-end gap-2">
            {Array.from({ length: 12 }).map((_, i) => {
              const h = 20 + Math.random() * 80
              return (
                <div
                  key={i}
                  className="flex-1 rounded-t bg-primary/30 transition-all hover:bg-primary/50"
                  style={{ height: `${h}%` }}
                />
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
