"use client"

import { useEffect, useState } from "react"
import {
  Search, Users, Phone, Mail, Calendar, DollarSign, ShoppingBag,
  Scissors, Package, X, Eye, Tag, Wallet, ArrowUpCircle, ArrowDownCircle, History,
} from "lucide-react"
import { cn, formatCurrency } from "@/lib/utils"
import Link from "next/link"

interface Customer {
  id: string
  name: string
  email: string | null
  phone: string | null
  notes: string | null
  totalVisits: number
  creditBalance: number
  creditLimit: number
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

interface CreditTransaction {
  id: string
  amount: number
  type: string
  description: string | null
  createdAt: string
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
  const [currency, setCurrency] = useState("USD")

  useEffect(() => {
    const stored = sessionStorage.getItem("kswms_business_currency")
    if (stored && stored !== "USD") setCurrency(stored)
  }, [])

  // Credit management state
  const [creditModal, setCreditModal] = useState<Customer | null>(null)
  const [creditAction, setCreditAction] = useState<"topup" | "deduct" | "limit">("topup")
  const [creditAmount, setCreditAmount] = useState("")
  const [creditDescription, setCreditDescription] = useState("")
  const [creditLoading, setCreditLoading] = useState(false)
  const [creditTransactions, setCreditTransactions] = useState<CreditTransaction[]>([])
  const [showTransactions, setShowTransactions] = useState(false)

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (productFilter) params.set("product", productFilter)
    fetch(`/api/admin/customers?${params}`)
      .then((r) => r.json())
      .then((d) => { if (!cancelled) { setCustomers(d.data || []); setLoading(false) } })
      .catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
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

  async function openCreditModal(customer: Customer) {
    setCreditModal(customer)
    setCreditAction("topup")
    setCreditAmount("")
    setCreditDescription("")
    setShowTransactions(false)
    setCreditTransactions([])
  }

  async function loadCreditTransactions(customerId: string) {
    try {
      const res = await fetch(`/api/admin/customers/credits?customerId=${customerId}`)
      const json = await res.json()
      if (json.data) {
        setCreditTransactions(json.data.transactions || [])
        setShowTransactions(true)
      }
    } catch {
      setCreditTransactions([])
    }
  }

