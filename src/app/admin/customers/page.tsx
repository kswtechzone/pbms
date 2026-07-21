"use client"

import { useEffect, useState } from "react"
import {
  Search, Users, Phone, Mail, Calendar, DollarSign, ShoppingBag,
  Scissors, Package, X, Eye, Tag,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface Customer {
  id: string
  name: string
  email: string | null
  phone: string | null
  notes: string | null
  totalVisits: number
  createdAt: string
  totalSpent: number
  totalDiscount: number
  serviceCount: number
  productCount: number
  lastVisit: string | null
  productsBought: string[]
}

interface HistoryItem {
  id: string
  type: "service" | "product"
  name: string
  sku?: string | null
  quantity?: number
  unitPrice?: number
  totalPrice: number
  amount?: number
  staff: string | null
  status?: string
  paymentStatus: string
  date: string
}

interface CustomerDetail extends Customer {
  history: HistoryItem[]
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [productFilter, setProductFilter] = useState("")
  const [detailModal, setDetailModal] = useState<CustomerDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (productFilter) params.set("product", productFilter)
    fetch(`/api/admin/customers?${params}`)
      .then((r) => r.json())
      .then((d) => { setCustomers(d.data || []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [search, productFilter])

  async function openDetail(customer: Customer) {
    setDetailLoading(true)
    setDetailModal(null)
    try {
      const res = await fetch(`/api/admin/customers?detail=${customer.id}`)
      const json = await res.json()
      setDetailModal(json.data || null)
    } catch { setDetailModal(null) }
    setDetailLoading(false)
  }

  const totalRevenue = customers.reduce((s, c) => s + c.totalSpent, 0)
  const avgSpend = customers.length > 0 ? totalRevenue / customers.length : 0

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary-text">Customers</h1>
        <p className="text-sm text-secondary-text">View customer directory, purchase history and product movement</p>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Total Customers</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{customers.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Total Revenue</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">${totalRevenue.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Avg. Spend</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">${avgSpend.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Repeat Customers</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{customers.filter((c) => c.totalSpent > 0).length}</p>
        </div>
      </div>

      <div className="mb-4 flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary-text" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full rounded-lg border border-border bg-card pl-9 pr-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
          />
        </div>
        <div className="relative flex-1 max-w-sm">
          <Package className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary-text" />
          <input
            type="text"
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            placeholder="Filter by product bought..."
            className="w-full rounded-lg border border-border bg-card pl-9 pr-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      ) : customers.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Users className="mx-auto h-12 w-12 text-secondary-text/50" />
          <p className="mt-3 text-sm text-secondary-text">No customers found.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-page">
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Customer</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Contact</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-secondary-text">Services</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-secondary-text">Products</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Total Spent</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Discount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Last Visit</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id} className="border-b border-border-light hover:bg-page/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-primary-text">{customer.name}</p>
                          {customer.productsBought.length > 0 && (
                            <p className="text-[10px] text-muted-text truncate max-w-[180px]">
                              <Tag className="inline h-2.5 w-2.5 mr-0.5" />
                              {customer.productsBought.slice(0, 3).join(", ")}{customer.productsBought.length > 3 ? ` +${customer.productsBought.length - 3}` : ""}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {customer.phone && (
                        <div className="flex items-center gap-1.5 text-xs text-secondary-text">
                          <Phone className="h-3 w-3" /> {customer.phone}
                        </div>
                      )}
                      {customer.email && (
                        <div className="flex items-center gap-1.5 text-xs text-secondary-text">
                          <Mail className="h-3 w-3" /> {customer.email}
                        </div>
                      )}
                      {!customer.phone && !customer.email && <span className="text-xs text-muted-text">—</span>}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                        <Scissors className="h-2.5 w-2.5" /> {customer.serviceCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-400">
                        <ShoppingBag className="h-2.5 w-2.5" /> {customer.productCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-primary-text">
                      ${customer.totalSpent.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {customer.totalDiscount > 0 ? (
                        <span className="text-emerald-400 text-xs">-${customer.totalDiscount.toFixed(2)}</span>
                      ) : (
                        <span className="text-muted-text">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-secondary-text whitespace-nowrap">
                      {customer.lastVisit ? (
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3 w-3" />
                          {new Date(customer.lastVisit).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </div>
                      ) : (
                        <span className="text-muted-text">Never</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openDetail(customer)}
                        disabled={detailLoading}
                        className="rounded border border-border px-2 py-1 text-xs text-secondary-text hover:bg-page transition-colors"
                      >
                        <Eye className="h-3 w-3 inline mr-1" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer Detail Modal */}
      {detailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setDetailModal(null)}>
          <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl bg-card shadow-2xl border border-border flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                  {detailModal.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-primary-text">{detailModal.name}</h3>
                  <div className="flex items-center gap-3 text-xs text-secondary-text">
                    {detailModal.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{detailModal.phone}</span>}
                    {detailModal.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{detailModal.email}</span>}
                  </div>
                </div>
              </div>
              <button onClick={() => setDetailModal(null)} className="rounded-lg p-1.5 text-muted-text hover:bg-page hover:text-primary-text transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-3 border-b border-border px-6 py-3">
              <div className="text-center">
                <p className="text-[10px] text-muted-text uppercase">Total Spent</p>
                <p className="text-sm font-bold text-primary-text">${detailModal.totalSpent.toFixed(2)}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-muted-text uppercase">Discounts</p>
                <p className="text-sm font-bold text-emerald-400">${detailModal.totalDiscount.toFixed(2)}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-muted-text uppercase">Services</p>
                <p className="text-sm font-bold text-primary">{detailModal.serviceCount}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-muted-text uppercase">Products</p>
                <p className="text-sm font-bold text-emerald-400">{detailModal.productCount}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              <p className="text-xs font-semibold text-secondary-text uppercase mb-3">Purchase History ({detailModal.history.length})</p>
              {detailModal.history.length === 0 ? (
                <p className="text-sm text-muted-text text-center py-4">No purchases yet</p>
              ) : (
                <div className="space-y-2">
                  {detailModal.history.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 rounded-lg border border-border bg-page px-3 py-2.5">
                      <span className={cn(
                        "shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase",
                        item.type === "service" ? "bg-primary/10 text-primary" : "bg-emerald-500/10 text-emerald-400",
                      )}>
                        {item.type === "service" ? <Scissors className="h-2.5 w-2.5 inline mr-0.5" /> : <Package className="h-2.5 w-2.5 inline mr-0.5" />}
                        {item.type}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-primary-text truncate">{item.name}</p>
                        <div className="flex items-center gap-2 text-[10px] text-muted-text">
                          {item.sku && <span>SKU: {item.sku}</span>}
                          {item.quantity && item.quantity > 1 && <span>× {item.quantity}</span>}
                          {item.staff && <span>Staff: {item.staff}</span>}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-semibold text-primary-text">${(item.totalPrice || item.amount || 0).toFixed(2)}</p>
                        <p className="text-[10px] text-muted-text">{new Date(item.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                      </div>
                      <span className={cn(
                        "shrink-0 rounded px-1.5 py-0.5 text-[9px] font-medium uppercase",
                        item.paymentStatus === "paid" && "bg-success-bg text-success",
                        item.paymentStatus === "unpaid" && "bg-warning-bg text-warning",
                        item.paymentStatus === "refunded" && "bg-info-bg text-info",
                      )}>
                        {item.paymentStatus}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
