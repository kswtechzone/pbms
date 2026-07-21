"use client"

import { useState, useEffect, type FormEvent } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense } from "react"
import {
  Store,
  Calendar,
  Scissors,
  ShoppingCart,
  Users,
  BarChart3,
  Check,
  ArrowRight,
  Sparkles,
  ClipboardCheck,
  UserCog,
  Image as ImageIcon,
  Lock,
  Package,
  Tag,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface ServiceBundle {
  id: string
  label: string
  description: string
  icon: typeof Calendar
  fundamental: boolean
}

const bundles: ServiceBundle[] = [
  {
    id: "dashboard",
    label: "Analytics Dashboard",
    description: "Business insights, revenue reports, and performance metrics",
    icon: BarChart3,
    fundamental: true,
  },
  {
    id: "services",
    label: "Services Catalog",
    description: "Manage your service offerings with pricing and durations",
    icon: Scissors,
    fundamental: true,
  },
  {
    id: "staff",
    label: "Staff Management",
    description: "Team directory, roles, and employee oversight",
    icon: Users,
    fundamental: true,
  },
  {
    id: "bookings",
    label: "Appointments & Bookings",
    description: "Online booking, scheduling, and appointment history",
    icon: Calendar,
    fundamental: false,
  },
  {
    id: "gallery",
    label: "Gallery",
    description: "Showcase your work with a visual portfolio",
    icon: ImageIcon,
    fundamental: false,
  },
  {
    id: "pos",
    label: "Point of Sale",
    description: "In-store payments, register, and transaction management",
    icon: ShoppingCart,
    fundamental: false,
  },
  {
    id: "attendance",
    label: "Attendance Tracking",
    description: "Employee check-in/out and work hour tracking",
    icon: ClipboardCheck,
    fundamental: false,
  },
  {
    id: "users",
    label: "Team Permissions",
    description: "Multi-user access with role-based permissions",
    icon: UserCog,
    fundamental: false,
  },
  {
    id: "inventory",
    label: "Inventory & Products",
    description: "Product catalog, stock levels, and inventory tracking",
    icon: Package,
    fundamental: false,
  },
  {
    id: "coupons",
    label: "Coupon Discounts",
    description: "Create discount coupons to boost sales",
    icon: Tag,
    fundamental: false,
  },
]

function SelectServicesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const businessId = searchParams.get("businessId")

  const fundamentalIds = bundles.filter((b) => b.fundamental).map((b) => b.id)
  const optionalBundles = bundles.filter((b) => !b.fundamental)

  const [selected, setSelected] = useState<Set<string>>(new Set(fundamentalIds))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!businessId) {
      router.replace("/signup")
    }
  }, [businessId, router])

  function toggleOptional(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  function selectAllOptional() {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const b of optionalBundles) {
        next.add(b.id)
      }
      return next
    })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!businessId) return

    setError("")
    setLoading(true)

    try {
      const optionalOnly = Array.from(selected).filter((id) => !fundamentalIds.includes(id))
      const res = await fetch("/api/signup/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId, modules: optionalOnly }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || "Failed to save services")
        return
      }

      router.push("/admin/login")
    } catch {
      setError("Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  if (!businessId) return null

  const selectedOptionalCount = optionalBundles.filter((b) => selected.has(b.id)).length

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="w-full max-w-2xl space-y-8">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-xl bg-primary/20">
            <Sparkles className="h-8 w-8 text-primary-light" />
          </div>
          <h1 className="text-2xl font-bold text-white">Set Up Your Business</h1>
          <p className="mt-1 text-sm text-white/50">
            Core features are included. Pick the extras you need.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/30 mb-3">
              Included with your account
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {bundles
                .filter((b) => b.fundamental)
                .map((bundle) => {
                  const Icon = bundle.icon
                  return (
                    <div
                      key={bundle.id}
                      className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15">
                        <Icon className="h-4 w-4 text-primary-light" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white/90">{bundle.label}</p>
                        <p className="text-[11px] text-white/35 leading-snug">{bundle.description}</p>
                      </div>
                      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                        <Check className="h-3 w-3" />
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/30">
                Add optional features
              </p>
              <button
                type="button"
                onClick={selectAllOptional}
                className="text-xs text-primary-light hover:underline"
              >
                Select all
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {optionalBundles.map((bundle) => {
                const Icon = bundle.icon
                const isSelected = selected.has(bundle.id)
                return (
                  <button
                    key={bundle.id}
                    type="button"
                    onClick={() => toggleOptional(bundle.id)}
                    className={cn(
                      "relative flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                      isSelected
                        ? "border-primary bg-primary/10 shadow-lg shadow-primary/5"
                        : "border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20",
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                        isSelected ? "bg-primary/20" : "bg-white/10",
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 transition-colors",
                          isSelected ? "text-primary-light" : "text-white/50",
                        )}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={cn(
                          "text-sm font-medium transition-colors",
                          isSelected ? "text-white" : "text-white/70",
                        )}
                      >
                        {bundle.label}
                      </p>
                      <p className="text-[11px] text-white/35 leading-snug">{bundle.description}</p>
                    </div>
                    <div
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all",
                        isSelected
                          ? "border-primary bg-primary text-white"
                          : "border-white/20 bg-transparent",
                      )}
                    >
                      {isSelected && <Check className="h-3 w-3" />}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-lg bg-red-500/10 border border-red-500/20 px-4 py-2.5 text-sm text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              "Saving..."
            ) : (
              <>
                Continue to Dashboard
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-white/30">
          {selectedOptionalCount} optional feature{selectedOptionalCount !== 1 ? "s" : ""} selected
          {" "}&middot; You can enable more later from Settings
        </p>
      </div>
    </div>
  )
}

export default function SelectServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-light border-t-transparent" />
        </div>
      }
    >
      <SelectServicesContent />
    </Suspense>
  )
}
