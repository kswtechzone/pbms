"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Store, Copy, Check, Eye, EyeOff, Shield, RefreshCw, AlertTriangle, Users, Plus, Key, Smartphone } from "lucide-react"
import { cn } from "@/lib/utils"

interface Business {
  id: string
  name: string
  slug: string
  logo: string | null
}

interface TeamUser {
  id: string
  name: string
  email: string
  role: string
}

interface CurrentUser {
  id: string
  name: string
  email: string
  role: string
  otpEnabled: boolean
}

const roleOptions = [
  { value: "manager", label: "Manager", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  { value: "analytics", label: "Analytics", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  { value: "cashier", label: "Cashier", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
]

const tabs = ["General", "Security"] as const
type Tab = (typeof tabs)[number]

export default function AdminProfilePage() {
  const [activeTab, setActiveTab] = useState<Tab>("General")
  const [business, setBusiness] = useState<Business | null>(null)
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [showApiKey, setShowApiKey] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [showRegenConfirm, setShowRegenConfirm] = useState(false)

  const [teamUsers, setTeamUsers] = useState<TeamUser[]>([])
  const [showAddUser, setShowAddUser] = useState(false)
  const [newUserName, setNewUserName] = useState("")
  const [newUserEmail, setNewUserEmail] = useState("")
  const [newUserPassword, setNewUserPassword] = useState("")
  const [newUserRole, setNewUserRole] = useState("manager")
  const [creatingUser, setCreatingUser] = useState(false)
  const [createError, setCreateError] = useState("")

  const [editName, setEditName] = useState("")
  const [editSlug, setEditSlug] = useState("")

  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [otpEnabled, setOtpEnabled] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState("")
  const [otpError, setOtpError] = useState("")
  const [otpVerifying, setOtpVerifying] = useState(false)
  const [otpSending, setOtpSending] = useState(false)

  useEffect(() => {
    async function fetchData() {
      try {
        const [businessRes, apiKeyRes, usersRes, meRes, otpRes] = await Promise.all([
          fetch("/api/admin/business"),
          fetch("/api/admin/api-key"),
          fetch("/api/admin/users"),
          fetch("/api/admin/me"),
          fetch("/api/admin/profile/2fa"),
        ])
        const businessJson = await businessRes.json()
        if (businessJson.data) {
          setBusiness(businessJson.data)
          setEditName(businessJson.data.name)
          setEditSlug(businessJson.data.slug)
        }
        const apiKeyJson = await apiKeyRes.json()
        if (apiKeyJson.data) {
          setApiKey(apiKeyJson.data.apiKey)
        }
        const usersJson = await usersRes.json()
        if (usersJson.data) {
          setTeamUsers(usersJson.data)
        }
        const meJson = await meRes.json()
        if (meJson.user) {
          setCurrentUser(meJson.user)
        }
        const otpJson = await otpRes.json()
        if (typeof otpJson.otpEnabled === "boolean") {
          setOtpEnabled(otpJson.otpEnabled)
        }
      } catch {
        console.error("Failed to fetch data")
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch("/api/admin/business", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, slug: editSlug }),
      })
      const json = await res.json()
      if (json.data) {
        setBusiness(json.data)
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      }
    } catch {
      console.error("Failed to update business")
    } finally {
      setSaving(false)
    }
  }

  async function handleRegenerate() {
    setRegenerating(true)
    try {
      const res = await fetch("/api/admin/api-key", { method: "POST" })
      const json = await res.json()
      if (json.data) {
        setApiKey(json.data.apiKey)
        setShowApiKey(true)
      }
    } catch {
      console.error("Failed to regenerate API key")
    } finally {
      setRegenerating(false)
      setShowRegenConfirm(false)
    }
  }

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault()
    setCreateError("")
    setCreatingUser(true)
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUserName,
          email: newUserEmail,
          password: newUserPassword,
          role: newUserRole,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setCreateError(json.error || "Failed to create user")
        return
      }
      setTeamUsers((prev) => [...prev, json.data])
      setNewUserName("")
      setNewUserEmail("")
      setNewUserPassword("")
      setNewUserRole("manager")
      setShowAddUser(false)
    } catch {
      setCreateError("Something went wrong")
    } finally {
      setCreatingUser(false)
    }
  }

  async function handleSendOtp() {
    setOtpError("")
    setOtpSending(true)
    try {
      const res = await fetch("/api/admin/profile/2fa/send", { method: "POST" })
      const json = await res.json()
      if (!res.ok) {
        setOtpError(json.error || "Failed to send OTP")
        return
      }
      setOtpSent(true)
      setOtpCode("")
    } catch {
      setOtpError("Something went wrong")
    } finally {
      setOtpSending(false)
    }
  }

  async function handleVerifyOtp() {
    setOtpError("")
    setOtpVerifying(true)
    try {
      const action = otpEnabled ? "disable" : "enable"
      const res = await fetch("/api/admin/profile/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: otpCode, action }),
      })
      const json = await res.json()
      if (!res.ok) {
        setOtpError(json.error || "Verification failed")
        return
      }
      setOtpEnabled(json.otpEnabled)
      setOtpSent(false)
      setOtpCode("")
    } catch {
      setOtpError("Something went wrong")
    } finally {
      setOtpVerifying(false)
    }
  }

  function copyToClipboard(text: string, key: string) {
    navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-0px)] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!business) {
    return (
      <div className="p-8 text-center text-secondary-text">
        Failed to load business profile.
      </div>
    )
  }

  const baseUrl = typeof window !== "undefined" ? window.location.origin : ""
  const maskedKey = apiKey ? apiKey.slice(0, 8) + "••••••••••••••••••••••••••" : ""
  const apiEndpoints = [
    { method: "GET", path: "/api/v1/public/services", desc: "List all services" },
    { method: "GET", path: "/api/v1/public/staff", desc: "List all staff members" },
    { method: "GET", path: "/api/v1/public/availability?date=YYYY-MM-DD&serviceId=xxx&staffId=yyy", desc: "Check available time slots" },
    { method: "POST", path: "/api/v1/public/bookings", desc: "Create a new booking" },
  ]

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary-text">Profile</h1>
        <p className="text-sm text-secondary-text">Manage your business, API keys, and security</p>
      </div>

      <div className="mb-6 flex gap-1 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px",
              activeTab === tab
                ? "border-primary text-primary"
                : "border-transparent text-secondary-text hover:text-primary-text",
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "General" && (
        <>
          <div className="mb-8 rounded-xl border border-border bg-card p-6">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-bg">
                  <Store className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-primary-text">Business Information</h2>
                  <p className="text-xs text-secondary-text">Role: <span className="font-medium text-primary">Vendor</span></p>
                </div>
              </div>
              <span className="rounded-full bg-primary-bg px-3 py-1 text-xs font-medium text-primary">Vendor</span>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Business Name</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Business Slug</label>
                <input
                  value={editSlug}
                  onChange={(e) => setEditSlug(e.target.value)}
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
                <p className="mt-1 text-xs text-muted-text">Used as the X-Business-ID header value</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                {saved && (
                  <span className="text-xs font-medium text-success flex items-center gap-1">
                    <Check className="h-3 w-3" /> Saved
                  </span>
                )}
              </div>
            </form>
          </div>

          <div className="rounded-xl border border-border bg-card p-6">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-bg">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-primary-text">Team Members</h2>
                  <p className="text-xs text-secondary-text">Manage users and their roles</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddUser(!showAddUser)}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                Add User
              </button>
            </div>

            {showAddUser && (
              <form onSubmit={handleCreateUser} className="mb-6 rounded-lg border border-border bg-page p-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-secondary-text mb-1">Name</label>
                    <input
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      required
                      className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-secondary-text mb-1">Email</label>
                    <input
                      type="email"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      required
                      className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-secondary-text mb-1">Password</label>
                    <input
                      type="password"
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      required
                      className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-secondary-text mb-1">Role</label>
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value)}
                      className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                    >
                      {roleOptions.map((r) => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                {createError && (
                  <p className="text-xs text-danger">{createError}</p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={creatingUser}
                    className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {creatingUser ? "Creating..." : "Create User"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddUser(false)}
                    className="text-xs text-secondary-text hover:text-primary-text"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2">
              {teamUsers.map((u) => (
                <div key={u.id} className="flex items-center justify-between rounded-lg border border-border bg-page px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-bg text-xs font-semibold text-primary">
                      {u.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-primary-text">{u.name}</p>
                      <p className="text-xs text-secondary-text">{u.email}</p>
                    </div>
                  </div>
                  <span className={cn(
                    "rounded px-2 py-0.5 text-[10px] font-medium uppercase",
                    u.role === "admin" && "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
                    u.role === "manager" && "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
                    u.role === "analytics" && "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
                    u.role === "cashier" && "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
                  )}>
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {activeTab === "Security" && (
        <>
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-bg">
                <Key className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-primary-text">API Credentials</h2>
                <p className="text-xs text-secondary-text">Use these credentials to integrate your website with KSWMS</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Base URL</label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono text-primary-text">
                    {baseUrl}
                  </code>
                  <button
                    onClick={() => copyToClipboard(baseUrl, "base-url")}
                    className="rounded-lg border border-border p-2 text-muted-text hover:bg-card-hover hover:text-primary-text transition-colors"
                  >
                    {copied === "base-url" ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-page p-4">
                <div className="mb-3 flex items-center justify-between">
                  <label className="text-xs font-medium text-secondary-text">Your API Key</label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="flex items-center gap-1 text-xs text-muted-text hover:text-primary-text transition-colors"
                    >
                      {showApiKey ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      {showApiKey ? "Hide" : "Show"}
                    </button>
                    {apiKey && (
                      <button
                        onClick={() => copyToClipboard(apiKey, "api-key")}
                        className="flex items-center gap-1 text-xs text-muted-text hover:text-primary-text transition-colors"
                      >
                        {copied === "api-key" ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                        Copy
                      </button>
                    )}
                  </div>
                </div>
                <code className="block rounded-lg border border-border bg-input px-3 py-2.5 text-sm font-mono text-primary-text break-all select-all">
                  {showApiKey ? apiKey : maskedKey}
                </code>
                <div className="mt-3 flex items-center justify-between">
                  <p className="text-xs text-muted-text">
                    Pass this as the <code className="text-primary">X-API-Key</code> header to authenticate requests.
                  </p>
                  {showRegenConfirm ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setShowRegenConfirm(false)}
                        className="text-xs text-secondary-text hover:text-primary-text"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleRegenerate}
                        disabled={regenerating}
                        className="flex items-center gap-1 rounded-lg bg-danger px-3 py-1.5 text-xs font-semibold text-white transition-all hover:opacity-90 disabled:opacity-50"
                      >
                        {regenerating ? "Regenerating..." : "Confirm Regenerate"}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowRegenConfirm(true)}
                      className="flex items-center gap-1 text-xs text-danger hover:opacity-80 transition-colors"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Regenerate Key
                    </button>
                  )}
                </div>
                {showRegenConfirm && (
                  <div className="mt-2 flex items-start gap-2 rounded-lg bg-danger-bg/30 p-2">
                    <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0 text-danger" />
                    <p className="text-xs text-danger">
                      Regenerating will immediately invalidate the current key. Any integrations using the old key will stop working.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">X-Business-ID Header (alternative)</label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono text-primary-text">
                    {business.slug}
                  </code>
                  <button
                    onClick={() => copyToClipboard(business.slug, "slug")}
                    className="rounded-lg border border-border p-2 text-muted-text hover:bg-card-hover hover:text-primary-text transition-colors"
                  >
                    {copied === "slug" ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1 text-xs text-muted-text">
                  You can use <code className="text-primary">X-Business-ID</code> instead of <code className="text-primary">X-API-Key</code> for simple identification (no authentication).
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Embed Widget URL</label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono text-primary-text break-all">
                    {`${baseUrl}/embed?business_id=${business.slug}`}
                  </code>
                  <button
                    onClick={() => copyToClipboard(`${baseUrl}/embed?business_id=${business.slug}`, "embed")}
                    className="rounded-lg border border-border p-2 text-muted-text hover:bg-card-hover hover:text-primary-text transition-colors"
                  >
                    {copied === "embed" ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1 text-xs text-muted-text">
                  Embed this URL in an iframe on your website for a ready-to-use booking widget.
                </p>
              </div>
            </div>

            <div className="mt-8">
              <h3 className="text-sm font-semibold text-primary-text mb-4">API Endpoints</h3>
              <div className="space-y-2">
                {apiEndpoints.map((ep) => (
                  <div
                    key={ep.path}
                    className="flex items-start gap-3 rounded-lg border border-border bg-page p-3"
                  >
                    <span
                      className={cn(
                        "mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-xs font-bold font-mono",
                        ep.method === "GET"
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
                      )}
                    >
                      {ep.method}
                    </span>
                    <div className="min-w-0 flex-1">
                      <code className="block break-all text-xs font-mono text-primary-text">
                        {ep.path}
                      </code>
                      <p className="mt-0.5 text-xs text-muted-text">{ep.desc}</p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(`${baseUrl}${ep.path}`, ep.path)}
                      className="shrink-0 rounded-lg border border-border p-1.5 text-muted-text hover:bg-card-hover hover:text-primary-text transition-colors"
                    >
                      {copied === ep.path ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <h3 className="text-sm font-semibold text-primary-text mb-4">Quick Start Examples</h3>
              <div className="space-y-3">
                <div className="rounded-lg border border-border bg-page p-3">
                  <p className="text-xs font-medium text-secondary-text mb-2">Fetch services (curl)</p>
                  <pre className="overflow-x-auto text-xs font-mono text-primary-text">
{`curl ${baseUrl}/api/v1/public/services \\
  -H "X-API-Key: ${showApiKey ? apiKey : "YOUR_API_KEY"}"`}
                  </pre>
                  <button
                    onClick={() => copyToClipboard(`curl ${baseUrl}/api/v1/public/services -H "X-API-Key: ${apiKey || "YOUR_API_KEY"}"`, "curl-services")}
                    className="mt-2 flex items-center gap-1 text-xs text-primary hover:text-primary-dark"
                  >
                    {copied === "curl-services" ? (
                      <><Check className="h-3 w-3" /> Copied</>
                    ) : (
                      <><Copy className="h-3 w-3" /> Copy</>
                    )}
                  </button>
                </div>

                <div className="rounded-lg border border-border bg-page p-3">
                  <p className="text-xs font-medium text-secondary-text mb-2">Create a booking (curl)</p>
                  <pre className="overflow-x-auto text-xs font-mono text-primary-text">
{`curl -X POST ${baseUrl}/api/v1/public/bookings \\
  -H "X-API-Key: ${showApiKey ? apiKey : "YOUR_API_KEY"}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "customerName": "Jane Doe",
    "customerEmail": "jane@example.com",
    "serviceId": "YOUR_SERVICE_ID",
    "staffId": "YOUR_STAFF_ID",
    "appointmentTime": "2026-07-01T14:00:00"
  }'`}
                  </pre>
                  <button
                    onClick={() => copyToClipboard(
                      `curl -X POST ${baseUrl}/api/v1/public/bookings -H "X-API-Key: ${apiKey || "YOUR_API_KEY"}" -H "Content-Type: application/json" -d '{"customerName":"Jane Doe","customerEmail":"jane@example.com","serviceId":"YOUR_SERVICE_ID","staffId":"YOUR_STAFF_ID","appointmentTime":"2026-07-01T14:00:00"}'`,
                      "curl-booking",
                    )}
                    className="mt-2 flex items-center gap-1 text-xs text-primary hover:text-primary-dark"
                  >
                    {copied === "curl-booking" ? (
                      <><Check className="h-3 w-3" /> Copied</>
                    ) : (
                      <><Copy className="h-3 w-3" /> Copy</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-border bg-card p-6">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-bg">
                <Smartphone className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-primary-text">Two-Factor Authentication</h2>
                <p className="text-xs text-secondary-text">Add an extra layer of security to your account</p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-page p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-lg",
                    otpEnabled ? "bg-success-bg" : "bg-muted-bg",
                  )}>
                    <Shield className={cn("h-5 w-5", otpEnabled ? "text-success" : "text-muted-text")} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-primary-text">Authenticator App (OTP via Email)</p>
                    <p className="text-xs text-secondary-text">
                      {otpEnabled
                        ? "Two-factor authentication is enabled"
                        : "Protect your account with a one-time verification code"
                      }
                    </p>
                  </div>
                </div>
                <span className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium",
                  otpEnabled
                    ? "bg-success-bg text-success"
                    : "bg-muted-bg text-secondary-text",
                )}>
                  {otpEnabled ? "Enabled" : "Disabled"}
                </span>
              </div>

              {!otpSent && (
                <div className="mt-4">
                  <button
                    onClick={handleSendOtp}
                    disabled={otpSending}
                    className={cn(
                      "rounded-lg px-4 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50",
                      otpEnabled
                        ? "bg-danger hover:opacity-90"
                        : "bg-primary hover:bg-primary-dark",
                    )}
                  >
                    {otpSending ? "Sending..." : otpEnabled ? "Disable 2FA" : "Enable 2FA"}
                  </button>
                </div>
              )}

              {otpSent && (
                <div className="mt-4 space-y-3">
                  <p className="text-xs text-secondary-text">
                    Enter the 6-digit code sent to <strong>{currentUser?.email}</strong>
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="000000"
                      className="w-32 rounded-lg border border-border bg-input px-3 py-2 text-lg font-mono text-center text-primary-text focus:border-primary focus:outline-none tracking-widest"
                    />
                    <button
                      onClick={handleVerifyOtp}
                      disabled={otpVerifying || otpCode.length !== 6}
                      className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50"
                    >
                      {otpVerifying ? "Verifying..." : "Verify"}
                    </button>
                    <button
                      onClick={() => setOtpSent(false)}
                      className="text-xs text-secondary-text hover:text-primary-text"
                    >
                      Cancel
                    </button>
                  </div>
                  {otpError && (
                    <p className="text-xs text-danger">{otpError}</p>
                  )}
                  <button
                    onClick={handleSendOtp}
                    disabled={otpSending}
                    className="text-xs text-primary hover:text-primary-dark"
                  >
                    {otpSending ? "Sending..." : "Resend code"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
