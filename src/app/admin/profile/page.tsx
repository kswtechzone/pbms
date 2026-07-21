"use client"

import { useEffect, useState, useRef, type FormEvent } from "react"
import { Store, Copy, Check, Eye, EyeOff, Shield, RefreshCw, AlertTriangle, Users, Plus, Key, Smartphone, Upload, Palette, MapPin, Phone, Globe, FileText, CreditCard, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTheme } from "@/components/admin/theme-provider"

interface Business {
  id: string
  name: string
  slug: string
  logo: string | null
  phone: string | null
  email: string | null
  address: string | null
  city: string | null
  state: string | null
  country: string | null
  postalCode: string | null
  website: string | null
  tagline: string | null
  gstNumber: string | null
  currency: string | null
  primaryColor: string | null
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
  const { applyPrimaryColor } = useTheme()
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
  const [editPhone, setEditPhone] = useState("")
  const [editEmail, setEditEmail] = useState("")
  const [editAddress, setEditAddress] = useState("")
  const [editCity, setEditCity] = useState("")
  const [editState, setEditState] = useState("")
  const [editCountry, setEditCountry] = useState("")
  const [editPostalCode, setEditPostalCode] = useState("")
  const [editWebsite, setEditWebsite] = useState("")
  const [editTagline, setEditTagline] = useState("")
  const [editGstNumber, setEditGstNumber] = useState("")
  const [editCurrency, setEditCurrency] = useState("USD")
  const [editPrimaryColor, setEditPrimaryColor] = useState("#6366f1")
  const [editPaymentMethods, setEditPaymentMethods] = useState<Array<{ id: string; label: string; isActive: boolean }>>([])
  const [newPaymentLabel, setNewPaymentLabel] = useState("")
  const [logoUploading, setLogoUploading] = useState(false)
  const logoInputRef = useRef<HTMLInputElement>(null)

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
          setEditPhone(businessJson.data.phone || "")
          setEditEmail(businessJson.data.email || "")
          setEditAddress(businessJson.data.address || "")
          setEditCity(businessJson.data.city || "")
          setEditState(businessJson.data.state || "")
          setEditCountry(businessJson.data.country || "")
          setEditPostalCode(businessJson.data.postalCode || "")
          setEditWebsite(businessJson.data.website || "")
          setEditTagline(businessJson.data.tagline || "")
          setEditGstNumber(businessJson.data.gstNumber || "")
          setEditCurrency(businessJson.data.currency || "USD")
          setEditPrimaryColor(businessJson.data.primaryColor || "#6366f1")
          setEditPaymentMethods(businessJson.data.paymentMethods || [
            { id: "cash", label: "Cash", isActive: true },
            { id: "card", label: "Card", isActive: true },
            { id: "upi", label: "UPI", isActive: true },
          ])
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
        body: JSON.stringify({
          name: editName,
          slug: editSlug,
          phone: editPhone,
          email: editEmail,
          address: editAddress,
          city: editCity,
          state: editState,
          country: editCountry,
          postalCode: editPostalCode,
          website: editWebsite,
          tagline: editTagline,
          gstNumber: editGstNumber,
          currency: editCurrency,
          primaryColor: editPrimaryColor,
          paymentMethods: editPaymentMethods,
        }),
      })
      const json = await res.json()
      if (json.data) {
        setBusiness(json.data)
        setSaved(true)
        applyPrimaryColor(editPrimaryColor)
        setTimeout(() => setSaved(false), 3000)
      }
    } catch {
      console.error("Failed to update business")
    } finally {
      setSaving(false)
    }
  }

  const PRESET_COLORS = [
    { name: "Indigo", hex: "#6366f1" },
    { name: "Violet", hex: "#8b5cf6" },
    { name: "Purple", hex: "#a855f7" },
    { name: "Pink", hex: "#ec4899" },
    { name: "Rose", hex: "#f43f5e" },
    { name: "Red", hex: "#ef4444" },
    { name: "Orange", hex: "#f97316" },
    { name: "Amber", hex: "#f59e0b" },
    { name: "Yellow", hex: "#eab308" },
    { name: "Lime", hex: "#84cc16" },
    { name: "Green", hex: "#22c55e" },
    { name: "Emerald", hex: "#10b981" },
    { name: "Teal", hex: "#14b8a6" },
    { name: "Cyan", hex: "#06b6d4" },
    { name: "Sky", hex: "#0ea5e9" },
    { name: "Blue", hex: "#3b82f6" },
  ]

  async function handleLogoUpload(file: File) {
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("File too large. Maximum size: 5MB")
      return
    }
    setLogoUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const uploadRes = await fetch("/api/admin/upload", { method: "POST", body: formData })
      const uploadJson = await uploadRes.json()
      if (!uploadRes.ok) {
        alert(uploadJson.error || "Upload failed")
        return
      }
      const res = await fetch("/api/admin/business", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logo: uploadJson.url }),
      })
      const json = await res.json()
      if (json.data) {
        setBusiness(json.data)
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      }
    } catch {
      alert("Failed to upload logo")
    } finally {
      setLogoUploading(false)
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

            <div className="mb-6 flex items-center gap-4">
              <div
                onClick={() => logoInputRef.current?.click()}
                className="relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-border transition-colors hover:border-primary/50"
              >
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleLogoUpload(file)
                    e.target.value = ""
                  }}
                />
                {logoUploading ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                ) : business.logo ? (
                  <img src={business.logo} alt="Logo" className="h-full w-full object-cover" />
                ) : (
                  <Upload className="h-6 w-6 text-muted-text" />
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-primary-text">Business Logo</p>
                <p className="text-xs text-secondary-text">Click to upload. Max 5MB.</p>
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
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
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Tagline</label>
                <input
                  value={editTagline}
                  onChange={(e) => setEditTagline(e.target.value)}
                  placeholder="Your business tagline"
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1"><Phone className="inline h-3 w-3 mr-1" />Phone</label>
                  <input
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+1 234 567 890"
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1"><Globe className="inline h-3 w-3 mr-1" />Email</label>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    placeholder="info@business.com"
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1"><Globe className="inline h-3 w-3 mr-1" />Website</label>
                  <input
                    value={editWebsite}
                    onChange={(e) => setEditWebsite(e.target.value)}
                    placeholder="https://yourbusiness.com"
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1"><FileText className="inline h-3 w-3 mr-1" />GST / Tax Number</label>
                  <input
                    value={editGstNumber}
                    onChange={(e) => setEditGstNumber(e.target.value)}
                    placeholder="GST12345678"
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1"><MapPin className="inline h-3 w-3 mr-1" />Address</label>
                <input
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="123 Main Street"
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">City</label>
                  <input
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">State</label>
                  <input
                    value={editState}
                    onChange={(e) => setEditState(e.target.value)}
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Country</label>
                  <input
                    value={editCountry}
                    onChange={(e) => setEditCountry(e.target.value)}
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Postal Code</label>
                  <input
                    value={editPostalCode}
                    onChange={(e) => setEditPostalCode(e.target.value)}
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Currency</label>
                <select
                  value={editCurrency}
                  onChange={(e) => setEditCurrency(e.target.value)}
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                >
                  {["USD", "EUR", "GBP", "INR", "CAD", "AUD", "JPY", "CNY", "BRL", "MXN", "KRW", "SGD", "AED", "SAR", "ZAR"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="rounded-lg border border-border bg-page p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Palette className="h-4 w-4 text-primary" />
                  <p className="text-sm font-medium text-primary-text">Theme Color</p>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setEditPrimaryColor(c.hex)}
                      className={cn(
                        "h-8 w-8 rounded-full border-2 transition-all",
                        editPrimaryColor === c.hex ? "border-primary-text scale-110" : "border-transparent hover:scale-105",
                      )}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-xs text-secondary-text">Custom:</label>
                  <input
                    type="color"
                    value={editPrimaryColor}
                    onChange={(e) => setEditPrimaryColor(e.target.value)}
                    className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent"
                  />
                  <input
                    type="text"
                    value={editPrimaryColor}
                    onChange={(e) => setEditPrimaryColor(e.target.value)}
                    className="w-24 rounded-lg border border-border bg-input px-2 py-1 text-xs font-mono text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="mt-3 flex items-center gap-2">
                  <div className="h-6 w-6 rounded" style={{ backgroundColor: editPrimaryColor }} />
                  <span className="text-xs text-secondary-text">Preview</span>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-page p-4">
                <div className="mb-3 flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary" />
                  <p className="text-sm font-medium text-primary-text">Payment Methods</p>
                </div>
                <p className="mb-3 text-[10px] text-muted-text">Configure which payment methods are accepted in POS and shown in register ledger</p>
                <div className="space-y-2">
                  {editPaymentMethods.map((pm, idx) => (
                    <div key={pm.id} className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...editPaymentMethods]
                          next[idx] = { ...next[idx], isActive: !next[idx].isActive }
                          setEditPaymentMethods(next)
                        }}
                        className={cn(
                          "h-4 w-4 rounded-full border-2 transition-colors",
                          pm.isActive ? "border-success bg-success" : "border-muted-text bg-transparent",
                        )}
                      />
                      <input
                        type="text"
                        value={pm.label}
                        onChange={(e) => {
                          const next = [...editPaymentMethods]
                          next[idx] = { ...next[idx], label: e.target.value }
                          setEditPaymentMethods(next)
                        }}
                        className="flex-1 bg-transparent text-sm text-primary-text focus:outline-none"
                      />
                      <span className="text-[10px] text-muted-text font-mono">{pm.id}</span>
                      <button
                        type="button"
                        onClick={() => setEditPaymentMethods(editPaymentMethods.filter((_, i) => i !== idx))}
                        className="rounded p-1 text-muted-text hover:text-danger transition-colors"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={newPaymentLabel}
                    onChange={(e) => setNewPaymentLabel(e.target.value)}
                    placeholder="New method name..."
                    className="flex-1 rounded-lg border border-border bg-input px-3 py-1.5 text-xs text-primary-text focus:border-primary focus:outline-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newPaymentLabel.trim()) {
                        e.preventDefault()
                        const id = newPaymentLabel.trim().toLowerCase().replace(/\s+/g, "_")
                        if (!editPaymentMethods.find((p) => p.id === id)) {
                          setEditPaymentMethods([...editPaymentMethods, { id, label: newPaymentLabel.trim(), isActive: true }])
                          setNewPaymentLabel("")
                        }
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newPaymentLabel.trim()) {
                        const id = newPaymentLabel.trim().toLowerCase().replace(/\s+/g, "_")
                        if (!editPaymentMethods.find((p) => p.id === id)) {
                          setEditPaymentMethods([...editPaymentMethods, { id, label: newPaymentLabel.trim(), isActive: true }])
                          setNewPaymentLabel("")
                        }
                      }
                    }}
                    disabled={!newPaymentLabel.trim()}
                    className="rounded-lg border border-border px-3 py-1.5 text-xs text-secondary-text hover:bg-page transition-colors disabled:opacity-50"
                  >
                    <Plus className="h-3 w-3 inline mr-1" /> Add
                  </button>
                </div>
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
