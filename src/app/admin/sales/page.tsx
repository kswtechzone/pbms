"use client"

import { useEffect, useState, useRef, Fragment, type FormEvent } from "react"
import {
  Search, X, Pencil, Trash2, Scissors, Package, DollarSign, MoreVertical,
  Printer, Eye, RotateCcw, CheckCircle, Copy, ChevronDown, ChevronRight, Store,
  PlayCircle, CalendarDays,
} from "lucide-react"
import { format as fnsFormat, isToday } from "date-fns"
import { cn } from "@/lib/utils"
import { useCurrency } from "@/lib/hooks"

interface SaleItem {
  id: string
  type: "service" | "product"
  name: string
  sku: string | null
  quantity: number
  unitPrice: number
  totalPrice: number
  staffName: string | null
}

interface SaleRecord {
  id: string
  saleType: "combined" | "service" | "product" | "parked"
  source: string | null
  customerName: string
  customerEmail: string | null
  customerPhone: string | null
  amount: number
  discountAmount: number
  couponCode: string | null
  paymentMethod: string | null
  paymentStatus: string
  status: string
  notes: string | null
  createdAt: string
  posSessionId: string | null
  registerId: string | null
  registerName: string | null
  items: SaleItem[]
}

interface BusinessInfo {
  name: string
  logo: string | null
  phone: string | null
  email: string | null
  address: string | null
  city: string | null
  state: string | null
  country: string | null
  postalCode: string | null
  tagline: string | null
  gstNumber: string | null
}

