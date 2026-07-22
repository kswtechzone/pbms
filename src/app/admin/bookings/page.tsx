"use client"

import { useEffect, useState } from "react"
import { ChevronLeft, ChevronRight, X, Clock, RotateCcw, Pause } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCurrency } from "@/lib/hooks"

interface Booking {
  id: string
  customerName: string
  customerEmail: string | null
  customerPhone: string | null
  appointmentTime: string
  durationMinutes: number | null
  status: string
  paymentStatus: string
  amount: number | null
  service: { id: string; name: string; price: number; durationMinutes: number }
  staff: { id: string; name: string } | null
}

const statusColor: Record<string, { bg: string; text: string; border: string }> = {
  pending: { bg: "bg-warning-bg", text: "text-warning", border: "border-warning/30" },
  confirmed: { bg: "bg-success-bg", text: "text-success", border: "border-success/30" },
  completed: { bg: "bg-info-bg", text: "text-info", border: "border-info/30" },
  cancelled: { bg: "bg-danger-bg", text: "text-danger", border: "border-danger/30" },
  parked: { bg: "bg-purple-100 dark:bg-purple-900/30", text: "text-purple-700 dark:text-purple-400", border: "border-purple-300/30 dark:border-purple-500/30" },
}

export default function BookingsPage() {
  const fmt = useCurrency()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null)
  const [view, setView] = useState<"day" | "list">("day")
  const [tab, setTab] = useState<"schedule" | "history">("schedule")
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [searchQuery, setSearchQuery] = useState("")

  const todayStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`

  async function fetchBookings() {
    setLoading(true)
    try {
      const params = tab === "schedule" ? `?date=${todayStr}` : `?status=${statusFilter}${searchQuery ? `&search=${searchQuery}` : ""}`
      const res = await fetch(`/api/admin/bookings${params}`)
      setBookings((await res.json()).data || [])
    } catch {
      console.error("Failed to fetch")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchBookings() }, [tab, todayStr, statusFilter, searchQuery])

  async function updateBooking(id: string, data: Record<string, string>) {
    await fetch(`/api/admin/bookings/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    fetchBookings()
    setSelectedBooking(null)
  }

  function prevDay() {
    const d = new Date(currentDate)
    d.setDate(d.getDate() - 1)
    setCurrentDate(d)
  }

  function nextDay() {
    const d = new Date(currentDate)
    d.setDate(d.getDate() + 1)
    setCurrentDate(d)
  }

  function goToday() {
    setCurrentDate(new Date())
  }

  const hours = Array.from({ length: 12 }, (_, i) => i + 8)
  const todayLocal = new Date()
  const isToday = todayStr === `${todayLocal.getFullYear()}-${String(todayLocal.getMonth() + 1).padStart(2, '0')}-${String(todayLocal.getDate()).padStart(2, '0')}`

  return (
    <div className="p-6">
      {/* Tab bar */}
      <div className="mb-6 flex items-center gap-4 border-b border-border">
        <button
          onClick={() => setTab("schedule")}
          className={cn(
            "pb-3 text-sm font-medium transition-colors border-b-2 -mb-px",
            tab === "schedule" ? "border-primary text-primary-text" : "border-transparent text-secondary-text hover:text-primary-text",
          )}
        >
          Schedule
        </button>
        <button
          onClick={() => setTab("history")}
          className={cn(
            "pb-3 text-sm font-medium transition-colors border-b-2 -mb-px",
            tab === "history" ? "border-primary text-primary-text" : "border-transparent text-secondary-text hover:text-primary-text",
          )}
        >
          History
        </button>
      </div>

      {tab === "schedule" && (
        <>
          {/* Date navigation */}
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button onClick={prevDay} className="rounded-lg p-2 text-secondary-text hover:bg-sidebar-hover">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h2 className="text-base font-semibold text-primary-text">
                {currentDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
              </h2>
              <button onClick={nextDay} className="rounded-lg p-2 text-secondary-text hover:bg-sidebar-hover">
                <ChevronRight className="h-4 w-4" />
              </button>
              {!isToday && (
                <button onClick={goToday} className="ml-2 rounded-lg border border-border px-3 py-1 text-xs text-secondary-text hover:bg-sidebar-hover">
                  Today
                </button>
              )}
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-border p-1">
              <button
                onClick={() => setView("day")}
                className={cn("rounded-md px-3 py-1 text-xs font-medium transition-colors", view === "day" ? "bg-primary text-white" : "text-secondary-text hover:text-primary-text")}
              >
                Day
              </button>
              <button
                onClick={() => setView("list")}
                className={cn("rounded-md px-3 py-1 text-xs font-medium transition-colors", view === "list" ? "bg-primary text-white" : "text-secondary-text hover:text-primary-text")}
              >
                List
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : view === "day" ? (
            /* Day view: timeline */
            <div className="space-y-1">
              {hours.map((hour) => {
                const slotBookings = bookings.filter((b) => {
                  const bt = new Date(b.appointmentTime)
                  return bt.getHours() === hour
                })
                const isPastHour = isToday && hour < todayLocal.getHours()
                return (
                  <div key={hour} className={cn("flex", isPastHour && "opacity-40")}>
                    <div className="w-16 shrink-0 pt-2 text-xs text-secondary-text">
                      {hour > 12 ? `${hour - 12} PM` : hour === 12 ? "12 PM" : `${hour} AM`}
                    </div>
                    <div className="flex-1 border-t border-border min-h-[60px] py-1 space-y-1">
                      {slotBookings.length === 0 && (
                        <span className="block px-2 py-3 text-xs text-muted-text italic">No bookings</span>
                      )}
                      {slotBookings.map((b) => {
                        const sc = statusColor[b.status] || statusColor.pending
                        return (
                          <button
                            key={b.id}
                            onClick={() => setSelectedBooking(b)}
                            className={cn(
                              "w-full rounded-md border px-3 py-2 text-left transition-colors hover:opacity-90",
                              sc.border, sc.bg,
                            )}
                          >
                            <p className="text-xs font-semibold text-primary-text">{b.customerName}</p>
                            <p className="text-[10px] text-secondary-text">{b.service.name}</p>
                            {b.staff && <p className="text-[10px] text-secondary-text">— {b.staff.name}</p>}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            /* List view */
            <div className="space-y-2">
              {bookings.length === 0 && (
                <div className="py-12 text-center text-sm text-muted-text">No bookings for this day</div>
              )}
              {bookings.map((b) => {
                const sc = statusColor[b.status] || statusColor.pending
                return (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBooking(b)}
                    className="flex w-full items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-card-hover"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-xs text-secondary-text w-14 shrink-0">
                        {new Date(b.appointmentTime).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-primary-text">{b.customerName}</p>
                        <p className="text-xs text-secondary-text">{b.service.name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn("rounded px-2 py-0.5 text-[10px] font-medium", sc.text, sc.bg)}>
                        {b.status}
                      </span>
                      <span className={cn(
                        "rounded px-2 py-0.5 text-[10px] font-medium",
                        b.paymentStatus === "paid" ? "bg-success-bg text-success" : "bg-danger-bg text-danger",
                      )}>
                        {b.paymentStatus}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </>
      )}

      {tab === "history" && (
        <div>
          {/* Filters */}
          <div className="mb-4 flex items-center gap-3">
            <input
              type="text"
              placeholder="Search customer name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none flex-1 max-w-xs"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="parked">Parked</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : bookings.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-text">No bookings found</div>
          ) : (
            <div className="space-y-2">
              {bookings.map((b) => {
                const sc = statusColor[b.status] || statusColor.pending
                return (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBooking(b)}
                    className="flex w-full items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-left transition-colors hover:bg-card-hover"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-xs text-secondary-text w-14 shrink-0">
                        {new Date(b.appointmentTime).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </div>
                      <div className="text-xs text-secondary-text w-16 shrink-0">
                        {new Date(b.appointmentTime).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-primary-text">{b.customerName}</p>
                        <p className="text-xs text-secondary-text">{b.service.name}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn("rounded px-2 py-0.5 text-[10px] font-medium", sc.text, sc.bg)}>
                        {b.status}
                      </span>
                      <span className={cn(
                        "rounded px-2 py-0.5 text-[10px] font-medium",
                        b.paymentStatus === "paid" ? "bg-success-bg text-success" : "bg-danger-bg text-danger",
                      )}>
                        {b.paymentStatus}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Booking detail modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-primary-text">Booking Details</h3>
              <button onClick={() => setSelectedBooking(null)} className="text-muted-text hover:text-primary-text">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-secondary-text">Customer</span>
                <span className="text-primary-text font-medium">{selectedBooking.customerName}</span>
              </div>
              {selectedBooking.customerEmail && (
                <div className="flex justify-between">
                  <span className="text-secondary-text">Email</span>
                  <span className="text-primary-text">{selectedBooking.customerEmail}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-secondary-text">Service</span>
                <span className="text-primary-text">{selectedBooking.service.name}</span>
              </div>
              {selectedBooking.staff && (
                <div className="flex justify-between">
                  <span className="text-secondary-text">Staff</span>
                  <span className="text-primary-text">{selectedBooking.staff.name}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-secondary-text">Time</span>
                <span className="text-primary-text">
                  {new Date(selectedBooking.appointmentTime).toLocaleString("en-US", {
                    month: "short", day: "numeric",
                    hour: "numeric", minute: "2-digit",
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary-text">Amount</span>
                <span className="text-primary-text">{fmt(selectedBooking.amount || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary-text">Status</span>
                <span className={cn(
                  "rounded px-2 py-0.5 text-xs font-medium",
                  (statusColor[selectedBooking.status]?.bg || "bg-page") + " " + (statusColor[selectedBooking.status]?.text || "text-secondary-text"),
                )}>
                  {selectedBooking.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary-text">Payment</span>
                <span className={cn(
                  "rounded px-2 py-0.5 text-xs font-medium",
                  selectedBooking.paymentStatus === "paid" ? "bg-success-bg text-success" : "bg-danger-bg text-danger",
                )}>
                  {selectedBooking.paymentStatus}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {selectedBooking.status === "pending" && (
                <button
                  onClick={() => updateBooking(selectedBooking.id, { status: "confirmed" })}
                  className="flex items-center gap-1.5 rounded-lg bg-success px-4 py-2 text-xs font-medium text-white hover:opacity-90"
                >
                  <span className="h-3.5 w-3.5">✓</span> Confirm
                </button>
              )}
              {selectedBooking.status === "confirmed" && (
                <>
                  <button
                    onClick={() => updateBooking(selectedBooking.id, { status: "completed", paymentStatus: "paid" })}
                    className="flex items-center gap-1.5 rounded-lg bg-info px-4 py-2 text-xs font-medium text-white hover:opacity-90"
                  >
                    <span className="h-3.5 w-3.5">✓</span> Complete & Mark Paid
                  </button>
                  <button
                    onClick={() => updateBooking(selectedBooking.id, { status: "parked" })}
                    className="flex items-center gap-1.5 rounded-lg border border-purple-300 px-4 py-2 text-xs font-medium text-purple-700 hover:bg-purple-50 dark:border-purple-500/30 dark:text-purple-400 dark:hover:bg-purple-900/20"
                  >
                    <Pause className="h-3.5 w-3.5" /> Park
                  </button>
                </>
              )}
              {selectedBooking.status === "parked" && (
                <button
                  onClick={() => updateBooking(selectedBooking.id, { status: "confirmed" })}
                  className="flex items-center gap-1.5 rounded-lg bg-success px-4 py-2 text-xs font-medium text-white hover:opacity-90"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Resume
                </button>
              )}
              {(selectedBooking.status === "pending" || selectedBooking.status === "confirmed" || selectedBooking.status === "parked") && (
                <button
                  onClick={() => updateBooking(selectedBooking.id, { status: "cancelled" })}
                  className="flex items-center gap-1.5 rounded-lg bg-danger/20 px-4 py-2 text-xs font-medium text-danger hover:bg-danger/30"
                >
                  <span className="h-3.5 w-3.5">✕</span> Cancel
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
