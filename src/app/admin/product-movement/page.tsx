"use client"

import { useEffect, useState, Fragment } from "react"
import { Search, Package, Users, TrendingUp, ChevronDown, ChevronRight, X, Calendar } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCurrency } from "@/lib/hooks"

interface ProductSummary {
  productName: string
  productLine: string
  sku: string | null
  totalQuantity: number
  totalRevenue: number
  uniqueCustomers: number
  customers: Array<{
    name: string
    quantity: number
    totalSpent: number
    lastPurchase: string
  }>
}

interface Transaction {
  id: string
  productName: string
  productLine: string
  sku: string | null
  customerName: string
  quantity: number
  unitPrice: number
  totalPrice: number
  staff: string | null
  paymentStatus: string
  createdAt: string
}

export default function ProductMovementPage() {
  const fmt = useCurrency()
  const [summary, setSummary] = useState<ProductSummary[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [productSearch, setProductSearch] = useState("")
  const [customerSearch, setCustomerSearch] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null)
  const [view, setView] = useState<"summary" | "transactions">("summary")

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (productSearch) params.set("product", productSearch)
    if (customerSearch) params.set("customer", customerSearch)
    if (startDate) params.set("startDate", startDate)
    if (endDate) params.set("endDate", endDate)
    fetch(`/api/admin/product-movement?${params}`)
      .then((r) => r.json())
      .then((d) => {
        setSummary(d.summary || [])
        setTransactions(d.transactions || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [productSearch, customerSearch, startDate, endDate])

  const totalProductsSold = summary.reduce((s, p) => s + p.totalQuantity, 0)
  const totalRevenue = summary.reduce((s, p) => s + p.totalRevenue, 0)
  const totalUniqueCustomers = new Set(transactions.map((t) => t.customerName)).size

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary-text">Product Movement</h1>
        <p className="text-sm text-secondary-text">Track who bought which products, searchable by product and customer</p>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Total Products Sold</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{totalProductsSold}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Total Revenue</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{fmt(totalRevenue)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Unique Customers</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{totalUniqueCustomers}</p>
        </div>
      </div>

      <div className="mb-4 flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary-text" />
          <input
            type="text"
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            placeholder="Search by product name..."
            className="w-full rounded-lg border border-border bg-card pl-9 pr-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
          />
          {productSearch && (
            <button onClick={() => setProductSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-text hover:text-primary-text">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <input
            type="text"
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            placeholder="Search by customer name..."
            className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
          />
          {customerSearch && (
            <button onClick={() => setCustomerSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-text hover:text-primary-text">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5">
          <Calendar className="h-3.5 w-3.5 text-secondary-text" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-transparent text-xs text-primary-text focus:outline-none [color-scheme:dark]"
          />
          <span className="text-xs text-muted-text">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-transparent text-xs text-primary-text focus:outline-none [color-scheme:dark]"
          />
          {(startDate || endDate) && (
            <button onClick={() => { setStartDate(""); setEndDate("") }} className="ml-1 text-muted-text hover:text-primary-text">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1">
          {[
            { label: "Today", days: 0 },
            { label: "7 Days", days: 7 },
            { label: "30 Days", days: 30 },
            { label: "90 Days", days: 90 },
          ].map((preset) => (
            <button
              key={preset.label}
              onClick={() => {
                const end = new Date()
                const start = new Date()
                start.setDate(start.getDate() - preset.days)
                setStartDate(start.toISOString().split("T")[0])
                setEndDate(end.toISOString().split("T")[0])
              }}
              className="rounded-md border border-border bg-card px-2.5 py-1 text-[10px] font-medium text-secondary-text hover:bg-page transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
          {(["summary", "transactions"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                view === v ? "bg-primary text-white" : "text-secondary-text hover:bg-page",
              )}
            >
              {v === "summary" ? "By Product" : "All Transactions"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      ) : view === "summary" ? (
        summary.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-12 text-center">
            <Package className="mx-auto h-12 w-12 text-secondary-text/50" />
            <p className="mt-3 text-sm text-secondary-text">No product movement data found.</p>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-page">
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Product</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Product Line</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">SKU</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-secondary-text">Qty Sold</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-secondary-text">Customers</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Revenue</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text"></th>
                </tr>
              </thead>
              <tbody>
                {summary.map((item) => (
                  <Fragment key={item.productName}>
                    <tr className="border-b border-border-light hover:bg-page/50 transition-colors">
                      <td className="px-4 py-3 font-medium text-primary-text">{item.productName}</td>
                      <td className="px-4 py-3 text-xs text-secondary-text">{item.productLine}</td>
                      <td className="px-4 py-3 text-xs text-secondary-text">{item.sku || "—"}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                          <Package className="h-2.5 w-2.5" /> {item.totalQuantity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-semibold text-emerald-400">
                          <Users className="h-2.5 w-2.5" /> {item.uniqueCustomers}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-primary-text">{fmt(item.totalRevenue)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setExpandedProduct(expandedProduct === item.productName ? null : item.productName)}
                          className="rounded p-1 text-secondary-text hover:bg-page transition-colors"
                        >
                          {expandedProduct === item.productName ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </button>
                      </td>
                    </tr>
                    {expandedProduct === item.productName && item.customers.length > 0 && (
                      <tr>
                        <td colSpan={7} className="bg-page/50 px-8 py-3">
                          <p className="text-[10px] font-semibold text-muted-text uppercase mb-2">Customers who bought this product</p>
                          <div className="space-y-1">
                            {item.customers.map((c) => (
                              <div key={c.name} className="flex items-center justify-between text-xs">
                                <span className="text-primary-text">{c.name}</span>
                                <div className="flex items-center gap-4">
                                  <span className="text-secondary-text">Qty: {c.quantity}</span>
                                  <span className="font-medium text-primary-text">{fmt(c.totalSpent)}</span>
                                  <span className="text-muted-text">{new Date(c.lastPurchase).toLocaleDateString()}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : transactions.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Package className="mx-auto h-12 w-12 text-secondary-text/50" />
          <p className="mt-3 text-sm text-secondary-text">No transactions found.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-page">
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Product</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Customer</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-secondary-text">Qty</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Unit Price</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Total</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Staff</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Status</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id} className="border-b border-border-light hover:bg-page/50 transition-colors">
                  <td className="px-4 py-3 text-xs text-secondary-text whitespace-nowrap">
                    {new Date(t.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-primary-text">{t.productName}</p>
                    <p className="text-[10px] text-muted-text">{t.productLine}{t.sku ? ` • SKU: ${t.sku}` : ""}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-primary-text">{t.customerName}</td>
                  <td className="px-4 py-3 text-center text-xs text-secondary-text">{t.quantity}</td>
                  <td className="px-4 py-3 text-right text-xs text-secondary-text">{fmt(t.unitPrice)}</td>
                  <td className="px-4 py-3 text-right font-medium text-primary-text">{fmt(t.totalPrice)}</td>
                  <td className="px-4 py-3 text-xs text-secondary-text">{t.staff || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      "inline-block rounded px-1.5 py-0.5 text-[10px] font-medium capitalize",
                      t.paymentStatus === "paid" && "bg-success-bg text-success",
                      t.paymentStatus === "unpaid" && "bg-warning-bg text-warning",
                      t.paymentStatus === "refunded" && "bg-info-bg text-info",
                    )}>
                      {t.paymentStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
