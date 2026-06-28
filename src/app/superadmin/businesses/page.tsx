"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Plus, X, Building2, Users, Scissors, CalendarDays } from "lucide-react"

interface Business {
  id: string
  name: string
  slug: string
  createdAt: string
  _count: { bookings: number; users: number; services: number; staff: number }
}

export default function SuperAdminBusinessesPage() {
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    name: "",
    slug: "",
    adminEmail: "",
    adminPassword: "",
    adminName: "",
  })
  const [formError, setFormError] = useState("")
  const [formSuccess, setFormSuccess] = useState("")

  async function fetchBusinesses() {
    try {
      const res = await fetch("/api/superadmin/businesses")
      setBusinesses((await res.json()).data || [])
    } catch {
      console.error("Failed to fetch")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchBusinesses() }, [])

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setFormError("")
    setFormSuccess("")

    try {
      const res = await fetch("/api/superadmin/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      const json = await res.json()

      if (!res.ok) {
        setFormError(json.error || "Failed to create")
        return
      }

      setFormSuccess("Business created successfully!")
      setForm({ name: "", slug: "", adminEmail: "", adminPassword: "", adminName: "" })
      setShowForm(false)
      fetchBusinesses()
      setTimeout(() => setFormSuccess(""), 3000)
    } catch {
      setFormError("Something went wrong")
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="mb-8 h-8 w-48 animate-pulse rounded bg-card" />
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary-text">Businesses</h1>
          <p className="text-sm text-secondary-text">Manage all salon businesses on the platform</p>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setFormError(""); setFormSuccess("") }}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-all hover:bg-primary-dark"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Cancel" : "Add Business"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-8 rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-sm font-semibold text-primary-text">New Business + Admin Account</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Business Name *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") })}
                required
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="My Salon"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Slug *</label>
              <input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })}
                required
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none font-mono"
                placeholder="my_salon"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Admin Name</label>
              <input
                value={form.adminName}
                onChange={(e) => setForm({ ...form, adminName: e.target.value })}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="Salon Owner"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Admin Email *</label>
              <input
                type="email"
                value={form.adminEmail}
                onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                required
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="owner@mysalon.com"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-secondary-text mb-1">Admin Password *</label>
              <input
                type="password"
                value={form.adminPassword}
                onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                required
                minLength={6}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="Min 6 characters"
              />
            </div>
          </div>

          {formError && (
            <div className="mt-4 rounded-lg bg-danger-bg border border-danger/20 px-4 py-2.5 text-sm text-danger">{formError}</div>
          )}
          {formSuccess && (
            <div className="mt-4 rounded-lg bg-success-bg border border-success/20 px-4 py-2.5 text-sm text-success">{formSuccess}</div>
          )}

          <div className="mt-4 flex justify-end">
            <button type="submit" className="rounded-lg bg-primary px-6 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              Create Business
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {businesses.length === 0 && (
          <p className="text-sm text-muted-text">No businesses registered yet.</p>
        )}
        {businesses.map((b) => (
          <div key={b.id} className="flex items-center justify-between rounded-xl border border-border bg-card px-6 py-4">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-primary-text">{b.name}</h3>
              </div>
              <p className="mt-1 text-xs text-muted-text font-mono">/{b.slug}</p>
            </div>
            <div className="flex items-center gap-5 text-xs text-secondary-text">
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" /> {b._count.users}
              </span>
              <span className="flex items-center gap-1">
                <Scissors className="h-3.5 w-3.5" /> {b._count.services}
              </span>
              <span className="flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" /> {b._count.bookings}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