  async function handleCreditSubmit() {
    if (!creditModal || !creditAmount) return
    setCreditLoading(true)
    try {
      if (creditAction === "limit") {
        const res = await fetch("/api/admin/customers/credits", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ customerId: creditModal.id, creditLimit: Number(creditAmount) }),
        })
        if (res.ok) {
          setCustomers((prev) => prev.map((c) => c.id === creditModal.id ? { ...c, creditLimit: Number(creditAmount) } : c))
          setCreditModal({ ...creditModal, creditLimit: Number(creditAmount) })
        }
      } else {
        const res = await fetch("/api/admin/customers/credits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerId: creditModal.id,
            amount: Number(creditAmount),
            type: creditAction,
            description: creditDescription || undefined,
          }),
        })
        if (res.ok) {
          const { data } = await res.json()
          setCustomers((prev) => prev.map((c) => c.id === creditModal.id ? { ...c, creditBalance: data.creditBalance } : c))
          setCreditModal({ ...creditModal, creditBalance: data.creditBalance })
          setCreditAmount("")
          setCreditDescription("")
        }
      }
    } catch {
      // ignore
    } finally {
      setCreditLoading(false)
    }
  }

  const totalRevenue = customers.reduce((s, c) => s + c.totalSpent, 0)
  const avgSpend = customers.length > 0 ? totalRevenue / customers.length : 0
  const totalCreditOutstanding = customers.reduce((s, c) => s + c.creditBalance, 0)

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary-text">Customers</h1>
        <p className="text-sm text-secondary-text">View customer directory, purchase history and credit balances</p>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-5">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Total Customers</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{customers.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Total Revenue</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{formatCurrency(totalRevenue, currency)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Avg. Spend</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{formatCurrency(avgSpend, currency)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Repeat Customers</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{customers.filter((c) => c.totalSpent > 0).length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Credit Outstanding</p>
          <p className={cn("mt-1 text-2xl font-bold", totalCreditOutstanding > 0 ? "text-warning" : "text-success")}>
            {formatCurrency(totalCreditOutstanding, currency)}
          </p>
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
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Credit Balance</th>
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
                      {formatCurrency(customer.totalSpent, currency)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {customer.creditBalance > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-xs font-semibold text-warning">
                          <Wallet className="h-2.5 w-2.5" /> {formatCurrency(customer.creditBalance, currency)}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-text">—</span>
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
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openCreditModal(customer)}
                          className="rounded border border-border px-2 py-1 text-xs text-secondary-text hover:bg-page transition-colors"
                          title="Manage Credit"
                        >
                          <Wallet className="h-3 w-3" />
                        </button>
                        <Link
                          href={`/admin/customers/${customer.id}`}
                          className="rounded border border-border px-2 py-1 text-xs text-secondary-text hover:bg-page transition-colors"
                        >
                          <Eye className="h-3 w-3 inline mr-1" /> View
                        </Link>
                      </div>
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

            <div className="grid grid-cols-5 gap-3 border-b border-border px-6 py-3">
              <div className="text-center">
                <p className="text-[10px] text-muted-text uppercase">Total Spent</p>
                <p className="text-sm font-bold text-primary-text">{formatCurrency(detailModal.totalSpent, currency)}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-muted-text uppercase">Discounts</p>
                <p className="text-sm font-bold text-emerald-400">{formatCurrency(detailModal.totalDiscount, currency)}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-muted-text uppercase">Services</p>
                <p className="text-sm font-bold text-primary">{detailModal.serviceCount}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-muted-text uppercase">Products</p>
                <p className="text-sm font-bold text-emerald-400">{detailModal.productCount}</p>
              </div>
              <div className="text-center">
                <p className="text-[10px] text-muted-text uppercase">Credit Balance</p>
                <p className={cn("text-sm font-bold", detailModal.creditBalance > 0 ? "text-warning" : "text-success")}>
                  {formatCurrency(detailModal.creditBalance, currency)}
                </p>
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
                        <p className="text-xs font-semibold text-primary-text">{formatCurrency(item.totalPrice || item.amount || 0, currency)}</p>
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

      {/* Credit Management Modal */}
      {creditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setCreditModal(null)}>
          <div className="w-full max-w-md rounded-2xl bg-card shadow-2xl border border-border" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold text-primary-text">Credit - {creditModal.name}</h3>
              </div>
              <button onClick={() => setCreditModal(null)} className="rounded-lg p-1.5 text-muted-text hover:bg-page hover:text-primary-text transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-6 py-4">
              <div className="mb-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-page p-3 text-center">
                  <p className="text-[10px] text-muted-text uppercase">Balance</p>
                  <p className={cn("text-lg font-bold", creditModal.creditBalance > 0 ? "text-warning" : "text-success")}>
                    {formatCurrency(creditModal.creditBalance, currency)}
                  </p>
                </div>
                <div className="rounded-lg bg-page p-3 text-center">
                  <p className="text-[10px] text-muted-text uppercase">Limit</p>
                  <p className="text-lg font-bold text-primary-text">
                    {formatCurrency(creditModal.creditLimit, currency)}
                  </p>
                </div>
              </div>

              <div className="mb-4 flex gap-2">
                {(["topup", "deduct", "limit"] as const).map((action) => (
                  <button
                    key={action}
                    onClick={() => { setCreditAction(action); setCreditAmount(""); setCreditDescription("") }}
                    className={cn(
                      "flex-1 rounded-lg border px-3 py-2 text-xs font-medium transition-all",
                      creditAction === action
                        ? "border-primary bg-primary/5 text-primary ring-1 ring-primary"
                        : "border-border bg-page text-secondary-text hover:bg-card-hover",
                    )}
                  >
                    {action === "topup" && <ArrowUpCircle className="h-3 w-3 inline mr-1" />}
                    {action === "deduct" && <ArrowDownCircle className="h-3 w-3 inline mr-1" />}
                    {action === "limit" && <DollarSign className="h-3 w-3 inline mr-1" />}
                    {action === "topup" ? "Add Credit" : action === "deduct" ? "Deduct" : "Set Limit"}
                  </button>
                ))}
              </div>

              <div className="mb-3">
                <label className="block text-xs font-medium text-secondary-text mb-1">
                  {creditAction === "limit" ? "Credit Limit" : "Amount"}
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>

              {creditAction !== "limit" && (
                <div className="mb-4">
                  <label className="block text-xs font-medium text-secondary-text mb-1">Description (optional)</label>
                  <input
                    type="text"
                    value={creditDescription}
                    onChange={(e) => setCreditDescription(e.target.value)}
                    placeholder="e.g. Cash payment, Advance deposit..."
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
              )}

              <button
                onClick={handleCreditSubmit}
                disabled={creditLoading || !creditAmount || Number(creditAmount) <= 0}
                className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50"
              >
                {creditLoading ? "Processing..." : creditAction === "limit" ? "Set Credit Limit" : creditAction === "topup" ? "Add Credit" : "Deduct Credit"}
              </button>

              <button
                onClick={() => loadCreditTransactions(creditModal.id)}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-xs text-secondary-text hover:bg-page transition-colors"
              >
                <History className="h-3 w-3" />
                {showTransactions ? "Hide" : "View"} Transaction History
              </button>

              {showTransactions && (
                <div className="mt-3 max-h-48 overflow-y-auto rounded-lg border border-border bg-page">
                  {creditTransactions.length === 0 ? (
                    <p className="p-3 text-center text-xs text-muted-text">No transactions yet</p>
                  ) : (
                    creditTransactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between border-b border-border-light px-3 py-2 last:border-0">
                        <div className="flex items-center gap-2">
                          {tx.type === "topup" ? (
                            <ArrowUpCircle className="h-3.5 w-3.5 text-success" />
                          ) : (
                            <ArrowDownCircle className="h-3.5 w-3.5 text-danger" />
                          )}
                          <div>
                            <p className="text-xs font-medium text-primary-text">
                              {tx.type === "topup" ? "Credit Added" : tx.type === "deduct" ? "Credit Used" : tx.type === "payment" ? "Payment" : "Adjusted"}
                            </p>
                            {tx.description && <p className="text-[10px] text-muted-text">{tx.description}</p>}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={cn("text-xs font-semibold", tx.type === "topup" ? "text-success" : "text-danger")}>
                            {tx.type === "topup" ? "+" : "-"}{formatCurrency(tx.amount, currency)}
                          </p>
                          <p className="text-[10px] text-muted-text">
                            {new Date(tx.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
