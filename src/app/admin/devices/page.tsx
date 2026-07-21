"use client"

import { useEffect, useState } from "react"
import { MonitorSmartphone, X, Smartphone, Laptop, Globe, CheckCircle, XCircle, Store } from "lucide-react"
import { cn } from "@/lib/utils"

interface DeviceSession {
  id: string
  userName: string
  userEmail: string
  userRole: string
  registerName: string | null
  userAgent: string | null
  ipAddress: string | null
  isActive: boolean
  lastSeenAt: string
  createdAt: string
}

function parseUserAgent(ua: string | null): { device: string; browser: string; os: string } {
  if (!ua) return { device: "Unknown", browser: "Unknown", os: "Unknown" }

  let os = "Unknown"
  if (ua.includes("Windows")) os = "Windows"
  else if (ua.includes("Mac OS X")) os = "macOS"
  else if (ua.includes("Linux")) os = "Linux"
  else if (ua.includes("Android")) os = "Android"
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS"

  let browser = "Unknown"
  if (ua.includes("Firefox")) browser = "Firefox"
  else if (ua.includes("Edg")) browser = "Edge"
  else if (ua.includes("Chrome")) browser = "Chrome"
  else if (ua.includes("Safari")) browser = "Safari"

  let device = "Desktop"
  if (ua.includes("Mobile") || ua.includes("Android") || ua.includes("iPhone")) device = "Mobile"
  else if (ua.includes("iPad")) device = "Tablet"

  return { device, browser, os }
}

function getDeviceIcon(device: string) {
  if (device === "Mobile") return Smartphone
  if (device === "Tablet") return Smartphone
  return Laptop
}

export default function DevicesPage() {
  const [sessions, setSessions] = useState<DeviceSession[]>([])
  const [loading, setLoading] = useState(true)

  async function fetchSessions() {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/devices")
      const text = await res.text()
      const json = text ? JSON.parse(text) : {}
      setSessions(json.data || [])
    } catch {
      setSessions([])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchSessions()
  }, [])

  async function toggleActive(session: DeviceSession) {
    await fetch("/api/admin/devices", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: session.id, isActive: !session.isActive }),
    })
    fetchSessions()
  }

  const activeCount = sessions.filter((s) => s.isActive).length
  const uniqueRegisters = [...new Set(sessions.filter((s) => s.registerName).map((s) => s.registerName))]

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary-text">Devices</h1>
        <p className="text-sm text-secondary-text">View all logged-in devices and their register assignments</p>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Active Devices</p>
          <p className="mt-1 text-2xl font-bold text-success">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Total Sessions</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{sessions.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-secondary-text">Unique Registers</p>
          <p className="mt-1 text-2xl font-bold text-primary-text">{uniqueRegisters.length}</p>
          {uniqueRegisters.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {uniqueRegisters.map((name) => (
                <span key={name} className="inline-flex items-center gap-1 rounded bg-violet-500/10 px-1.5 py-0.5 text-[9px] font-medium text-violet-400">
                  <Store className="h-2.5 w-2.5" /> {name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <MonitorSmartphone className="mx-auto h-12 w-12 text-secondary-text/50" />
          <p className="mt-3 text-sm text-secondary-text">No device sessions found.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-page">
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">User</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Device</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Browser / OS</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Register</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">IP Address</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-secondary-text">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-secondary-text">Last Active</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-secondary-text">Action</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => {
                  const { device, browser, os } = parseUserAgent(session.userAgent)
                  const DeviceIcon = getDeviceIcon(device)
                  return (
                    <tr key={session.id} className="border-b border-border-light hover:bg-page/50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-primary-text">{session.userName}</p>
                        <p className="text-[11px] text-muted-text">{session.userEmail}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <DeviceIcon className="h-4 w-4 text-secondary-text" />
                          <span className="text-xs text-primary-text">{device}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs text-primary-text">{browser}</p>
                        <p className="text-[11px] text-muted-text">{os}</p>
                      </td>
                      <td className="px-4 py-3">
                        {session.registerName ? (
                          <span className="inline-flex items-center gap-1 rounded bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-400">
                            <Store className="h-3 w-3" /> {session.registerName}
                          </span>
                        ) : (
                          <span className="text-muted-text text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-secondary-text font-mono">{session.ipAddress || "—"}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={cn(
                          "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium",
                          session.isActive ? "bg-success-bg text-success" : "bg-muted-text/10 text-muted-text",
                        )}>
                          {session.isActive ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                          {session.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-secondary-text whitespace-nowrap">
                        {new Date(session.lastSeenAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        {" "}
                        {new Date(session.lastSeenAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => toggleActive(session)}
                          className={cn(
                            "rounded border px-2 py-1 text-xs transition-colors",
                            session.isActive
                              ? "border-danger/30 text-danger hover:bg-danger/10"
                              : "border-success/30 text-success hover:bg-success/10",
                          )}
                        >
                          {session.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
