"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Plus, Pencil, Trash2, X } from "lucide-react"
import { useCurrency } from "@/lib/hooks"

interface Service {
  id: string
  name: string
  description: string | null
  price: number
  durationMinutes: number
  category: string | null
  isActive: boolean
  staffServices: { staff: { id: string; name: string } }[]
}

interface StaffMember {
  id: string
  name: string
  role: string | null
}

export default function ServicesPage() {
  const fmt = useCurrency()
  const [services, setServices] = useState<Service[]>([])
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    durationMinutes: "",
    category: "",
    isActive: true,
    staffIds: [] as string[],
  })

  async function fetchServices() {
    try {
      const [servicesRes, staffRes] = await Promise.all([
        fetch("/api/admin/services"),
        fetch("/api/admin/staff"),
      ])
      setServices((await servicesRes.json()).data || [])
      setStaff((await staffRes.json()).data || [])
    } catch {
      console.error("Failed to fetch")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchServices() }, [])

  function resetForm() {
    setForm({ name: "", description: "", price: "", durationMinutes: "", category: "", isActive: true, staffIds: [] })
    setEditingId(null)
    setShowForm(false)
  }

  function editService(s: Service) {
    setForm({
      name: s.name,
      description: s.description || "",
      price: s.price.toString(),
      durationMinutes: s.durationMinutes.toString(),
      category: s.category || "",
      isActive: s.isActive,
      staffIds: s.staffServices.map((ss) => ss.staff.id),
    })
    setEditingId(s.id)
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const url = editingId ? `/api/admin/services/${editingId}` : "/api/admin/services"
    const method = editingId ? "PUT" : "POST"

    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })

    resetForm()
    fetchServices()
  }

  async function deleteService(id: string) {
    if (!confirm("Delete this service?")) return
    await fetch(`/api/admin/services/${id}`, { method: "DELETE" })
    fetchServices()
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="mb-8 h-8 w-48 animate-pulse rounded bg-card" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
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
          <h1 className="text-2xl font-bold text-primary-text">Services</h1>
          <p className="text-sm text-secondary-text">Manage your service offerings</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(!showForm) }}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-all hover:bg-primary-dark"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Cancel" : "Add Service"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-8 rounded-xl border border-border bg-card p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Name *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="Haircut & Style"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Category</label>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="Hair, Nails, Facial..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Price ($) *</label>
              <input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="49.99"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Duration (min) *</label>
              <input
                type="number"
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                required
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="60"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-secondary-text mb-1">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                rows={2}
                placeholder="Brief description of the service..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Assigned Staff</label>
              <div className="flex flex-wrap gap-2">
                {staff.filter(s => s).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setForm({
                        ...form,
                        staffIds: form.staffIds.includes(s.id)
                          ? form.staffIds.filter((id) => id !== s.id)
                          : [...form.staffIds, s.id],
                      })
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      form.staffIds.includes(s.id)
                        ? "bg-primary text-white"
                        : "border border-border text-secondary-text hover:bg-card-hover"
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="rounded border-border bg-input text-primary focus:ring-primary"
                />
                <span className="text-sm text-secondary-text">Active</span>
              </label>
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <button type="button" onClick={resetForm} className="rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-card-hover">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-primary px-6 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              {editingId ? "Update" : "Create"} Service
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {services.length === 0 && (
          <p className="text-sm text-muted-text">No services yet. Add your first service.</p>
        )}
        {services.map((service) => (
          <div
            key={service.id}
            className="flex items-center justify-between rounded-xl border border-border bg-card px-6 py-4 transition-all hover:border-border"
          >
            <div className="flex-1">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-primary-text">{service.name}</h3>
                {!service.isActive && (
                  <span className="rounded bg-danger-bg px-2 py-0.5 text-[10px] font-medium text-danger">Inactive</span>
                )}
              </div>
              <p className="mt-1 text-xs text-secondary-text">
                {service.category && `${service.category} · `}{fmt(service.price)} · {service.durationMinutes} min
                {service.description && ` · ${service.description.slice(0, 60)}${service.description.length > 60 ? "..." : ""}`}
              </p>
              {service.staffServices.length > 0 && (
                <p className="mt-1 text-[10px] text-muted-text">
                  Staff: {service.staffServices.map((ss) => ss.staff.name).join(", ")}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => editService(service)}
                className="rounded-lg p-2 text-muted-text transition-colors hover:bg-card-hover hover:text-primary-text"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                onClick={() => deleteService(service.id)}
                className="rounded-lg p-2 text-muted-text transition-colors hover:bg-danger-bg hover:text-danger"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
