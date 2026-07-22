"use client"

import { useEffect, useState } from "react"
import { Store, Clock, DollarSign, X, Printer, Check, Pencil, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCurrency } from "@/lib/hooks"

interface ActiveSession {
  id: string
  openingFloat: number
  openedAt: string
}

interface Register {
  id: string
  name: string
  isActive: boolean
  activeSession: ActiveSession | null
  createdAt: string
}

interface CloseSummary {
  registerId: string
  sessionId: string
  openingFloat: number
  byMethod: Record<string, number>
  totalExpected: number
  openedAt: string
}

interface CloseReportData {
  registerName: string
  date: string
  openedAt: string
  closedAt: string
  openingFloat: number
  byMethod: Record<string, number>
  totalExpected: number
  actualByMethod: Record<string, number>
  notes: string
}

export default function RegisterPage() {
  const fmt = useCurrency()
  const [register, setRegister] = useState<Register | null>(null)
  const [loading, setLoading] = useState(true)

  const [openShiftModal, setOpenShiftModal] = useState(false)
  const [openingFloat, setOpeningFloat] = useState("")
  const [openingNotes, setOpeningNotes] = useState("")
  const [openingLoading, setOpeningLoading] = useState(false)

  const [closeRegisterOpen, setCloseRegisterOpen] = useState(false)
  const [closeSummary, setCloseSummary] = useState<CloseSummary | null>(null)
  const [actualAmounts, setActualAmounts] = useState<Record<string, string>>({})
  const [closeNotes, setCloseNotes] = useState("")
  const [closeLoading, setCloseLoading] = useState(false)

  const [closeReportData, setCloseReportData] = useState<CloseReportData | null>(null)

  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState("")

  const [historyDate, setHistoryDate] = useState(() => new Date().toISOString().split("T")[0])
  const [sessions, setSessions] = useState<Array<{
    id: string; status: string; openingFloat: number; closingFloat: number | null;
    actualCash: number | null; expectedCash: number | null; byMethod: Record<string, number>;
    totalSales: number; totalWithOpening: number; openedAt: string; closedAt: string | null; notes: string | null
  }>>([])
  const [sessionsLoading, setSessionsLoading] = useState(false)

  const [editSession, setEditSession] = useState<typeof sessions[0] | null>(null)
  const [editClosingFloat, setEditClosingFloat] = useState("")
  const [editActualCash, setEditActualCash] = useState("")
  const [editNotes, setEditNotes] = useState("")
  const [editLoading, setEditLoading] = useState(false)

  async function fetchRegister() {
    setLoading(true)
    const res = await fetch("/api/admin/registers")
    const json = await res.json()
    const data = json.data
    setRegister(data)
    setNameDraft(data?.name || "")
    setLoading(false)
  }

  useEffect(() => {
    fetchRegister()
  }, [])

  async function fetchSessions(date: string) {
    if (!register) return
    setSessionsLoading(true)
    try {
      const res = await fetch(`/api/admin/registers/${register.id}/sessions?date=${date}`)
      const json = await res.json()
      setSessions(json.data || [])
    } catch {
      setSessions([])
    } finally {
      setSessionsLoading(false)
    }
  }

  useEffect(() => {
    if (register) fetchSessions(historyDate)
  }, [register?.id, historyDate])

  async function handleEditSession() {
    if (!register || !editSession) return
    setEditLoading(true)
    try {
      const res = await fetch(`/api/admin/registers/${register.id}/sessions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: editSession.id,
          closingFloat: editClosingFloat !== "" ? parseFloat(editClosingFloat) : undefined,
          actualCash: editActualCash !== "" ? parseFloat(editActualCash) : undefined,
          notes: editNotes,
        }),
      })
      if (res.ok) {
        setEditSession(null)
        fetchSessions(historyDate)
      }
    } finally {
      setEditLoading(false)
    }
  }

  async function saveName() {
    if (!register || !nameDraft.trim()) return
    await fetch("/api/admin/registers", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: nameDraft.trim() }),
    })
    setEditingName(false)
    fetchRegister()
  }

  async function openShift() {
    if (!register || !openingFloat) return
    setOpeningLoading(true)
    try {
      await fetch("/api/admin/registers/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "open",
          registerId: register.id,
          openingFloat: parseFloat(openingFloat),
          notes: openingNotes || undefined,
        }),
      })
      setOpenShiftModal(false)
      setOpeningFloat("")
      setOpeningNotes("")
      fetchRegister()
    } finally {
      setOpeningLoading(false)
    }
  }

  async function openCloseRegister() {
    if (!register) return
    const res = await fetch(`/api/admin/registers/${register.id}/close-summary`)
    const json = await res.json()
    const data = json.data as CloseSummary
    setCloseSummary(data)
    const amounts: Record<string, string> = {}
    Object.keys(data.byMethod).forEach((m) => { amounts[m] = "" })
    setActualAmounts(amounts)
    setCloseNotes("")
    setCloseRegisterOpen(true)
  }

  async function handleCloseRegister() {
    if (!register || !closeSummary) return
    setCloseLoading(true)
    try {
      const actualByMethod: Record<string, number> = {}
      Object.entries(actualAmounts).forEach(([method, val]) => {
        actualByMethod[method] = parseFloat(val) || 0
      })

      await fetch("/api/admin/registers/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "close",
          registerId: register.id,
          closingFloat: parseFloat(actualAmounts["cash"] || "0"),
          actualCash: parseFloat(actualAmounts["cash"] || "0"),
          actualByPaymentMethod: actualByMethod,
          notes: closeNotes || undefined,
        }),
      })

      setCloseReportData({
        registerName: register.name,
        date: new Date().toISOString().split("T")[0],
        openedAt: closeSummary.openedAt,
        closedAt: new Date().toISOString(),
        openingFloat: closeSummary.openingFloat,
        byMethod: closeSummary.byMethod,
        totalExpected: closeSummary.totalExpected,
        actualByMethod: actualByMethod,
        notes: closeNotes,
      })

      setCloseRegisterOpen(false)
      setCloseSummary(null)
      fetchRegister()
    } finally {
      setCloseLoading(false)
    }
  }

  function handlePrintCloseReport() {
    if (!closeReportData) return
    const d = closeReportData
    const methods = Object.keys(d.byMethod)
    const totalActual = Object.values(d.actualByMethod).reduce((s, v) => s + v, 0)
    const totalDiff = totalActual - d.totalExpected
    const methodRows = methods.map((method) => {
      const expected = d.byMethod[method] || 0
      const actual = d.actualByMethod[method] || 0
      const diff = actual - expected
      return `<tr>
        <td style="text-transform:capitalize;font-weight:600">${method}</td>
        <td class="text-right">${fmt(expected)}</td>
        <td class="text-right">${fmt(actual)}</td>
        <td class="text-right ${diff >= 0 ? "positive" : "negative"}">${diff >= 0 ? "+" : ""}${fmt(diff)}</td>
      </tr>`
    }).join("")
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<html><head><title>Daily Report - ${d.registerName}</title><style>
      body{font-family:system-ui,sans-serif;padding:24px;font-size:12px;color:#1a1a1a;margin:0}
      h1{font-size:20px;margin:0 0 2px}h2{font-size:14px;margin:16px 0 8px;color:#555;border-bottom:1px solid #eee;padding-bottom:4px}
      .subtitle{color:#888;font-size:11px;margin:0 0 16px}
      table{width:100%;border-collapse:collapse}th,td{padding:6px 8px;text-align:left;border-bottom:1px solid #f0f0f0}
      th{font-size:10px;text-transform:uppercase;color:#888;font-weight:600}
      .text-right{text-align:right}.text-center{text-align:center}
      .positive{color:#16a34a}.negative{color:#dc2626}
      .summary-grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin:12px 0}
      .summary-box{border:1px solid #eee;padding:10px;border-radius:8px}
      .label{font-size:10px;color:#888;margin-bottom:2px}.value{font-size:18px;font-weight:700}
      .divider{border-top:2px solid #333;margin:16px 0}
      @media print{body{padding:12px}}
    </style></head><body>
      <h1>${d.registerName}</h1>
      <p class="subtitle">Daily Sales Report &middot; ${new Date(d.date + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
      <p class="subtitle">Shift: ${new Date(d.openedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })} &rarr; ${new Date(d.closedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</p>

      <div class="summary-grid">
        <div class="summary-box"><div class="label">Opening Float</div><div class="value">${fmt(d.openingFloat)}</div></div>
        <div class="summary-box"><div class="label">Expected Total</div><div class="value">${fmt(d.totalExpected)}</div></div>
        <div class="summary-box"><div class="label">Date</div><div class="value" style="font-size:13px">${new Date(d.date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</div></div>
      </div>

      <h2>Sales by Payment Method</h2>
      <table>
        <thead><tr><th>Method</th><th class="text-right">Expected</th><th class="text-right">Actual</th><th class="text-right">Difference</th></tr></thead>
        <tbody>
          ${methodRows}
        </tbody>
        <tfoot>
          <tr style="font-weight:700;border-top:2px solid #333">
            <td>Total</td>
            <td class="text-right">${fmt(d.totalExpected)}</td>
            <td class="text-right">${fmt(totalActual)}</td>
            <td class="text-right">${totalDiff >= 0 ? "+" : ""}${fmt(totalDiff)}</td>
          </tr>
        </tfoot>
      </table>

      ${d.notes ? `<div style="margin-top:16px;padding:10px;border:1px solid #eee;border-radius:8px;background:#fafafa">
        <div class="label">Notes</div>
        <div style="margin-top:4px">${d.notes}</div>
      </div>` : ""}

      <div class="divider"></div>
      <p style="text-align:center;color:#aaa;font-size:10px">Generated ${new Date().toLocaleString()} &middot; KSWMS</p>
    </body></html>`)
    w.document.close()
    w.print()
  }

  if (loading) {
    return (
      <div className="p-8 max-w-3xl">
        <div className="h-8 w-48 animate-pulse rounded bg-card mb-8" />
        <div className="h-32 animate-pulse rounded-xl bg-card" />
      </div>
    )
  }

  if (!register) {
    return (
      <div className="p-8 max-w-3xl">
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Store className="mx-auto h-12 w-12 text-secondary-text/50" />
          <p className="mt-3 text-sm text-secondary-text">No register found.</p>
        </div>
      </div>
    )
  }

  const isOpen = register.activeSession !== null

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <div className="flex items-center gap-3">
          {editingName ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="rounded-lg border border-border bg-page px-3 py-1.5 text-xl font-bold text-primary-text focus:border-primary focus:outline-none"
                autoFocus
                onKeyDown={(e) => { if (e.key === "Enter") saveName(); if (e.key === "Escape") setEditingName(false) }}
              />
              <button onClick={saveName} className="rounded-lg bg-primary p-1.5 text-white hover:bg-primary/90 transition-colors">
                <Check className="h-4 w-4" />
              </button>
              <button onClick={() => setEditingName(false)} className="rounded-lg border border-border p-1.5 text-secondary-text hover:bg-page transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-primary-text">{register.name}</h1>
              <button onClick={() => setEditingName(true)} className="rounded-lg border border-border p-1.5 text-secondary-text hover:bg-page transition-colors">
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
        <p className="mt-1 text-sm text-secondary-text">
          Created {new Date(register.createdAt).toLocaleDateString()}
        </p>
      </div>

      <div className={cn(
        "rounded-xl border bg-card overflow-hidden transition-all",
        isOpen ? "border-success/30" : "border-border",
      )}>
        <div className="px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isOpen ? (
                <div className="flex items-center gap-2">
                  <span className="flex h-3 w-3 rounded-full bg-success">
                    <span className="absolute h-3 w-3 animate-ping rounded-full bg-success/50" />
                  </span>
                  <span className="text-sm font-semibold text-success">Shift Open</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="flex h-3 w-3 rounded-full bg-muted-text" />
                  <span className="text-sm font-semibold text-secondary-text">Shift Closed</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {isOpen ? (
                <button
                  onClick={openCloseRegister}
                  className="flex items-center gap-2 rounded-lg bg-danger/10 px-4 py-2 text-sm font-medium text-danger hover:bg-danger/20 transition-colors"
                >
                  <X className="h-4 w-4" /> Close Shift
                </button>
              ) : (
                <button
                  onClick={() => setOpenShiftModal(true)}
                  className="flex items-center gap-2 rounded-lg bg-success/10 px-4 py-2 text-sm font-medium text-success hover:bg-success/20 transition-colors"
                >
                  <Clock className="h-4 w-4" /> Open Shift
                </button>
              )}
            </div>
          </div>

          {isOpen && register.activeSession && (
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-page/50 px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-secondary-text">
                  <DollarSign className="h-3.5 w-3.5" /> Opening Float
                </div>
                <p className="mt-1 text-lg font-bold text-primary-text">
                  {fmt(register.activeSession.openingFloat)}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-page/50 px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-secondary-text">
                  <Clock className="h-3.5 w-3.5" /> Opened At
                </div>
                <p className="mt-1 text-lg font-bold text-primary-text">
                  {new Date(register.activeSession.openedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-page/50 px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-secondary-text">
                  <Store className="h-3.5 w-3.5" /> Status
                </div>
                <p className="mt-1 text-lg font-bold text-success">Active</p>
              </div>
            </div>
          )}

          {!isOpen && (
            <div className="mt-4 rounded-lg border border-border bg-page/50 px-4 py-6 text-center">
              <Store className="mx-auto h-8 w-8 text-secondary-text/50" />
              <p className="mt-2 text-sm text-secondary-text">This register is currently closed. Open a shift to start accepting payments.</p>
            </div>
          )}
        </div>
      </div>

      {openShiftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setOpenShiftModal(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-card shadow-2xl border border-border" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-success" />
                <h3 className="text-lg font-semibold text-primary-text">Open Shift</h3>
              </div>
              <button onClick={() => setOpenShiftModal(false)} className="text-muted-text hover:text-primary-text"><X className="h-5 w-5" /></button>
            </div>
            <div className="px-5 py-4 space-y-3">
              <p className="text-sm text-secondary-text">
                Enter the opening cash float to start a new shift.
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium text-secondary-text">Opening Float</label>
                <input
                  type="number" step="0.01" min="0" value={openingFloat}
                  onChange={(e) => setOpeningFloat(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-secondary-text">Notes (optional)</label>
                <input
                  type="text" value={openingNotes}
                  onChange={(e) => setOpeningNotes(e.target.value)}
                  placeholder="Shift notes..."
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
              <button onClick={() => setOpenShiftModal(false)} className="rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-page transition-colors">Cancel</button>
              <button onClick={openShift} disabled={!openingFloat || openingLoading}
                className="rounded-lg bg-success px-4 py-2 text-sm font-medium text-white hover:bg-success/90 transition-colors disabled:opacity-50">
                {openingLoading ? "Opening..." : "Open Shift"}
              </button>
            </div>
          </div>
        </div>
      )}

      {closeRegisterOpen && closeSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setCloseRegisterOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-card shadow-2xl border border-border max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-danger" />
                <h3 className="text-lg font-semibold text-primary-text">Close Shift</h3>
              </div>
              <button onClick={() => setCloseRegisterOpen(false)} className="text-muted-text hover:text-primary-text"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              <div className="rounded-lg border border-border bg-page p-3">
                <p className="text-[10px] font-semibold text-muted-text uppercase mb-2">Expected by Payment Method</p>
                <div className="space-y-1">
                  {Object.entries(closeSummary.byMethod).map(([method, expected]) => (
                    <div key={method} className="flex items-center justify-between rounded bg-card border border-border px-3 py-2">
                      <span className="text-sm text-secondary-text capitalize">{method}</span>
                      <span className="text-sm font-bold text-primary-text">{fmt(expected)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                  <span className="text-sm font-semibold text-primary-text">Total Expected</span>
                  <span className="text-sm font-bold text-primary-text">{fmt(closeSummary.totalExpected)}</span>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-page p-3">
                <p className="text-[10px] font-semibold text-muted-text uppercase mb-2">Enter Actual Count</p>
                <div className="space-y-2">
                  {Object.keys(closeSummary.byMethod).map((method) => {
                    const expected = closeSummary.byMethod[method]
                    const actual = parseFloat(actualAmounts[method] || "0")
                    const diff = actual - expected
                    return (
                      <div key={method} className="flex items-center gap-3">
                        <span className="w-20 text-sm text-secondary-text capitalize">{method}</span>
                        <div className="relative flex-1">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-text">$</span>
                          <input
                            type="number" step="0.01" min="0"
                            value={actualAmounts[method] || ""}
                            onChange={(e) => setActualAmounts({ ...actualAmounts, [method]: e.target.value })}
                            placeholder="0.00"
                            className="w-full rounded border border-border bg-card pl-5 pr-2 py-1.5 text-sm text-primary-text focus:border-primary focus:outline-none"
                          />
                        </div>
                        {actualAmounts[method] && (
                          <span className={cn("text-xs font-medium w-24 text-right",
                            diff === 0 ? "text-success" : diff > 0 ? "text-primary" : "text-danger"
                          )}>
                            {diff >= 0 ? "+" : ""}{fmt(diff)}
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-secondary-text">Notes (optional)</label>
                <input
                  type="text" value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                  placeholder="Closing notes..."
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
              <button onClick={() => setCloseRegisterOpen(false)} className="rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-page transition-colors">Cancel</button>
              <button onClick={handleCloseRegister} disabled={closeLoading}
                className="rounded-lg bg-danger px-4 py-2 text-sm font-medium text-white hover:bg-danger/90 transition-colors disabled:opacity-50">
                {closeLoading ? "Closing..." : "Close Shift"}
              </button>
            </div>
          </div>
        </div>
      )}

      {closeReportData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setCloseReportData(null)}>
          <div className="w-full max-w-md rounded-2xl bg-card shadow-2xl border border-border" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2">
                <Check className="h-5 w-5 text-success" />
                <h3 className="text-lg font-semibold text-primary-text">Shift Closed</h3>
              </div>
              <button onClick={() => setCloseReportData(null)} className="text-muted-text hover:text-primary-text"><X className="h-5 w-5" /></button>
            </div>
            <div className="px-5 py-4 space-y-3">
              <p className="text-sm text-secondary-text">
                <strong className="text-primary-text">{closeReportData.registerName}</strong> has been closed successfully.
              </p>
              <div className="rounded-lg border border-border bg-page p-3 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-secondary-text">Date</span>
                  <span className="font-medium text-primary-text">{new Date(closeReportData.date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-secondary-text">Opening Float</span>
                  <span className="font-medium text-primary-text">{fmt(closeReportData.openingFloat)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-secondary-text">Expected Total</span>
                  <span className="font-bold text-primary-text">{fmt(closeReportData.totalExpected)}</span>
                </div>
              </div>
              {closeReportData.notes && (
                <div className="rounded-lg border border-border bg-page px-3 py-2">
                  <p className="text-[10px] text-muted-text">Notes</p>
                  <p className="text-xs text-secondary-text">{closeReportData.notes}</p>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
              <button onClick={() => setCloseReportData(null)} className="rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-page transition-colors">Close</button>
              <button onClick={handlePrintCloseReport}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors">
                <Printer className="h-4 w-4" /> Print Daily Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session History by Date */}
      <div className="mt-8 rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-primary-text">Session History</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { const d = new Date(historyDate); d.setDate(d.getDate() - 1); setHistoryDate(d.toISOString().split("T")[0]) }}
                className="rounded-lg border border-border p-1.5 text-secondary-text hover:bg-page transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <input
                type="date"
                value={historyDate}
                onChange={(e) => setHistoryDate(e.target.value)}
                className="rounded-lg border border-border bg-page px-3 py-1.5 text-sm text-primary-text focus:border-primary focus:outline-none"
              />
              <button
                onClick={() => { const d = new Date(historyDate); d.setDate(d.getDate() + 1); setHistoryDate(d.toISOString().split("T")[0]) }}
                className="rounded-lg border border-border p-1.5 text-secondary-text hover:bg-page transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              {historyDate !== new Date().toISOString().split("T")[0] && (
                <button
                  onClick={() => setHistoryDate(new Date().toISOString().split("T")[0])}
                  className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
                >
                  Today
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="p-6">
          {sessionsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-lg bg-page" />
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <div className="py-8 text-center">
              <Clock className="mx-auto h-8 w-8 text-secondary-text/50" />
              <p className="mt-2 text-sm text-secondary-text">No sessions on {new Date(historyDate + "T00:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((s) => (
                <div key={s.id} className="rounded-lg border border-border bg-page/50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        "flex h-2.5 w-2.5 rounded-full",
                        s.status === "open" ? "bg-success" : "bg-muted-text",
                      )} />
                      <div>
                        <p className="text-sm font-medium text-primary-text">
                          {new Date(s.openedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                          {s.closedAt && ` → ${new Date(s.closedAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}`}
                        </p>
                        <p className="text-[11px] text-muted-text capitalize">{s.status} shift</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-right">
                      <div>
                        <p className="text-[10px] text-muted-text uppercase">Opening</p>
                        <p className="text-sm font-semibold text-primary-text">{fmt(s.openingFloat)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-text uppercase">Sales</p>
                        <p className="text-sm font-semibold text-primary">{fmt(s.totalSales)}</p>
                      </div>
                      {s.status === "closed" && (
                        <>
                          <div>
                            <p className="text-[10px] text-muted-text uppercase">Expected</p>
                            <p className="text-sm font-semibold text-primary-text">{fmt(s.expectedCash || 0)}</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-muted-text uppercase">Actual</p>
                            <p className={cn("text-sm font-semibold",
                              (s.actualCash || 0) === (s.expectedCash || 0) ? "text-success" :
                              (s.actualCash || 0) > (s.expectedCash || 0) ? "text-primary" : "text-danger"
                            )}>
                              {fmt(s.actualCash || 0)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-muted-text uppercase">Difference</p>
                            {(() => {
                              const diff = (s.actualCash || 0) - (s.expectedCash || 0)
                              return (
                                <p className={cn("text-sm font-semibold",
                                  diff === 0 ? "text-success" : diff > 0 ? "text-primary" : "text-danger"
                                )}>
                                  {diff >= 0 ? "+" : ""}{fmt(diff)}
                                </p>
                              )
                            })()}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Payment method breakdown */}
                  {Object.entries(s.byMethod).filter(([, v]) => v > 0).length > 0 && (
                    <div className="border-t border-border px-4 py-2.5 bg-card/50">
                      <div className="flex flex-wrap gap-3">
                        {Object.entries(s.byMethod).filter(([, v]) => v > 0).map(([method, amount]) => (
                          <span key={method} className="inline-flex items-center gap-1 rounded-full bg-page px-2.5 py-0.5 text-[11px] font-medium text-secondary-text capitalize">
                            {method}: {fmt(amount)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {s.notes && (
                    <div className="border-t border-border px-4 py-2 bg-card/30">
                      <p className="text-[11px] text-muted-text">{s.notes}</p>
                    </div>
                  )}
                  <div className="border-t border-border px-4 py-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setEditSession(s)
                        setEditClosingFloat(String(s.closingFloat || ""))
                        setEditActualCash(String(s.actualCash || ""))
                        setEditNotes(s.notes || "")
                      }}
                      className="flex items-center gap-1.5 text-xs text-muted-text hover:text-primary-text transition-colors"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Session Modal */}
      {editSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-border bg-card p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-primary-text">Edit Session</h3>
              <button type="button" onClick={() => setEditSession(null)} className="text-muted-text hover:text-primary-text">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-secondary-text mb-1 block">Closing Float</label>
                <input
                  type="number"
                  step="0.01"
                  value={editClosingFloat}
                  onChange={(e) => setEditClosingFloat(e.target.value)}
                  placeholder={String(editSession.openingFloat)}
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-secondary-text mb-1 block">Actual Cash</label>
                <input
                  type="number"
                  step="0.01"
                  value={editActualCash}
                  onChange={(e) => setEditActualCash(e.target.value)}
                  placeholder={String(editSession.expectedCash || 0)}
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-secondary-text mb-1 block">Notes</label>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Optional notes"
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditSession(null)}
                  className="flex-1 rounded-lg border border-border px-3 py-2 text-xs font-medium text-secondary-text hover:bg-page transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleEditSession}
                  disabled={editLoading}
                  className="flex-1 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-white hover:bg-primary-hover transition-colors disabled:opacity-50"
                >
                  {editLoading ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
