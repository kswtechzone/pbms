"use client"

import { useEffect, useState, Fragment } from "react"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft, Phone, Mail, Calendar, Wallet, TrendingUp, ShoppingBag,
  Scissors, Package, ArrowUpCircle, ArrowDownCircle, History,
  ChevronDown, ChevronUp, CreditCard, DollarSign, Target, Pencil, Check, X,
} from "lucide-react"
import { cn, formatCurrency } from "@/lib/utils"
import { useCurrency } from "@/lib/hooks"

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

export default function CustomerDetailPage() {
  const params = useParams()
  const router = useRouter()
  const currencyFormatter = useCurrency()
  const id = params.id as string

  const [customer, setCustomer] = useState<CustomerDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<"all" | "service" | "product">("all")
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  const [creditAction, setCreditAction] = useState<"topup" | "deduct" | "limit">("topup")
  const [creditAmount, setCreditAmount] = useState("")
  const [creditDescription, setCreditDescription] = useState("")
  const [creditLoading, setCreditLoading] = useState(false)
  const [creditTransactions, setCreditTransactions] = useState<CreditTransaction[]>([])
  const [transactionsLoading, setTransactionsLoading] = useState(false)

  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState("")
  const [editEmail, setEditEmail] = useState("")
  const [editPhone, setEditPhone] = useState("")
  const [editNotes, setEditNotes] = useState("")
  const [editLoading, setEditLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetch(`/api/admin/customers?detail=${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) {
          setCustomer(d.data || null)
          setLoading(false)
        }
      })
      .catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [id])

  useEffect(() => {
    let cancelled = false
    setTransactionsLoading(true)
    fetch(`/api/admin/customers/credits?customerId=${id}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) {
          setCreditTransactions(d.data?.transactions || [])
          setTransactionsLoading(false)
        }
      })
      .catch(() => { if (!cancelled) setTransactionsLoading(false) })
    return () => { cancelled = true }
  }, [id])

  async function handleCreditSubmit() {
    if (!customer || !creditAmount) return
    setCreditLoading(true)
    try {
      if (creditAction === "limit") {
        const res = await fetch("/api/admin/customers/credits", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ customerId: customer.id, creditLimit: Number(creditAmount) }),
        })
        if (res.ok) {
          setCustomer((prev) => prev ? { ...prev, creditLimit: Number(creditAmount) } : prev)
        }
      } else {
        const res = await fetch("/api/admin/customers/credits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerId: customer.id,
            amount: Number(creditAmount),
            type: creditAction,
            description: creditDescription || undefined,
          }),
        })
        if (res.ok) {
          const { data } = await res.json()
          setCustomer((prev) =>
            prev ? { ...prev, creditBalance: data.creditBalance } : prev
          )
          setCreditAmount("")
          setCreditDescription("")
          const txRes = await fetch(`/api/admin/customers/credits?customerId=${customer.id}`)
          const txJson = await txRes.json()
          if (txJson.data) setCreditTransactions(txJson.data.transactions || [])
        }
      }
    } catch {
      // ignore
    } finally {
      setCreditLoading(false)
    }
  }

  function toggleRow(id: string) {
    setExpandedRows((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function startEditing() {
    if (!customer) return
    setEditName(customer.name)
    setEditEmail(customer.email || "")
    setEditPhone(customer.phone || "")
    setEditNotes(customer.notes || "")
    setEditing(true)
  }

  async function handleEditSubmit() {
    if (!customer || !editName.trim()) return
    setEditLoading(true)
    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          email: editEmail.trim() || null,
          phone: editPhone.trim() || null,
          notes: editNotes.trim() || null,
        }),
      })
      if (res.ok) {
        setCustomer((prev) => prev ? {
          ...prev,
          name: editName.trim(),
          email: editEmail.trim() || null,
          phone: editPhone.trim() || null,
          notes: editNotes.trim() || null,
        } : prev)
        setEditing(false)
      }
    } catch {
      // ignore
    } finally {
      setEditLoading(false)
    }
  }

  const filteredHistory = customer
    ? tab === "all"
      ? customer.history
      : customer.history.filter((h) => h.type === tab)
    : []

  const avgOrderValue = customer && customer.totalVisits > 0
    ? customer.totalSpent / customer.totalVisits
    : 0

  const creditUsagePercent = customer && customer.creditLimit > 0
    ? Math.min((customer.creditBalance / customer.creditLimit) * 100, 100)
    : 0

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 rounded bg-card" />
          <div className="h-6 w-72 rounded bg-card" />
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-card" />
            ))}
          </div>
          <div className="h-64 rounded-xl bg-card" />
        </div>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="p-8">
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <p className="text-sm text-secondary-text">Customer not found.</p>
          <button
            onClick={() => router.push("/admin/customers")}
            className="mt-4 text-sm text-primary hover:underline"
          >
            Back to customers
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.push("/admin/customers")}
          className="rounded-lg border border-border p-2 text-secondary-text hover:bg-card-hover transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          {editing ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-base font-bold text-primary shrink-0">
                  {editName.charAt(0).toUpperCase() || "?"}
                </div>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="flex-1 rounded-lg border border-border bg-card px-3 py-2 text-lg font-bold text-primary-text focus:border-primary focus:outline-none"
                  placeholder="Customer name"
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
                  <Mail className="h-4 w-4 text-muted-text shrink-0" />
                  <input
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="flex-1 bg-transparent text-sm text-primary-text placeholder:text-muted-text focus:outline-none"
                    placeholder="Email"
                    type="email"
                  />
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
                  <Phone className="h-4 w-4 text-muted-text shrink-0" />
                  <input
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="flex-1 bg-transparent text-sm text-primary-text placeholder:text-muted-text focus:outline-none"
                    placeholder="Phone"
                  />
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
                  <input
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="flex-1 bg-transparent text-sm text-primary-text placeholder:text-muted-text focus:outline-none"
                    placeholder="Notes"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleEditSubmit}
                  disabled={editLoading || !editName.trim()}
                  className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-50"
                >
                  <Check className="h-4 w-4" /> {editLoading ? "Saving..." : "Save"}
                </button>
                <button
                  onClick={() => setEditing(false)}
                  className="flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-secondary-text hover:bg-page"
                >
                  <X className="h-4 w-4" /> Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-base font-bold text-primary">
                {customer.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-primary-text">{customer.name}</h1>
                  <button
                    onClick={startEditing}
                    className="rounded-lg border border-border p-1.5 text-muted-text hover:bg-page hover:text-primary-text transition-colors"
                    title="Edit customer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-4 text-sm text-secondary-text mt-0.5">
                  {customer.email && (
                    <span className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5" /> {customer.email}
                    </span>
                  )}
                  {customer.phone && (
                    <span className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5" /> {customer.phone}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Member since {new Date(customer.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                  </span>
                </div>
                {customer.notes && (
                  <p className="text-xs text-muted-text mt-1">{customer.notes}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-primary" />
            <p className="text-xs text-secondary-text">Total Spent</p>
          </div>
          <p className="mt-1.5 text-xl font-bold text-primary-text">{currencyFormatter(customer.totalSpent)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <p className="text-xs text-secondary-text">Total Visited</p>
          </div>
          <p className="mt-1.5 text-xl font-bold text-primary-text">{customer.totalVisits}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-violet-400" />
            <p className="text-xs text-secondary-text">Avg. Order Value</p>
          </div>
          <p className="mt-1.5 text-xl font-bold text-primary-text">{currencyFormatter(avgOrderValue)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <Wallet className={cn("h-4 w-4", customer.creditBalance > 0 ? "text-warning" : "text-success")} />
            <p className="text-xs text-secondary-text">Credit Balance</p>
          </div>
          <p className={cn("mt-1.5 text-xl font-bold", customer.creditBalance > 0 ? "text-warning" : "text-success")}>
            {currencyFormatter(customer.creditBalance)}
          </p>
        </div>
      </div>

      {/* Credit Section */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-primary-text">Credit Management</h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-secondary-text">Limit: {currencyFormatter(customer.creditLimit)}</span>
            </div>
          </div>
        </div>

        <div className="p-6 grid gap-6 lg:grid-cols-2">
          {/* Left: Balance & Progress */}
          <div className="space-y-4">
            <div>
              <p className="text-xs text-secondary-text uppercase tracking-wider mb-1">Current Balance</p>
              <p className={cn("text-3xl font-bold", customer.creditBalance > 0 ? "text-warning" : "text-success")}>
                {currencyFormatter(customer.creditBalance)}
              </p>
            </div>

            {customer.creditLimit > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-secondary-text">
                  <span>Credit Usage</span>
                  <span>{creditUsagePercent.toFixed(0)}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-page overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      creditUsagePercent > 80 ? "bg-danger" : creditUsagePercent > 50 ? "bg-warning" : "bg-success",
                    )}
                    style={{ width: `${creditUsagePercent}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => { setCreditAction("topup"); setCreditAmount(""); setCreditDescription("") }}
                className={cn(
                  "flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition-all",
                  creditAction === "topup"
                    ? "border-success bg-success/10 text-success ring-1 ring-success"
                    : "border-border bg-page text-secondary-text hover:bg-card-hover",
                )}
              >
                <ArrowUpCircle className="h-4 w-4 inline mr-1.5" />Top Up
              </button>
              <button
                onClick={() => { setCreditAction("deduct"); setCreditAmount(""); setCreditDescription("") }}
                className={cn(
                  "flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition-all",
                  creditAction === "deduct"
                    ? "border-danger bg-danger/10 text-danger ring-1 ring-danger"
                    : "border-border bg-page text-secondary-text hover:bg-card-hover",
                )}
              >
                <ArrowDownCircle className="h-4 w-4 inline mr-1.5" />Deduct
              </button>
              <button
                onClick={() => { setCreditAction("limit"); setCreditAmount(""); setCreditDescription("") }}
                className={cn(
                  "flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition-all",
                  creditAction === "limit"
                    ? "border-primary bg-primary/5 text-primary ring-1 ring-primary"
                    : "border-border bg-page text-secondary-text hover:bg-card-hover",
                )}
              >
                <DollarSign className="h-4 w-4 inline mr-1.5" />Set Limit
              </button>
            </div>

            {/* Inline Form */}
            <div className="rounded-lg border border-border bg-page p-4 space-y-3">
              <div>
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
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>
              {creditAction !== "limit" && (
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Description (optional)</label>
                  <input
                    type="text"
                    value={creditDescription}
                    onChange={(e) => setCreditDescription(e.target.value)}
                    placeholder="e.g. Cash payment, Advance deposit..."
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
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
            </div>
          </div>

          {/* Right: Recent Credit Transactions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-secondary-text">
                <History className="h-4 w-4" /> Recent Transactions
              </h3>
            </div>
            <div className="rounded-lg border border-border bg-page max-h-80 overflow-y-auto">
              {transactionsLoading ? (
                <div className="p-6 text-center text-sm text-muted-text">Loading...</div>
              ) : creditTransactions.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-text">No transactions yet</div>
              ) : (
                creditTransactions.slice(0, 10).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between border-b border-border-light px-4 py-3 last:border-0">
                    <div className="flex items-center gap-3">
                      {tx.type === "topup" ? (
                        <ArrowUpCircle className="h-4 w-4 text-success shrink-0" />
                      ) : (
                        <ArrowDownCircle className="h-4 w-4 text-danger shrink-0" />
                      )}
                      <div>
                        <p className="text-sm font-medium text-primary-text">
                          {tx.type === "topup" ? "Credit Added" : tx.type === "deduct" ? "Credit Used" : tx.type === "payment" ? "Payment" : "Adjusted"}
                        </p>
                        {tx.description && <p className="text-xs text-muted-text">{tx.description}</p>}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={cn("text-sm font-semibold", tx.type === "topup" ? "text-success" : "text-danger")}>
                        {tx.type === "topup" ? "+" : "-"}{formatCurrency(tx.amount)}
                      </p>
                      <p className="text-[10px] text-muted-text">
                        {new Date(tx.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Purchase History */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-primary-text">Purchase History</h2>
            <div className="flex items-center gap-1 rounded-lg border border-border bg-page p-0.5">
              {(["all", "service", "product"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                    tab === t
                      ? "bg-card text-primary-text shadow-sm"
                      : "text-secondary-text hover:text-primary-text",
                  )}
                >
                  {t === "all" ? "All" : t === "service" ? "Services" : "Products"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-12 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-secondary-text/50" />
            <p className="mt-2 text-sm text-secondary-text">No {tab === "all" ? "" : tab} purchases found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-page">
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Item</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-secondary-text">Type</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Amount</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-secondary-text">Payment</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-secondary-text">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text"></th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((item) => (
                  <Fragment key={item.id}>
                    <tr
                      className="border-b border-border-light hover:bg-page/50 transition-colors cursor-pointer"
                      onClick={() => toggleRow(item.id)}
                    >
                      <td className="px-4 py-3 text-xs text-secondary-text whitespace-nowrap">
                        {new Date(item.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-primary-text">{item.name}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          item.type === "service"
                            ? "bg-primary/10 text-primary"
                            : "bg-emerald-500/10 text-emerald-400",
                        )}>
                          {item.type === "service" ? <Scissors className="h-2.5 w-2.5" /> : <Package className="h-2.5 w-2.5" />}
                          {item.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-primary-text">
                        {currencyFormatter(item.totalPrice || item.amount || 0)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn(
                          "inline-block rounded px-1.5 py-0.5 text-[10px] font-medium uppercase",
                          item.paymentStatus === "paid" && "bg-success-bg text-success",
                          item.paymentStatus === "unpaid" && "bg-warning-bg text-warning",
                          item.paymentStatus === "refunded" && "bg-info-bg text-info",
                        )}>
                          {item.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {item.status ? (
                          <span className={cn(
                            "inline-block rounded px-1.5 py-0.5 text-[10px] font-medium capitalize",
                            item.status === "completed" && "bg-success-bg text-success",
                            item.status === "cancelled" && "bg-danger/10 text-danger",
                            item.status === "pending" && "bg-warning-bg text-warning",
                          )}>
                            {item.status}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-text">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {expandedRows.has(item.id) ? (
                          <ChevronUp className="h-4 w-4 inline text-muted-text" />
                        ) : (
                          <ChevronDown className="h-4 w-4 inline text-muted-text" />
                        )}
                      </td>
                    </tr>
                    {expandedRows.has(item.id) && (
                      <tr key={`${item.id}-detail`} className="bg-page/50">
                        <td colSpan={7} className="px-4 py-3">
                          <div className="grid grid-cols-3 gap-4 text-xs">
                            <div>
                              <span className="text-muted-text">Staff: </span>
                              <span className="text-primary-text">{item.staff || "—"}</span>
                            </div>
                            {item.sku && (
                              <div>
                                <span className="text-muted-text">SKU: </span>
                                <span className="text-primary-text">{item.sku}</span>
                              </div>
                            )}
                            {item.quantity && item.quantity > 1 && (
                              <div>
                                <span className="text-muted-text">Qty: </span>
                                <span className="text-primary-text">×{item.quantity}</span>
                              </div>
                            )}
                            {item.unitPrice && (
                              <div>
                                <span className="text-muted-text">Unit Price: </span>
                                <span className="text-primary-text">{currencyFormatter(item.unitPrice)}</span>
                              </div>
                            )}
                            <div>
                              <span className="text-muted-text">Date: </span>
                              <span className="text-primary-text">
                                {new Date(item.date).toLocaleDateString("en-US", {
                                  weekday: "short",
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                  hour: "numeric",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
