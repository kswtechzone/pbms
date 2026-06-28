"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Search, ShoppingCart, X, DollarSign, User, Check, RotateCcw, Pause, Clock } from "lucide-react"
import { cn } from "@/lib/utils"

interface Service {
  id: string
  name: string
  price: number
  durationMinutes: number
  category: string | null
  isActive: boolean
}

interface StaffMember {
  id: string
  name: string
}

interface CartItem {
  serviceId: string
  serviceName: string
  price: number
  staffId: string | null
  staffName: string | null
}

interface ParkedBooking {
  id: string
  customerName: string
  customerEmail: string | null
  customerPhone: string | null
  appointmentTime: string
  service: { id: string; name: string; price: number }
  staff: { id: string; name: string } | null
  amount: number | null
  status: string
}

export default function POSPage() {
  const [services, setServices] = useState<Service[]>([])
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [parkedBookings, setParkedBookings] = useState<ParkedBooking[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [customerName, setCustomerName] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [search, setSearch] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("cash")
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split("T")[0])
  const [bookingTime, setBookingTime] = useState(
    new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }),
  )
  const [processing, setProcessing] = useState(false)
  const [success, setSuccess] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [resuming, setResuming] = useState(false)

  const todayStr = new Date().toISOString().split("T")[0]

  useEffect(() => {
    async function fetchData() {
      const [servicesRes, staffRes, parkedRes] = await Promise.all([
        fetch("/api/admin/services"),
        fetch("/api/admin/staff"),
        fetch(`/api/admin/bookings?status=parked`),
      ])
      setServices((await servicesRes.json()).data || [])
      setStaff((await staffRes.json()).data || [])
      setParkedBookings((await parkedRes.json()).data || [])
    }
    fetchData()
  }, [])

  async function resumeParkedGroup(group: ParkedBooking[]) {
    setResuming(true)
    const first = group[0]
    setCustomerName(first.customerName)
    setCustomerEmail(first.customerEmail || "")
    setCustomerPhone(first.customerPhone || "")

    setCart((prev) => {
      const existing = new Set(prev.map((c) => c.serviceId))
      const newItems = group
        .filter((b) => !existing.has(b.service.id))
        .map((b) => ({
          serviceId: b.service.id,
          serviceName: b.service.name,
          price: b.amount ?? b.service.price,
          staffId: b.staff?.id || null,
          staffName: b.staff?.name || null,
        }))
      return [...prev, ...newItems]
    })

    await Promise.all(group.map((b) => fetch(`/api/admin/bookings/${b.id}`, { method: "DELETE" })))
    setParkedBookings((prev) => prev.filter((b) => !group.some((g) => g.id === b.id)))
    setResuming(false)
  }

  const categories = Array.from(new Set(services.map((s) => s.category).filter(Boolean))) as string[]
  const filteredServices = services.filter((s) => {
    if (!s.isActive) return false
    if (selectedCategory && s.category !== selectedCategory) return false
    if (search && !s.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })
  const total = cart.reduce((sum, item) => sum + item.price, 0)

  function addToCart(service: Service) {
    setCart((prev) => [...prev, { serviceId: service.id, serviceName: service.name, price: service.price, staffId: null, staffName: null }])
  }

  function updateStaff(cartIndex: number, staffMember: StaffMember | null) {
    setCart((prev) =>
      prev.map((item, i) =>
        i === cartIndex ? { ...item, staffId: staffMember?.id || null, staffName: staffMember?.name || null } : item,
      ),
    )
  }

  function removeFromCart(index: number) {
    setCart((prev) => prev.filter((_, i) => i !== index))
  }

  async function handlePark() {
    if (!customerName || cart.length === 0) return
    for (const item of cart) {
      await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail: customerEmail || undefined,
          customerPhone: customerPhone || undefined,
          serviceId: item.serviceId,
          staffId: item.staffId,
          amount: item.price,
          status: "parked",
          appointmentTime: `${bookingDate}T${bookingTime}:00`,
        }),
      })
    }
    setCart([])
    setCustomerName("")
    setCustomerEmail("")
    setCustomerPhone("")
    const parkedRes = await fetch(`/api/admin/bookings?status=parked`)
    setParkedBookings((await parkedRes.json()).data || [])
  }

  function handleVoid() {
    setCart([])
    setCustomerName("")
    setCustomerEmail("")
    setCustomerPhone("")
  }

  async function handleCheckout(e: FormEvent) {
    e.preventDefault()
    if (!customerName || cart.length === 0) return
    setProcessing(true)

    try {
      for (const item of cart) {
        await fetch("/api/admin/pos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName,
            customerEmail: customerEmail || undefined,
            customerPhone: customerPhone || undefined,
            serviceId: item.serviceId,
            staffId: item.staffId,
            paymentMethod,
            amount: item.price,
            appointmentTime: `${bookingDate}T${bookingTime}:00`,
          }),
        })
      }

      setSuccess(true)
      setCart([])
      setCustomerName("")
      setCustomerEmail("")
      setCustomerPhone("")
      setTimeout(() => setSuccess(false), 3000)

      const parkedRes = await fetch(`/api/admin/bookings?status=parked`)
      setParkedBookings((await parkedRes.json()).data || [])
    } catch {
      console.error("Checkout failed")
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="flex h-[calc(100vh-0px)]">
      <div className="flex-1 overflow-y-auto p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-primary-text">Point of Sale</h1>
          <p className="text-sm text-secondary-text">Process walk-in sales</p>
        </div>

        {/* Parked bookings */}
        {parkedBookings.length > 0 && (
          <div className="mb-6 rounded-xl border border-purple-200 bg-purple-50 p-4 dark:border-purple-500/30 dark:bg-purple-900/10">
            <div className="mb-3 flex items-center gap-2">
              <Pause className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              <h3 className="text-sm font-semibold text-purple-700 dark:text-purple-400">Parked Bookings ({parkedBookings.length})</h3>
            </div>
            <div className="space-y-2">
              {Object.entries(
                parkedBookings.reduce<Record<string, ParkedBooking[]>>((acc, b) => {
                  const key = b.customerName
                  if (!acc[key]) acc[key] = []
                  acc[key].push(b)
                  return acc
                }, {})
              ).map(([customerName, group]) => (
                <div key={customerName} className="rounded-lg border border-purple-200 bg-white px-4 py-3 dark:border-purple-500/20 dark:bg-purple-900/20">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-primary-text">{customerName}</p>
                    <button
                      onClick={() => resumeParkedGroup(group)}
                      disabled={resuming}
                      className="flex items-center gap-1 rounded-lg bg-success px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3 w-3" /> Resume
                    </button>
                  </div>
                  <div className="space-y-1">
                    {group.map((b) => (
                      <div key={b.id} className="flex items-center justify-between text-xs">
                        <span className="text-secondary-text">{b.service.name}</span>
                        <span className="text-muted-text">
                          {b.staff && <>{b.staff.name} · </>}
                          <Clock className="inline h-3 w-3 mr-0.5" />
                          {new Date(b.appointmentTime).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services..."
            className="w-full rounded-xl border border-border bg-input py-2.5 pl-10 pr-4 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
          />
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory(null)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
              !selectedCategory ? "bg-primary text-white" : "border border-border text-secondary-text hover:bg-card-hover",
            )}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                selectedCategory === cat ? "bg-primary text-white" : "border border-border text-secondary-text hover:bg-card-hover",
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((service) => (
            <button
              key={service.id}
              onClick={() => addToCart(service)}
              className="rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/30 hover:bg-primary-bg/50"
            >
              <p className="text-sm font-semibold text-primary-text">{service.name}</p>
              <p className="mt-1 text-xs text-secondary-text">{service.durationMinutes} min</p>
              <p className="mt-2 text-lg font-bold text-primary">${service.price.toFixed(2)}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="w-96 border-l border-border bg-card p-6 overflow-y-auto">
        {success ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success-bg">
              <Check className="h-8 w-8 text-success" />
            </div>
            <h3 className="text-lg font-semibold text-primary-text">Sale Complete</h3>
            <p className="mt-1 text-sm text-secondary-text">Transaction processed successfully</p>
          </div>
        ) : (
          <form onSubmit={handleCheckout}>
            <div className="mb-4 flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary-text" />
              <h2 className="text-sm font-semibold text-primary-text">Cart ({cart.length})</h2>
              {cart.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handlePark}
                    className="rounded border border-purple-300 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 hover:bg-purple-50 dark:border-purple-500/30 dark:text-purple-400 dark:hover:bg-purple-900/20"
                  >
                    Park
                  </button>
                  <button
                    type="button"
                    onClick={handleVoid}
                    className="rounded border border-danger/30 px-1.5 py-0.5 text-[10px] font-medium text-danger hover:bg-danger-bg dark:border-danger/30"
                  >
                    Void
                  </button>
                </>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-text">Select services to add to cart</p>
            ) : (
              <div className="mb-6 space-y-3">
                {cart.map((item, i) => (
                  <div key={i} className="rounded-lg border border-border bg-page p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-primary-text">{item.serviceName}</p>
                        <p className="text-xs font-semibold text-primary">${item.price.toFixed(2)}</p>
                      </div>
                      <button type="button" onClick={() => removeFromCart(i)} className="text-muted-text hover:text-danger">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-2">
                      <select
                        value={item.staffId || ""}
                        onChange={(e) => {
                          const member = staff.find((s) => s.id === e.target.value) || null
                          updateStaff(i, member)
                        }}
                        className="w-full rounded border border-border bg-input px-2 py-1 text-xs text-secondary-text focus:border-primary focus:outline-none"
                      >
                        <option value="">No staff assigned</option>
                        {staff.map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mb-6 space-y-3">
              <div className="flex items-center gap-2 rounded-lg border border-border bg-input px-3 py-2">
                <User className="h-4 w-4 text-muted-text" />
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer name *"
                  required
                  className="flex-1 bg-transparent text-sm text-primary-text placeholder:text-muted-text focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-input px-3 py-2">
                <User className="h-4 w-4 text-muted-text" />
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Customer email"
                  className="flex-1 bg-transparent text-sm text-primary-text placeholder:text-muted-text focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Booking Date</label>
                <input
                  type="date"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Booking Time</label>
                <input
                  type="time"
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-2">Payment Method</label>
                <div className="flex gap-2">
                  {["cash", "card", "other"].map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={cn(
                        "flex-1 rounded-lg border py-2 text-xs font-medium capitalize transition-all",
                        paymentMethod === method
                          ? "border-primary bg-primary-bg text-primary"
                          : "border-border text-secondary-text hover:border-border",
                      )}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mb-6 flex items-center justify-between border-t border-border pt-4">
              <span className="text-sm text-secondary-text">Total</span>
              <span className="text-2xl font-bold text-primary-text">${total.toFixed(2)}</span>
            </div>

            <button
              type="submit"
              disabled={!customerName || cart.length === 0 || processing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50"
            >
              <DollarSign className="h-4 w-4" />
              {processing ? "Processing..." : `Charge $${total.toFixed(2)}`}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
