"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Plus, Pencil, Trash2, X } from "lucide-react"

interface StaffMember {
  id: string
  employeeId: string
  name: string
  role: string | null
  email: string | null
  phone: string | null
  schedule: unknown
  isActive: boolean
  staffServices: { service: { id: string; name: string; price: number } }[]
  _count: { bookings: number }
}

interface Service {
  id: string
  name: string
}

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({
    name: "",
    role: "",
    email: "",
    phone: "",
    isActive: true,
    serviceIds: [] as string[],
  })

  async function fetchStaff() {
    try {
      const [staffRes, servicesRes] = await Promise.all([
        fetch("/api/admin/staff"),
        fetch("/api/admin/services"),
      ])
      setStaff((await staffRes.json()).data || [])
      setServices((await servicesRes.json()).data || [])
    } catch {
      console.error("Failed to fetch")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchStaff() }, [])

  function resetForm() {
    setForm({ name: "", role: "", email: "", phone: "", isActive: true, serviceIds: [] })
    setEditingId(null)
    setShowForm(false)
  }

  function editMember(s: StaffMember) {
    setForm({
      name: s.name,
      role: s.role || "",
      email: s.email || "",
      phone: s.phone || "",
      isActive: s.isActive,
      serviceIds: s.staffServices.map((ss) => ss.service.id),
    })
    setEditingId(s.id)
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const url = editingId ? `/api/admin/staff/${editingId}` : "/api/admin/staff"
    const method = editingId ? "PUT" : "POST"

    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })

    resetForm()
    fetchStaff()
  }

  async function deleteMember(id: string) {
    if (!confirm("Delete this staff member?")) return
    await fetch(`/api/admin/staff/${id}`, { method: "DELETE" })
    fetchStaff()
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
          <h1 className="text-2xl font-bold text-primary-text">Staff</h1>
          <p className="text-sm text-secondary-text">Manage your team</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(!showForm) }}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-all hover:bg-primary-dark"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Cancel" : "Add Staff"}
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
                placeholder="Jane Smith"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Role</label>
              <input
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="Stylist, Esthetician..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="jane@salon.com"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="+1 (555) 123-4567"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-secondary-text mb-1">Services</label>
              <div className="flex flex-wrap gap-2">
                {services.filter(s => s).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setForm({
                        ...form,
                        serviceIds: form.serviceIds.includes(s.id)
                          ? form.serviceIds.filter((id) => id !== s.id)
                          : [...form.serviceIds, s.id],
                      })
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      form.serviceIds.includes(s.id)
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
              {editingId ? "Update" : "Add"} Staff
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {staff.length === 0 && (
          <div className="sm:col-span-3">
            <p className="text-sm text-muted-text">No staff yet. Add your first team member.</p>
          </div>
        )}
        {staff.map((member) => (
          <div
            key={member.id}
            className="rounded-xl border border-border bg-card p-5 transition-all hover:border-border"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-bg text-sm font-semibold text-primary">
                    {member.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-primary-text">{member.name}</h3>
                    <p className="text-xs text-secondary-text">{member.role || "Staff"}</p>
                    <p className="text-[10px] text-muted-text font-mono">{member.employeeId}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => editMember(member)} className="rounded p-1.5 text-muted-text hover:bg-card-hover hover:text-primary-text">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => deleteMember(member.id)} className="rounded p-1.5 text-muted-text hover:bg-danger-bg hover:text-danger">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-4 text-xs text-secondary-text">
              {member.email && <span>{member.email}</span>}
              {member.phone && <span>{member.phone}</span>}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-muted-text">{member._count.bookings} bookings</span>
              {!member.isActive && (
                <span className="rounded bg-danger-bg px-2 py-0.5 text-[10px] text-danger">Inactive</span>
              )}
            </div>
            {member.staffServices.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {member.staffServices.map((ss) => (
                  <span key={ss.service.id} className="rounded bg-card-hover px-2 py-0.5 text-[10px] text-muted-text">
                    {ss.service.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
