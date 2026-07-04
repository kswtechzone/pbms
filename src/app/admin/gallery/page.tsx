"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Plus, Pencil, Trash2, X, GripVertical } from "lucide-react"

interface GalleryItem {
  id: string
  title: string
  description: string | null
  imageUrl: string
  category: string | null
  sortOrder: number
  isActive: boolean
}

export default function GalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({
    title: "",
    description: "",
    imageUrl: "",
    category: "",
    sortOrder: 0,
    isActive: true,
  })

  async function fetchItems() {
    try {
      const res = await fetch("/api/admin/gallery")
      setItems((await res.json()).data || [])
    } catch {
      console.error("Failed to fetch gallery")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchItems() }, [])

  function resetForm() {
    setForm({ title: "", description: "", imageUrl: "", category: "", sortOrder: 0, isActive: true })
    setEditingId(null)
    setShowForm(false)
  }

  function editItem(item: GalleryItem) {
    setForm({
      title: item.title,
      description: item.description || "",
      imageUrl: item.imageUrl,
      category: item.category || "",
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    })
    setEditingId(item.id)
    setShowForm(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const url = editingId ? `/api/admin/gallery/${editingId}` : "/api/admin/gallery"
    const method = editingId ? "PUT" : "POST"

    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })

    resetForm()
    fetchItems()
  }

  async function deleteItem(id: string) {
    if (!confirm("Delete this gallery item?")) return
    await fetch(`/api/admin/gallery/${id}`, { method: "DELETE" })
    fetchItems()
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="mb-8 h-8 w-48 animate-pulse rounded bg-card" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary-text">Gallery</h1>
          <p className="text-sm text-secondary-text">Manage your business gallery images</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(!showForm) }}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-all hover:bg-primary-dark"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Cancel" : "Add Image"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-8 rounded-xl border border-border bg-card p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-secondary-text mb-1">Image URL *</label>
              <input
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                required
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="https://example.com/image.jpg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Title *</label>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="Salon Interior"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Category</label>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="Interior, Exterior, Team..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Sort Order</label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                placeholder="0"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-secondary-text mb-1">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                rows={2}
                placeholder="Brief description of the image..."
              />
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
              {editingId ? "Update" : "Add"} Image
            </button>
          </div>
        </form>
      )}

      {items.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border py-16">
          <p className="text-sm text-muted-text">No gallery images yet. Add your first image.</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="group relative overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary"
          >
            <div className="aspect-[4/3] overflow-hidden bg-card-hover">
              <img
                src={item.imageUrl}
                alt={item.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "https://placehold.co/400x300?text=No+Image"
                }}
              />
            </div>
            <div className="p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-primary-text truncate">{item.title}</h3>
                  {item.description && (
                    <p className="mt-0.5 text-xs text-secondary-text line-clamp-2">{item.description}</p>
                  )}
                  <p className="mt-1 text-[10px] text-muted-text">{item.category && `${item.category} · `}Order: {item.sortOrder}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {!item.isActive && (
                    <span className="rounded bg-danger-bg px-1.5 py-0.5 text-[10px] font-medium text-danger">Inactive</span>
                  )}
                </div>
              </div>
            </div>
            <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                onClick={() => editItem(item)}
                className="rounded-lg bg-black/50 p-1.5 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => deleteItem(item.id)}
                className="rounded-lg bg-black/50 p-1.5 text-white backdrop-blur-sm transition-colors hover:bg-red-500/70"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
