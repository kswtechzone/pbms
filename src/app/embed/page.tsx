"use client"

import { useEffect, useState, use, Suspense } from "react"
import { ChevronLeft, ChevronRight, Check, Loader2 } from "lucide-react"
import { useCurrency } from "@/lib/hooks"

interface Service {
  id: string
  name: string
  description: string | null
  price: number
  durationMinutes: number
  category: string | null
}

interface StaffMember {
  id: string
  name: string
  role: string | null
}

type Step = "category" | "service" | "staff" | "time" | "details" | "confirm" | "success"

function EmbedBookingContent({ businessId: raw }: { businessId: string }) {
  const businessId = raw
  const [step, setStep] = useState<Step>("category")
  const [services, setServices] = useState<Service[]>([])
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null)
  const [selectedDate, setSelectedDate] = useState("")
  const [selectedTime, setSelectedTime] = useState("")
  const [customerName, setCustomerName] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const fmt = useCurrency()

  useEffect(() => {
    async function fetchData() {
      try {
        const [servicesRes, staffRes] = await Promise.all([
          fetch(`/api/v1/public/services`, {
            headers: { "X-Business-ID": businessId },
          }),
          fetch(`/api/v1/public/services`, {
            headers: { "X-Business-ID": businessId },
          }),
        ])
        const servicesData = (await servicesRes.json()).data || []
        setServices(servicesData)

        const staffData = (await staffRes.json()).data || []
        setStaff(staffData)
      } catch {
        setError("Failed to load. Please try again.")
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [businessId])

  const categories = Array.from(new Set(services.map((s) => s.category).filter(Boolean))) as string[]
  const filteredServices = selectedCategory
    ? services.filter((s) => s.category === selectedCategory)
    : services

  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const minDate = tomorrow.toISOString().split("T")[0]

  const timeSlots = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"]

  async function handleConfirm() {
    if (!selectedService || !customerName || !selectedDate || !selectedTime) return
    setSubmitting(true)

    try {
      const appointmentTime = new Date(`${selectedDate}T${selectedTime}:00`)

      const res = await fetch("/api/embed/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId,
          customerName,
          customerEmail: customerEmail || undefined,
          customerPhone: customerPhone || undefined,
          serviceId: selectedService.id,
          staffId: selectedStaff?.id || undefined,
          appointmentTime: appointmentTime.toISOString(),
        }),
      })

      if (!res.ok) throw new Error("Booking failed")

      setStep("success")

      window.parent.postMessage({ status: "success", event: "booking_confirmed" }, "*")
    } catch {
      setError("Failed to complete booking. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-8">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-gray-400" />
          <p className="mt-3 text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    )
  }

  if (error && services.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-8">
        <div className="max-w-sm text-center">
          <p className="text-lg font-medium text-gray-800">Unable to load</p>
          <p className="mt-2 text-sm text-gray-500">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-gray-900 px-6 py-2 text-sm font-medium text-white"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-lg px-4 py-8">
        <div className="mb-8 text-center">
          <h1 className="font-serif text-2xl font-bold tracking-tight text-gray-900">
            Prisan Beauty
          </h1>
          <p className="mt-1 text-sm text-gray-500">Book your appointment</p>
        </div>

        {step !== "success" && (
          <div className="mb-8 flex items-center justify-center gap-2">
            {["category", "service", "staff", "time", "details"].map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium ${
                    step === s
                      ? "bg-gray-900 text-white"
                      : ["category", "service", "staff", "time", "details"].indexOf(step) > i
                        ? "bg-green-500 text-white"
                        : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {["category", "service", "staff", "time", "details"].indexOf(step) > i ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    i + 1
                  )}
                </div>
                {i < 4 && <div className={`h-px w-6 ${["category", "service", "staff", "time", "details"].indexOf(step) > i ? "bg-green-500" : "bg-gray-200"}`} />}
              </div>
            ))}
          </div>
        )}

        {step === "category" && (
          <div>
            <h2 className="mb-6 text-lg font-semibold text-gray-900">Choose a Category</h2>
            <div className="grid gap-3">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => { setSelectedCategory(cat); setStep("service") }}
                  className="rounded-xl border border-gray-200 p-4 text-left transition-all hover:border-gray-900 hover:bg-gray-50"
                >
                  <p className="font-medium text-gray-900">{cat}</p>
                  <p className="mt-1 text-sm text-gray-500">
                    {services.filter((s) => s.category === cat).length} services
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "service" && (
          <div>
            <button onClick={() => setStep("category")} className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            <h2 className="mb-6 text-lg font-semibold text-gray-900">Choose a Service</h2>
            <div className="space-y-3">
              {filteredServices.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setSelectedService(s); setStep("staff") }}
                  className="w-full rounded-xl border border-gray-200 p-4 text-left transition-all hover:border-gray-900 hover:bg-gray-50"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{s.name}</p>
                      {s.description && <p className="mt-1 text-sm text-gray-500">{s.description}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{fmt(s.price)}</p>
                      <p className="text-xs text-gray-400">{s.durationMinutes} min</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "staff" && (
          <div>
            <button onClick={() => setStep("service")} className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            <h2 className="mb-6 text-lg font-semibold text-gray-900">Choose a Stylist</h2>
            <div className="space-y-3">
              {staff.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setSelectedStaff(s); setStep("time") }}
                  className="w-full rounded-xl border border-gray-200 p-4 text-left transition-all hover:border-gray-900 hover:bg-gray-50"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-600">
                      {s.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{s.name}</p>
                      {s.role && <p className="text-sm text-gray-500">{s.role}</p>}
                    </div>
                  </div>
                </button>
              ))}
              <button
                onClick={() => { setSelectedStaff(null); setStep("time") }}
                className="w-full rounded-xl border border-dashed border-gray-200 p-4 text-center text-sm text-gray-500 transition-all hover:border-gray-900"
              >
                No preference
              </button>
            </div>
          </div>
        )}

        {step === "time" && (
          <div>
            <button onClick={() => setStep("staff")} className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            <h2 className="mb-6 text-lg font-semibold text-gray-900">Choose Date & Time</h2>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={minDate}
                className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-gray-900 focus:outline-none"
              />
            </div>

            {selectedDate && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Time</label>
                <div className="grid grid-cols-3 gap-2">
                  {timeSlots.map((t) => (
                    <button
                      key={t}
                      onClick={() => setSelectedTime(t)}
                      className={`rounded-lg border py-2.5 text-sm font-medium transition-all ${
                        selectedTime === t
                          ? "border-gray-900 bg-gray-900 text-white"
                          : "border-gray-200 text-gray-700 hover:border-gray-400"
                      }`}
                    >
                      {new Date(`2000-01-01T${t}`).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedDate && selectedTime && (
              <button
                onClick={() => setStep("details")}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white transition-all hover:bg-gray-800"
              >
                Continue <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {step === "details" && (
          <div>
            <button onClick={() => setStep("time")} className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            <h2 className="mb-6 text-lg font-semibold text-gray-900">Your Details</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-gray-900 focus:outline-none"
                  placeholder="Your full name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-gray-900 focus:outline-none"
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-gray-900 focus:outline-none"
                  placeholder="+1 (555) 000-0000"
                />
              </div>

              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
                  {error}
                </div>
              )}

              <button
                onClick={handleConfirm}
                disabled={!customerName || submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white transition-all hover:bg-gray-800 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Booking...
                  </>
                ) : (
                  "Confirm Booking"
                )}
              </button>
            </div>
          </div>
        )}

        {step === "success" && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
              <Check className="h-10 w-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Booking Confirmed!</h2>
            <p className="mt-2 text-gray-500">
              Your appointment has been booked successfully.
            </p>
            <p className="mt-1 text-sm text-gray-400">
              A confirmation will be sent to your email.
            </p>
            <div className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 w-full text-left">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Service</span>
                  <span className="font-medium text-gray-900">{selectedService?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Date</span>
                  <span className="font-medium text-gray-900">
                    {selectedDate && new Date(selectedDate).toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Time</span>
                  <span className="font-medium text-gray-900">
                    {selectedTime && new Date(`2000-01-01T${selectedTime}`).toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Price</span>
                  <span className="font-medium text-gray-900">{fmt(selectedService?.price || 0)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function EmbedPage({ searchParams }: { searchParams: Promise<{ business_id?: string }> }) {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    }>
      <EmbedPageContent searchParams={searchParams} />
    </Suspense>
  )
}

function EmbedPageContent({ searchParams }: { searchParams: Promise<{ business_id?: string }> }) {
  const params = use(searchParams)
  const businessId = params.business_id || ""

  if (!businessId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white p-8">
        <p className="text-gray-500">Missing business_id parameter</p>
      </div>
    )
  }

  return <EmbedBookingContent businessId={businessId} />
}
