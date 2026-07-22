"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { PauseCircle, Store, Clock, User, Package, Scissors, RotateCcw, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCurrency } from "@/lib/hooks"

interface ParkedBill {
  id: string
  shortCode: string
  status: string
  cartItems: {
    items: Array<{
      type: string
      name: string
      price?: number
      amount?: number
      quantity?: number
      serviceId?: string
      productId?: string
      staffId?: string | null
      staffName?: string | null
    }>
    customerName: string | null
    customerEmail: string | null
    customerPhone: string | null
  }
  subtotal: number
  discountAmount: number
  couponCode: string | null
  notes: string | null
  register: { id: string; name: string } | null
  createdAt: string
}

const statusColors: Record<string, { bg: string; text: string; label: string }> = {
  parked: { bg: "bg-purple-500/10", text: "text-purple-600 dark:text-purple-400", label: "Parked" },
  claimed: { bg: "bg-amber-500/10", text: "text-amber-600 dark:text-amber-400", label: "Claimed" },
  completed: { bg: "bg-success-bg", text: "text-success", label: "Completed" },
  cancelled: { bg: "bg-danger-bg", text: "text-danger", label: "Cancelled" },
}

export default function ParkedInvoicesPage() {
  const fmt = useCurrency()
  const router = useRouter()
  const [bills, setBills] = useState<ParkedBill[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<"all" | "parked" | "claimed">("all")
  const [claimingId, setClaimingId] = useState<string | null>(null)

  async function fetchBills() {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/bills/parked")
      const json = await res.json()
      setBills(json.data || [])
    } catch {
      console.error("Failed to fetch parked bills")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchBills() }, [])

  async function handleRetrieve(bill: ParkedBill) {
    setClaimingId(bill.id)
    try {
      const res = await fetch("/api/admin/bills/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billId: bill.id }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Failed to claim" }))
        alert(err.error || "Failed to retrieve bill")
        return
      }
      const parkedData = {
        items: bill.cartItems.items,
        customerName: bill.cartItems.customerName || "",
        customerEmail: bill.cartItems.customerEmail || "",
        customerPhone: bill.cartItems.customerPhone || "",
        discountAmount: bill.discountAmount,
        couponCode: bill.couponCode,
      }
      sessionStorage.setItem("kswms_parked_bill", JSON.stringify(parkedData))
      router.push("/admin/pos")
    } catch (e) {
      console.error("Claim failed:", e)
      alert("Failed to retrieve bill")
    } finally {
      setClaimingId(null)
    }
  }

  async function handleRemove(bill: ParkedBill) {
    if (!confirm(`Remove bill ${bill.shortCode}?`)) return
    try {
      await fetch("/api/admin/bills/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billId: bill.id }),
      })
      fetchBills()
    } catch {
      // ignore
    }
  }

  const filtered = bills.filter((b) => {
    if (filter === "all") return true
    return b.status === filter
  })

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary-text">Parked Invoices</h1>
          <p className="text-sm text-secondary-text">View and manage suspended checkout sessions</p>
        </div>
        <div className="flex items-center gap-2">
          {(["all", "parked", "claimed"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-all capitalize",
                filter === f ? "bg-primary text-white" : "border border-border text-secondary-text hover:bg-card-hover",
              )}
            >
              {f} {f === "parked" ? `(${bills.filter((b) => b.status === "parked").length})` : f === "claimed" ? `(${bills.filter((b) => b.status === "claimed").length})` : `(${bills.length})`}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <PauseCircle className="mx-auto h-12 w-12 text-secondary-text/50" />
          <p className="mt-3 text-sm text-secondary-text">
            {filter === "all" ? "No parked invoices yet" : `No ${filter} invoices`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((bill) => {
            const sc = statusColors[bill.status] || statusColors.parked
            return (
              <div key={bill.id} className="rounded-xl border border-border bg-card p-5 transition-all hover:shadow-sm">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-purple-500/10">
                      <PauseCircle className="h-5 w-5 text-purple-500" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold font-mono text-primary-text">{bill.shortCode}</p>
                        <span className={cn("rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase", sc.bg, sc.text)}>
                          {sc.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-secondary-text">
                        <User className="inline h-3 w-3 mr-0.5" />
                        {bill.cartItems.customerName || "Walk-in Customer"}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(bill.cartItems.items || []).map((item, idx) => (
                          <span key={idx} className="inline-flex items-center gap-1 rounded-md border border-border bg-page px-2 py-1 text-[10px] text-secondary-text">
                            {item.type === "service" ? (
                              <Scissors className="h-2.5 w-2.5 text-primary" />
                            ) : (
                              <Package className="h-2.5 w-2.5 text-emerald-500" />
                            )}
                            {item.name}
                            {item.quantity && item.quantity > 1 && <span className="text-muted-text">x{item.quantity}</span>}
                            <span className="font-medium text-primary-text">
                              {fmt(item.type === "service" ? (item.amount || item.price || 0) : (item.price || 0) * (item.quantity || 1))}
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-primary-text">{fmt(bill.subtotal)}</p>
                    {bill.discountAmount > 0 && (
                      <p className="text-xs text-emerald-400">{"-" + fmt(bill.discountAmount)} off</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <div className="flex items-center gap-4 text-[10px] text-muted-text">
                    {bill.register && (
                      <span className="flex items-center gap-1">
                        <Store className="h-3 w-3" />
                        {bill.register.name}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(bill.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {bill.couponCode && (
                      <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-medium text-emerald-500">
                        {bill.couponCode}
                      </span>
                    )}
                    {bill.status === "parked" && (
                      <button
                        onClick={() => handleRetrieve(bill)}
                        disabled={claimingId === bill.id}
                        className="flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-[10px] font-medium text-white hover:bg-primary/90 transition-colors disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        {claimingId === bill.id ? "Retrieving..." : "Retrieve"}
                      </button>
                    )}
                    {bill.status === "claimed" && (
                      <button
                        onClick={() => handleRemove(bill)}
                        className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-[10px] font-medium text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