export default function SalesHistoryPage() {
  const fmt = useCurrency()
  const [sales, setSales] = useState<SaleRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [customerFilter, setCustomerFilter] = useState("")
  const [productFilter, setProductFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState<"all" | "service" | "product">("all")
  const [sourceFilter, setSourceFilter] = useState<"all" | "pos" | "website" | "walk-in">("all")
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "completed" | "refunded">("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [expandedRow, setExpandedRow] = useState<string | null>(null)

  const [editModal, setEditModal] = useState<SaleRecord | null>(null)
  const [editForm, setEditForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    status: "",
    paymentStatus: "",
    amount: "",
    notes: "",
    discountAmount: "",
  })

  const [viewModal, setViewModal] = useState<SaleRecord | null>(null)
  const [statusModal, setStatusModal] = useState<SaleRecord | null>(null)
  const [statusValue, setStatusValue] = useState("")
  const [paymentStatusValue, setPaymentStatusValue] = useState("")
  const [refundModal, setRefundModal] = useState<SaleRecord | null>(null)
  const [refundReason, setRefundReason] = useState("")

  const [businessInfo, setBusinessInfo] = useState<BusinessInfo | null>(null)

  async function fetchSales() {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (customerFilter) params.set("customer", customerFilter)
    if (productFilter) params.set("product", productFilter)
    if (typeFilter !== "all") params.set("type", typeFilter === "service" ? "bookings" : "products")
    if (sourceFilter !== "all") params.set("source", sourceFilter)
    if (statusFilter !== "all") params.set("status", statusFilter)
    if (dateFrom) params.set("dateFrom", dateFrom)
    if (dateTo) params.set("dateTo", dateTo)
    const res = await fetch(`/api/admin/sales?${params}`)
    if (!res.ok) {
      setSales([])
      setLoading(false)
      return
    }
    const text = await res.text()
    const json = text ? JSON.parse(text) : { data: [] }
    setSales(json.data || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchSales()
    fetch("/api/admin/business").then((r) => r.json()).then((d) => {
      if (d.data) setBusinessInfo(d.data)
    }).catch(() => {})
  }, [search, customerFilter, productFilter, typeFilter, sourceFilter, statusFilter, dateFrom, dateTo])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null)
      }
    }
    if (openMenuId) document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [openMenuId])

  function openEdit(sale: SaleRecord) {
    setEditForm({
      customerName: sale.customerName,
      customerEmail: sale.customerEmail || "",
      customerPhone: sale.customerPhone || "",
      status: sale.status,
      paymentStatus: sale.paymentStatus,
      amount: sale.amount.toString(),
      notes: sale.notes || "",
      discountAmount: sale.discountAmount.toString(),
    })
    setEditModal(sale)
    setOpenMenuId(null)
  }

  async function handleEditSubmit(e: FormEvent) {
    e.preventDefault()
    if (!editModal) return

    if (editModal.saleType === "combined" && editModal.posSessionId) {
      await fetch(`/api/admin/sales/session/${editModal.posSessionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: editForm.customerName,
          customerEmail: editForm.customerEmail || null,
          customerPhone: editForm.customerPhone || null,
          status: editForm.status,
          paymentStatus: editForm.paymentStatus,
          discountAmount: editForm.discountAmount,
          notes: editForm.notes || null,
        }),
      })
    } else {
      const type = editModal.saleType === "service" ? "booking" : "product-sale"
      await fetch(`/api/admin/sales/${type}/${editModal.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: editForm.customerName,
          customerEmail: editForm.customerEmail || null,
          customerPhone: editForm.customerPhone || null,
          status: editForm.status,
          paymentStatus: editForm.paymentStatus,
          notes: editForm.notes || null,
          discountAmount: editForm.discountAmount || undefined,
        }),
      })
    }
    setEditModal(null)
    fetchSales()
  }

  async function handleStatusUpdate() {
    if (!statusModal) return

    if (statusModal.saleType === "combined" && statusModal.posSessionId) {
      await fetch(`/api/admin/sales/session/${statusModal.posSessionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusValue, paymentStatus: paymentStatusValue }),
      })
    } else {
      const type = statusModal.saleType === "service" ? "booking" : "product-sale"
      await fetch(`/api/admin/sales/${type}/${statusModal.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: statusValue, paymentStatus: paymentStatusValue }),
      })
    }
    setStatusModal(null)
    fetchSales()
  }

  async function handleRefund() {
    if (!refundModal) return

    if (refundModal.saleType === "combined" && refundModal.posSessionId) {
      await fetch(`/api/admin/sales/session/${refundModal.posSessionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "refunded", paymentStatus: "refunded", notes: refundReason ? `Refund: ${refundReason}` : "Refunded" }),
      })
      // Restore stock for product items
      for (const item of refundModal.items) {
        if (item.type === "product") {
          await fetch(`/api/admin/sales/product-sale/${item.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "refunded", paymentStatus: "refunded" }),
          })
        }
      }
    } else {
      const type = refundModal.saleType === "service" ? "booking" : "product-sale"
      await fetch(`/api/admin/sales/${type}/${refundModal.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "refunded", paymentStatus: "refunded", notes: refundReason ? `Refund: ${refundReason}` : "Refunded" }),
      })
    }
    setRefundModal(null)
    setRefundReason("")
    fetchSales()
  }

  async function handleDelete(sale: SaleRecord) {
    if (!confirm(`Delete this sale?`)) return
    setOpenMenuId(null)

    if (sale.saleType === "combined" && sale.posSessionId) {
      await fetch(`/api/admin/sales/session/${sale.posSessionId}`, { method: "DELETE" })
    } else {
      const type = sale.saleType === "service" ? "booking" : "product-sale"
      await fetch(`/api/admin/sales/${type}/${sale.id}`, { method: "DELETE" })
    }
    fetchSales()
  }

  function handleDuplicate(sale: SaleRecord) {
    setOpenMenuId(null)
    const params = new URLSearchParams({
      customerName: sale.customerName,
      customerEmail: sale.customerEmail || "",
      customerPhone: sale.customerPhone || "",
    })
    params.set("type", "mixed")
    window.location.href = `/admin/pos?${params.toString()}`
  }

  async function handleCompleteParked(sale: SaleRecord) {
    setOpenMenuId(null)
    try {
      const res = await fetch("/api/admin/bills/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billId: sale.id }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        alert(err.error || "Failed to claim bill")
        return
      }
      const { data: bill } = await res.json()
      const cart = (bill.cartItems as Record<string, unknown>) || {}
      sessionStorage.setItem("kswms_parked_bill", JSON.stringify(cart))
      window.location.href = "/admin/pos"
    } catch {
      alert("Failed to claim bill")
    }
  }

  async function handleCancelParked(sale: SaleRecord) {
    setOpenMenuId(null)
    if (!confirm("Cancel this parked bill?")) return
    try {
      await fetch("/api/admin/bills/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ billId: sale.id }),
      })
      fetchSales()
    } catch {
      // ignore
    }
  }

  function printInvoice(sale: SaleRecord) {
    setOpenMenuId(null)
    const biz = businessInfo
    const logoHtml = biz?.logo ? `<img src="${biz.logo}" style="max-height:60px;max-width:160px;object-fit:contain;margin:0 auto 8px;display:block" />` : ""
    const addressParts = [biz?.address, [biz?.city, biz?.state].filter(Boolean).join(", "), [biz?.country, biz?.postalCode].filter(Boolean).join(" ")].filter(Boolean)
    const addressLine = addressParts.join(", ")

    const itemsHtml = sale.items.map((item) => {
      const label = item.type === "service" ? "Service" : item.sku ? `SKU: ${item.sku}` : "Product"
      const qtyLabel = item.quantity > 1 ? ` × ${item.quantity}` : ""
      const itemPrice = fmt(item.totalPrice)
      return `<div class="item"><div class="row"><span class="name">${item.name} (${label})${qtyLabel}</span><span>${itemPrice}</span></div>${item.staffName ? `<div style="font-size:10px;color:#555;margin-left:8px">Staff: ${item.staffName}</div>` : ""}</div>`
    }).join("")

    const w = window.open("", "_blank", "width=400,height=700")
    if (!w) return
    w.document.write(`<!DOCTYPE html>
<html><head><title>Invoice - ${sale.customerName}</title>
<style>
  body{font-family:'Courier New',monospace;margin:0;padding:20px;font-size:13px;color:#000;max-width:360px;margin:0 auto}
  .header{text-align:center;border-bottom:2px dashed #000;padding-bottom:10px;margin-bottom:10px}
  .header h2{margin:0;font-size:18px}
  .header p{margin:2px 0;font-size:11px}
  .header .tagline{font-style:italic;color:#555;font-size:10px}
  .row{display:flex;justify-content:space-between;padding:3px 0}
  .item{margin:4px 0}
  .name{font-weight:bold}
  .total{border-top:2px solid #000;margin-top:10px;padding-top:8px;font-size:15px;font-weight:bold}
  .footer{text-align:center;margin-top:15px;border-top:2px dashed #000;padding-top:10px;font-size:11px}
  .biz-info{text-align:center;font-size:10px;color:#555;margin-top:4px}
  .badge{display:inline-block;padding:1px 6px;border-radius:3px;font-size:10px;font-weight:bold;text-transform:uppercase}
  .badge-paid{background:#d1fae5;color:#065f46}
  .badge-unpaid{background:#fef3c7;color:#92400e}
  .badge-refunded{background:#dbeafe;color:#1e40af}
  @media print{body{padding:10px}}
</style></head><body>
<div class="header">
  ${logoHtml}
  <h2>${biz?.name || "KSWMS"}</h2>
  ${biz?.tagline ? `<p class="tagline">${biz.tagline}</p>` : ""}
  <p>Sales Invoice</p>
  <p>${new Date(sale.createdAt).toLocaleDateString()} ${new Date(sale.createdAt).toLocaleTimeString()}</p>
</div>
<div class="biz-info">
  ${biz?.phone ? `<p>Phone: ${biz.phone}</p>` : ""}
  ${biz?.email ? `<p>Email: ${biz.email}</p>` : ""}
  ${addressLine ? `<p>${addressLine}</p>` : ""}
  ${biz?.gstNumber ? `<p>GST: ${biz.gstNumber}</p>` : ""}
</div>
<hr style="border:none;border-top:1px dashed #000;margin:10px 0" />
<p><strong>Bill To:</strong></p>
<p>${sale.customerName}</p>
${sale.customerPhone ? `<p>Phone: ${sale.customerPhone}</p>` : ""}
${sale.customerEmail ? `<p>Email: ${sale.customerEmail}</p>` : ""}
<hr style="border:none;border-top:1px dashed #000;margin:10px 0" />
${itemsHtml}
<div class="total">
  ${sale.discountAmount > 0 ? `<div class="row"><span>Discount${sale.couponCode ? ` (${sale.couponCode})` : ""}</span><span>${"-" + fmt(sale.discountAmount)}</span></div>` : ""}
  <div class="row" style="font-size:16px;margin-top:5px"><span>TOTAL</span><span>${fmt(sale.amount - sale.discountAmount)}</span></div>
</div>
<div class="row" style="margin-top:5px"><span>Payment</span><span>${(sale.paymentMethod || "N/A").toUpperCase()}</span></div>
<div class="row"><span>Status</span><span class="badge badge-${sale.paymentStatus}">${sale.paymentStatus}</span></div>
${sale.notes ? `<div style="margin-top:8px;font-size:11px;color:#555"><strong>Notes:</strong> ${sale.notes}</div>` : ""}
<div class="footer"><p>Thank you for your purchase!</p><p>Powered by KSWMS</p></div>
</body></html>`)
    w.document.close()
    w.print()
  }

  const totalRevenue = sales.reduce((sum, s) => sum + s.amount - s.discountAmount, 0)

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary-text">Sales History</h1>
        <p className="text-sm text-secondary-text">View and manage all bookings and product sales</p>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Total Transactions</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{sales.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Products Sold</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">
            {sales.reduce((sum, s) => sum + s.items.filter((i) => i.type === "product").reduce((ps, i) => ps + i.quantity, 0), 0)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Net Revenue</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{fmt(totalRevenue)}</p>
        </div>
      </div>

      {(() => {
        const dayMap = new Map<string, { count: number; revenue: number }>()
        for (const sale of sales) {
          const key = fnsFormat(new Date(sale.createdAt), "yyyy-MM-dd")
          const existing = dayMap.get(key) || { count: 0, revenue: 0 }
          existing.count++
          existing.revenue += sale.amount - sale.discountAmount
          dayMap.set(key, existing)
        }
        const days = Array.from(dayMap.entries()).sort((a, b) => b[0].localeCompare(a[0]))
        if (days.length <= 1) return null
        return (
          <div className="mb-6">
            <p className="text-xs font-medium text-secondary-text mb-2">Day-wise Sales</p>
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
              {days.map(([dateStr, data]) => {
                const date = new Date(dateStr + "T00:00:00")
                const today = isToday(date)
                return (
                  <div
                    key={dateStr}
                    className={cn(
                      "shrink-0 rounded-lg border px-4 py-3 min-w-[140px] transition-colors",
                      today ? "border-primary bg-primary/5" : "border-border bg-card"
                    )}
                  >
                    <p className={cn("text-[11px] font-medium", today ? "text-primary" : "text-secondary-text")}>
                      {fnsFormat(date, "EEE, MMM d")}
                    </p>
                    <p className="text-sm font-bold text-primary-text mt-1">{data.count} sale{data.count !== 1 ? "s" : ""}</p>
                    <p className="text-xs text-secondary-text">{fmt(data.revenue)}</p>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })()}

      <div className="mb-4 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-secondary-text shrink-0" />
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            placeholder="From"
            className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
          />
          <span className="text-xs text-secondary-text">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            placeholder="To"
            className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
          />
          <button
            onClick={() => { const t = fnsFormat(new Date(), "yyyy-MM-dd"); setDateFrom(t); setDateTo(t) }}
            className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-secondary-text hover:bg-page transition-colors"
          >
            Today
          </button>
          {(dateFrom || dateTo) && (
            <button
              onClick={() => { setDateFrom(""); setDateTo("") }}
              className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-secondary-text hover:bg-page transition-colors"
            >
              Clear
            </button>
          )}
        </div>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary-text" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name..."
            className="w-full rounded-lg border border-border bg-card pl-9 pr-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
          />
        </div>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <input
            type="text"
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            placeholder="Filter by customer name..."
            className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
          />
          {customerFilter && (
            <button onClick={() => setCustomerFilter("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-text hover:text-primary-text">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <input
            type="text"
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            placeholder="Filter by product name..."
            className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
          />
          {productFilter && (
            <button onClick={() => setProductFilter("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-text hover:text-primary-text">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
          {(["all", "service", "product"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                typeFilter === t ? "bg-primary text-white" : "text-secondary-text hover:bg-page",
              )}
            >
              {t === "all" ? "All" : t === "service" ? "Services" : "Products"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
          {(["all", "pos", "website", "walk-in"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSourceFilter(s)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                sourceFilter === s ? "bg-primary text-white" : "text-secondary-text hover:bg-page",
              )}
            >
              {s === "all" ? "All Sources" : s === "pos" ? "POS" : s === "website" ? "Website" : "Walk-in"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
          {(["all", "active", "completed", "refunded"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors",
                statusFilter === s ? "bg-primary text-white" : "text-secondary-text hover:bg-page",
              )}
            >
              {s === "all" ? "All Status" : s === "active" ? "Active Bills" : s === "completed" ? "Completed" : "Refunded"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      ) : sales.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <DollarSign className="mx-auto h-12 w-12 text-secondary-text/50" />
          <p className="mt-3 text-sm text-secondary-text">No sales found.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-page">
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text w-8"></th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Customer</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Items</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Amount</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Discount</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-secondary-text">Status</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-secondary-text">Payment</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Source</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Register</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Date</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <Fragment key={sale.id}>
                    <tr className="border-b border-border-light hover:bg-page/50 transition-colors">
                      <td className="px-4 py-3">
                        {sale.items.length > 1 && (
                          <button
                            onClick={() => setExpandedRow(expandedRow === sale.id ? null : sale.id)}
                            className="text-secondary-text hover:text-primary-text transition-colors"
                          >
                            {expandedRow === sale.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn(
                          "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold uppercase",
                          sale.saleType === "combined" && "bg-violet-500/10 text-violet-400",
                          sale.saleType === "service" && "bg-primary/10 text-primary",
                          sale.saleType === "product" && "bg-emerald-500/10 text-emerald-400",
                          sale.saleType === "parked" && "bg-amber-500/10 text-amber-400",
                        )}>
                          {sale.saleType === "combined" ? (
                            <><Scissors className="h-3 w-3" /><Package className="h-3 w-3" /> Mixed</>
                          ) : sale.saleType === "service" ? (
                            <><Scissors className="h-3 w-3" /> Service</>
                          ) : sale.saleType === "parked" ? (
                            <><PlayCircle className="h-3 w-3" /> Active</>
                          ) : (
                            <><Package className="h-3 w-3" /> Product</>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-primary-text">{sale.customerName}</p>
                        {sale.customerEmail && <p className="text-[11px] text-muted-text">{sale.customerEmail}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-primary-text">
                          {sale.items.length === 1
                            ? sale.items[0].name
                            : `${sale.items.length} items (${sale.items.filter((i) => i.type === "service").length} svc, ${sale.items.filter((i) => i.type === "product").length} prod)`}
                        </p>
                        {sale.items.length === 1 && sale.items[0].sku && <p className="text-[11px] text-muted-text">SKU: {sale.items[0].sku}</p>}
                        {sale.items.length === 1 && sale.items[0].quantity > 1 && <p className="text-[11px] text-muted-text">Qty: {sale.items[0].quantity}</p>}
                        {sale.items.length === 1 && sale.items[0].staffName && <p className="text-[11px] text-muted-text">Staff: {sale.items[0].staffName}</p>}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-primary-text">
                        {fmt(sale.amount)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {sale.discountAmount > 0 ? (
                          <span className="text-emerald-400">{"-" + fmt(sale.discountAmount)}</span>
                        ) : (
                          <span className="text-muted-text">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn(
                          "inline-block rounded px-2 py-0.5 text-[10px] font-medium uppercase",
                          sale.status === "completed" && "bg-success-bg text-success",
                          sale.status === "confirmed" && "bg-success-bg text-success",
                          sale.status === "pending" && "bg-warning-bg text-warning",
                          sale.status === "cancelled" && "bg-danger-bg text-danger",
                          sale.status === "refunded" && "bg-info-bg text-info",
                        )}>
                          {sale.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn(
                          "inline-block rounded px-2 py-0.5 text-[10px] font-medium uppercase",
                          sale.paymentStatus === "paid" && "bg-success-bg text-success",
                          sale.paymentStatus === "unpaid" && "bg-warning-bg text-warning",
                          sale.paymentStatus === "refunded" && "bg-info-bg text-info",
                        )}>
                          {sale.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {sale.source ? (
                          <span className={cn(
                            "inline-flex items-center rounded px-2 py-0.5 text-[10px] font-medium",
                            sale.source === "pos" && "bg-emerald-500/10 text-emerald-400",
                            sale.source === "website" && "bg-blue-500/10 text-blue-400",
                            sale.source === "walk-in" && "bg-amber-500/10 text-amber-400",
                            sale.source !== "pos" && sale.source !== "website" && sale.source !== "walk-in" && "bg-secondary-text/10 text-secondary-text",
                          )}>
                            {sale.source === "pos" ? "POS" : sale.source === "website" ? "Online" : sale.source === "walk-in" ? "Walk-in" : sale.source}
                          </span>
                        ) : (
                          <span className="text-muted-text">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {sale.registerName ? (
                          <span className="inline-flex items-center gap-1 rounded bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-400">
                            <Store className="h-3 w-3" />
                            {sale.registerName}
                          </span>
                        ) : (
                          <span className="text-muted-text">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-secondary-text whitespace-nowrap">
                        {new Date(sale.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        {" "}
                        {new Date(sale.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="relative flex items-center justify-end">
                          <button
                            onClick={() => setOpenMenuId(openMenuId === sale.id ? null : sale.id)}
                            className="rounded border border-border px-2 py-1 text-xs text-secondary-text hover:bg-page transition-colors"
                          >
                            <MoreVertical className="h-3 w-3" />
                          </button>

                          {openMenuId === sale.id && (
                            <div ref={menuRef} className="absolute right-0 top-full z-40 mt-1 w-52 rounded-xl border border-border bg-card shadow-xl py-1">
                              {sale.saleType === "parked" && (
                                <>
                                  <button
                                    onClick={() => handleCompleteParked(sale)}
                                    className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                                  >
                                    <PlayCircle className="h-3.5 w-3.5" /> Complete Sale
                                  </button>
                                  <button
                                    onClick={() => handleCancelParked(sale)}
                                    className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 transition-colors"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Cancel Bill
                                  </button>
                                  <div className="my-1 border-t border-border" />
                                </>
                              )}
                              <button
                                onClick={() => { setViewModal(sale); setOpenMenuId(null) }}
                                className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-secondary-text hover:bg-page hover:text-primary-text transition-colors"
                              >
                                <Eye className="h-3.5 w-3.5" /> View Details
                              </button>
                              {sale.saleType !== "parked" && (
                                <button
                                  onClick={() => printInvoice(sale)}
                                  className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-secondary-text hover:bg-page hover:text-primary-text transition-colors"
                                >
                                  <Printer className="h-3.5 w-3.5" /> Print Invoice
                                </button>
                              )}
                              {sale.saleType !== "parked" && (
                                <button
                                  onClick={() => openEdit(sale)}
                                  className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-secondary-text hover:bg-page hover:text-primary-text transition-colors"
                                >
                                  <Pencil className="h-3.5 w-3.5" /> Edit Sale
                                </button>
                              )}
                              {sale.saleType !== "parked" && (
                                <button
                                  onClick={() => { setStatusModal(sale); setStatusValue(sale.status); setPaymentStatusValue(sale.paymentStatus); setOpenMenuId(null) }}
                                  className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-secondary-text hover:bg-page hover:text-primary-text transition-colors"
                                >
                                  <CheckCircle className="h-3.5 w-3.5" /> Change Status
                                </button>
                              )}
                              <button
                                onClick={() => handleDuplicate(sale)}
                                className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-secondary-text hover:bg-page hover:text-primary-text transition-colors"
                              >
                                <Copy className="h-3.5 w-3.5" /> Duplicate to POS
                              </button>
                              {sale.saleType !== "parked" && sale.status !== "refunded" && (
                                <button
                                  onClick={() => { setRefundModal(sale); setOpenMenuId(null) }}
                                  className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-secondary-text hover:bg-page hover:text-amber-500 transition-colors"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" /> Refund
                                </button>
                              )}
                              {sale.saleType !== "parked" && (
                                <>
                                  <div className="my-1 border-t border-border" />
                                  <button
                                    onClick={() => handleDelete(sale)}
                                    className="flex w-full items-center gap-2.5 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 transition-colors"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Delete
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                    {expandedRow === sale.id && sale.items.length > 1 && (
                      <tr key={`${sale.id}-expanded`} className="border-b border-border-light bg-page/30">
                        <td colSpan={12} className="px-4 py-3">
                          <div className="ml-6 space-y-2">
                            {sale.items.map((item) => (
                              <div key={item.id} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2">
                                <div className="flex items-center gap-2">
                                  <span className={cn(
                                    "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase",
                                    item.type === "service" ? "bg-primary/10 text-primary" : "bg-emerald-500/10 text-emerald-400",
                                  )}>
                                    {item.type === "service" ? <Scissors className="h-2.5 w-2.5" /> : <Package className="h-2.5 w-2.5" />}
                                  </span>
                                  <span className="text-xs font-medium text-primary-text">{item.name}</span>
                                  {item.sku && <span className="text-[10px] text-muted-text">({item.sku})</span>}
                                  {item.quantity > 1 && <span className="text-[10px] text-muted-text">× {item.quantity}</span>}
                                  {item.staffName && <span className="text-[10px] text-muted-text">— {item.staffName}</span>}
                                </div>
                                <span className="text-xs font-medium text-primary-text">{fmt(item.totalPrice)}</span>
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
        </div>
      )}

      {/* View Details Modal */}
      {viewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setViewModal(null)}>
          <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow-2xl border border-border max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-primary-text">Sale Details</h3>
              <button onClick={() => setViewModal(null)} className="text-muted-text hover:text-primary-text"><X className="h-5 w-5" /></button>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-lg border border-border bg-page p-3">
                <span className={cn(
                  "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold uppercase",
                  viewModal.saleType === "combined" && "bg-violet-500/10 text-violet-400",
                  viewModal.saleType === "service" && "bg-primary/10 text-primary",
                  viewModal.saleType === "product" && "bg-emerald-500/10 text-emerald-400",
                  viewModal.saleType === "parked" && "bg-amber-500/10 text-amber-400",
                )}>
                  {viewModal.saleType === "combined" ? "Mixed Sale" : viewModal.saleType === "service" ? "Service" : viewModal.saleType === "parked" ? "Active Bill" : "Product"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-[11px] text-muted-text">Customer</p>
                  <p className="font-medium text-primary-text">{viewModal.customerName}</p>
                  {viewModal.customerEmail && <p className="text-xs text-secondary-text">{viewModal.customerEmail}</p>}
                  {viewModal.customerPhone && <p className="text-xs text-secondary-text">{viewModal.customerPhone}</p>}
                </div>
                <div>
                  <p className="text-[11px] text-muted-text">Payment</p>
                  <span className={cn("inline-block rounded px-2 py-0.5 text-[10px] font-medium uppercase",
                    viewModal.paymentStatus === "paid" && "bg-success-bg text-success",
                    viewModal.paymentStatus === "unpaid" && "bg-warning-bg text-warning",
                    viewModal.paymentStatus === "refunded" && "bg-info-bg text-info",
                  )}>{viewModal.paymentStatus}</span>
                  <p className="text-xs text-secondary-text mt-1 capitalize">{viewModal.paymentMethod || "N/A"}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-text">Register</p>
                  {viewModal.registerName ? (
                    <span className="inline-flex items-center gap-1 rounded bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-400">
                      <Store className="h-3 w-3" /> {viewModal.registerName}
                    </span>
                  ) : (
                    <p className="text-xs text-secondary-text">—</p>
                  )}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-page p-3">
                <p className="text-[11px] text-muted-text mb-2">Items</p>
                <div className="space-y-2">
                  {viewModal.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-semibold uppercase",
                          item.type === "service" ? "bg-primary/10 text-primary" : "bg-emerald-500/10 text-emerald-400",
                        )}>
                          {item.type === "service" ? "SVC" : "PRD"}
                        </span>
                        <span className="text-primary-text">{item.name}</span>
                        {item.quantity > 1 && <span className="text-muted-text">× {item.quantity}</span>}
                      </div>
                      <span className="font-medium text-primary-text">{fmt(item.totalPrice)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-[11px] text-muted-text">Subtotal</p>
                  <p className="font-medium text-primary-text">{fmt(viewModal.amount)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-text">Discount</p>
                  <p className="font-medium text-primary-text">{viewModal.discountAmount > 0 ? "-" + fmt(viewModal.discountAmount) : "—"}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-text">Total</p>
                  <p className="font-medium text-primary-text">{fmt(viewModal.amount - viewModal.discountAmount)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-text">Coupon</p>
                  <p className="font-medium text-primary-text">{viewModal.couponCode || "—"}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-text">Status</p>
                  <span className={cn("inline-block rounded px-2 py-0.5 text-[10px] font-medium uppercase",
                    viewModal.status === "completed" && "bg-success-bg text-success",
                    viewModal.status === "confirmed" && "bg-success-bg text-success",
                    viewModal.status === "pending" && "bg-warning-bg text-warning",
                    viewModal.status === "cancelled" && "bg-danger-bg text-danger",
                    viewModal.status === "refunded" && "bg-info-bg text-info",
                  )}>{viewModal.status}</span>
                </div>
                <div className="col-span-2">
                  <p className="text-[11px] text-muted-text">Date</p>
                  <p className="font-medium text-primary-text">{new Date(viewModal.createdAt).toLocaleString()}</p>
                </div>
                {viewModal.notes && (
                  <div className="col-span-2">
                    <p className="text-[11px] text-muted-text">Notes</p>
                    <p className="text-xs text-secondary-text">{viewModal.notes}</p>
                  </div>
                )}
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              {viewModal.saleType === "parked" ? (
                <>
                  <button onClick={() => { setViewModal(null); handleCancelParked(viewModal) }} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10">
                    <Trash2 className="h-3 w-3" /> Cancel
                  </button>
                  <button onClick={() => { setViewModal(null); handleCompleteParked(viewModal) }} className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-600">
                    <PlayCircle className="h-3 w-3" /> Complete Sale
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => printInvoice(viewModal)} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-secondary-text hover:bg-page">
                    <Printer className="h-3 w-3" /> Print
                  </button>
                  <button onClick={() => { setViewModal(null); openEdit(viewModal) }} className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-white hover:bg-primary-dark">
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setEditModal(null)}>
          <div className="w-full max-w-lg rounded-2xl bg-card p-6 shadow-2xl border border-border max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-primary-text">
                Edit Sale {editModal.saleType === "combined" && `(${editModal.items.length} items)`}
              </h3>
              <button onClick={() => setEditModal(null)} className="text-muted-text hover:text-primary-text"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Customer Name</label>
                  <input type="text" value={editForm.customerName} onChange={(e) => setEditForm({ ...editForm, customerName: e.target.value })} className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Email</label>
                  <input type="email" value={editForm.customerEmail} onChange={(e) => setEditForm({ ...editForm, customerEmail: e.target.value })} className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Phone</label>
                  <input type="text" value={editForm.customerPhone} onChange={(e) => setEditForm({ ...editForm, customerPhone: e.target.value })} className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Status</label>
                  <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none">
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Payment Status</label>
                  <select value={editForm.paymentStatus} onChange={(e) => setEditForm({ ...editForm, paymentStatus: e.target.value })} className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none">
                    <option value="paid">Paid</option>
                    <option value="unpaid">Unpaid</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Discount</label>
                  <input type="number" step="0.01" min="0" value={editForm.discountAmount} onChange={(e) => setEditForm({ ...editForm, discountAmount: e.target.value })} className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Notes</label>
                <textarea value={editForm.notes} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} rows={2} className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditModal(null)} className="rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-page">Cancel</button>
                <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change Status Modal */}
      {statusModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setStatusModal(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-card p-6 shadow-2xl border border-border" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-primary-text mb-1">Change Status</h3>
            {statusModal.saleType === "combined" && <p className="text-xs text-secondary-text mb-3">Updates all {statusModal.items.length} records in this transaction</p>}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Order Status</label>
                <select value={statusValue} onChange={(e) => setStatusValue(e.target.value)} className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none">
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Payment Status</label>
                <select value={paymentStatusValue} onChange={(e) => setPaymentStatusValue(e.target.value)} className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none">
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setStatusModal(null)} className="rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-page">Cancel</button>
              <button onClick={handleStatusUpdate} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">Update Status</button>
            </div>
          </div>
        </div>
      )}

      {/* Refund Modal */}
      {refundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setRefundModal(null)}>
          <div className="w-full max-w-sm rounded-2xl bg-card p-6 shadow-2xl border border-border" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-primary-text mb-1">Refund Sale</h3>
            <p className="text-sm text-secondary-text mb-4">
              This will mark the sale as refunded{refundModal.saleType === "combined" ? ` and restore stock for ${refundModal.items.filter((i) => i.type === "product").length} product(s)` : refundModal.saleType === "product" ? " and restore stock" : ""}.
            </p>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Reason (optional)</label>
              <input
                type="text"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="e.g. Customer returned item"
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => { setRefundModal(null); setRefundReason("") }} className="rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-page">Cancel</button>
              <button onClick={handleRefund} className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600">Confirm Refund</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
