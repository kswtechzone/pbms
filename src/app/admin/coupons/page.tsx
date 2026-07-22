"use client"

import { useEffect, useState, type FormEvent } from "react"
import {
  Plus,
  Search,
  X,
  Tag,
  Pencil,
  Trash2,
  Percent,
  DollarSign,
  ToggleLeft,
  ToggleRight,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useCurrency } from "@/lib/hooks"

interface Coupon {
  id: string
  code: string
  description: string | null
  discountType: string
  discountValue: number
  minOrderAmount: number | null
  maxUses: number | null
  usedCount: number
  isActive: boolean
  expiresAt: string | null
  createdAt: string
}

const emptyForm = {
  code: "",
  description: "",
  discountType: "percentage",
  discountValue: "",
  minOrderAmount: "",
  maxUses: "",
  isActive: true,
  expiresAt: "",
}

export default function CouponsPage() {
  const fmt = useCurrency()
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)

  async function fetchCoupons() {
    setLoading(true)
    const res = await fetch("/api/admin/coupons")
    const json = await res.json()
    setCoupons(json.data || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchCoupons()
  }, [])

  const filtered = coupons.filter(
    (c) =>
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase()),
  )

  function openEdit(coupon: Coupon) {
    setForm({
      code: coupon.code,
      description: coupon.description || "",
      discountType: coupon.discountType,
      discountValue: coupon.discountValue.toString(),
      minOrderAmount: coupon.minOrderAmount?.toString() || "",
      maxUses: coupon.maxUses?.toString() || "",
      isActive: coupon.isActive,
      expiresAt: coupon.expiresAt ? coupon.expiresAt.split("T")[0] : "",
    })
    setEditingId(coupon.id)
    setShowForm(true)
  }

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(false)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const url = editingId ? `/api/admin/coupons/${editingId}` : "/api/admin/coupons"
    const method = editingId ? "PUT" : "POST"

    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })

    resetForm()
    fetchCoupons()
  }

  async function deleteCoupon(id: string) {
    if (!confirm("Delete this coupon?")) return
    await fetch(`/api/admin/coupons/${id}`, { method: "DELETE" })
    fetchCoupons()
  }

  function isExpired(coupon: Coupon) {
    return coupon.expiresAt && new Date(coupon.expiresAt) < new Date()
  }

  function isMaxedOut(coupon: Coupon) {
    return coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses
  }

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary-text">Coupons</h1>
          <p className="text-sm text-secondary-text">Create and manage discount coupons</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(!showForm) }}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-all hover:bg-primary-dark"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Cancel" : "Add Coupon"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-8 rounded-xl border border-border bg-card p-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Coupon Code *</label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                required
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm font-mono text-primary-text focus:border-primary focus:outline-none"
                placeholder="SAVE10"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Discount Type *</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, discountType: "percentage" })}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                    form.discountType === "percentage" ? "border-primary bg-primary/10 text-primary" : "border-border text-secondary-text hover:bg-page",
                  )}
                >
                  <Percent className="h-3.5 w-3.5" /> Percent
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, discountType: "fixed" })}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors",
                    form.discountType === "fixed" ? "border-primary bg-primary/10 text-primary" : "border-border text-secondary-text hover:bg-page",
                  )}
                >
                  <DollarSign className="h-3.5 w-3.5" /> Fixed
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">
                {form.discountType === "percentage" ? "Percentage Off *" : "Amount Off *"}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max={form.discountType === "percentage" ? "100" : undefined}
                value={form.discountValue}
                onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                required
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder={form.discountType === "percentage" ? "10" : "5.00"}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Min Order Amount</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.minOrderAmount}
                onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="No minimum"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Max Uses</label>
              <input
                type="number"
                min="1"
                value={form.maxUses}
                onChange={(e) => setForm({ ...form, maxUses: e.target.value })}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="Unlimited"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Expires At</label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-secondary-text mb-1">Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="10% off all services"
              />
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setForm({ ...form, isActive: !form.isActive })} className="flex items-center gap-1.5 text-sm text-primary-text">
                {form.isActive ? <ToggleRight className="h-5 w-5 text-primary" /> : <ToggleLeft className="h-5 w-5 text-secondary-text" />}
                {form.isActive ? "Active" : "Inactive"}
              </button>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={resetForm} className="rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-page">Cancel</button>
            <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              {editingId ? "Update Coupon" : "Create Coupon"}
            </button>
          </div>
        </form>
      )}

      <div className="mb-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary-text" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search coupons..."
            className="w-full rounded-lg border border-border bg-card pl-9 pr-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Tag className="mx-auto h-12 w-12 text-secondary-text/50" />
          <p className="mt-3 text-sm text-secondary-text">No coupons yet. Create your first coupon to offer discounts.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((coupon) => {
            const expired = isExpired(coupon)
            const maxed = isMaxedOut(coupon)
            const disabled = expired || maxed || !coupon.isActive
            return (
              <div
                key={coupon.id}
                className={cn(
                  "flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-all",
                  disabled && "opacity-50",
                )}
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  {coupon.discountType === "percentage" ? (
                    <Percent className="h-5 w-5 text-primary" />
                  ) : (
                    <DollarSign className="h-5 w-5 text-primary" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold font-mono text-primary-text">{coupon.code}</p>
                    {!coupon.isActive && (
                      <span className="rounded bg-secondary-text/10 px-1.5 py-0.5 text-[10px] font-medium text-secondary-text">Inactive</span>
                    )}
                    {expired && (
                      <span className="rounded bg-red-500/10 px-1.5 py-0.5 text-[10px] font-medium text-red-400">Expired</span>
                    )}
                    {maxed && (
                      <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-400">Maxed Out</span>
                    )}
                  </div>
                  <p className="text-xs text-secondary-text">
                    {coupon.discountType === "percentage"
                      ? `${coupon.discountValue}% off`
                      : <>{fmt(coupon.discountValue)} off</>}
                    {coupon.minOrderAmount && <> · Min order {fmt(coupon.minOrderAmount)}</>}
                    {coupon.maxUses && ` · ${coupon.usedCount}/${coupon.maxUses} used`}
                    {coupon.expiresAt && ` · Expires ${new Date(coupon.expiresAt).toLocaleDateString()}`}
                  </p>
                  {coupon.description && (
                    <p className="text-[11px] text-secondary-text/70 mt-0.5">{coupon.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => openEdit(coupon)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-secondary-text hover:bg-page transition-colors">
                    <Pencil className="inline h-3 w-3 mr-1" /> Edit
                  </button>
                  <button onClick={() => deleteCoupon(coupon.id)} className="rounded-lg border border-red-500/20 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
