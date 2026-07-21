"use client"

import { useEffect, useState, useRef, useCallback, type FormEvent, type DragEvent } from "react"
import { Plus, Pencil, Trash2, X, Upload, Image, Link } from "lucide-react"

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

  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [imageMode, setImageMode] = useState<"upload" | "url">("upload")
  const [preview, setPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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
    setPreview(null)
    setImageMode("upload")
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
    setPreview(item.imageUrl)
    setImageMode(item.imageUrl.startsWith("/uploads/") ? "upload" : "url")
    setShowForm(true)
  }

  async function uploadFile(file: File): Promise<string | null> {
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData })
      const json = await res.json()
      if (!res.ok) {
        alert(json.error || "Upload failed")
        return null
      }
      return json.url
    } catch {
      alert("Upload failed")
      return null
    } finally {
      setUploading(false)
    }
  }

  function handleFileSelect(file: File) {
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file")
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("File too large. Maximum size: 10MB")
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    uploadFile(file).then((url) => {
      if (url) setForm((prev) => ({ ...prev, imageUrl: url }))
    })
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFileSelect(file)
  }

  function handleDragOver(e: DragEvent) {
    e.preventDefault()
    setDragOver(true)
  }

  function handleDragLeave(e: DragEvent) {
    e.preventDefault()
    setDragOver(false)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.imageUrl) {
      alert("Please upload an image or provide an image URL")
      return
    }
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
              <div className="flex items-center gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => setImageMode("upload")}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    imageMode === "upload"
                      ? "bg-primary text-white"
                      : "bg-input text-secondary-text hover:text-primary-text"
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode("url")}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    imageMode === "url"
                      ? "bg-primary text-white"
                      : "bg-input text-secondary-text hover:text-primary-text"
                  }`}
                >
                  <Link className="h-3.5 w-3.5" />
                  Image URL
                </button>
              </div>

              {imageMode === "upload" ? (
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 cursor-pointer transition-colors ${
                    dragOver
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50 hover:bg-card-hover"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) handleFileSelect(file)
                      e.target.value = ""
                    }}
                  />
                  {uploading ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      <p className="text-xs text-secondary-text">Uploading...</p>
                    </div>
                  ) : preview ? (
                    <div className="flex flex-col items-center gap-2">
                      <img src={preview} alt="Preview" className="h-32 rounded-lg object-cover" />
                      <p className="text-xs text-secondary-text">Click or drop to replace</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Image className="h-10 w-10 text-muted-text" />
                      <p className="text-sm text-secondary-text">
                        <span className="font-medium text-primary">Click to upload</span> or drag and drop
                      </p>
                      <p className="text-xs text-muted-text">PNG, JPG, WebP, GIF, SVG (max 10MB)</p>
                    </div>
                  )}
                </div>
              ) : (
                <input
                  value={form.imageUrl}
                  onChange={(e) => {
                    setForm({ ...form, imageUrl: e.target.value })
                    setPreview(e.target.value || null)
                  }}
                  required
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                  placeholder="https://example.com/image.jpg"
                />
              )}

              {preview && imageMode === "url" && (
                <div className="mt-2">
                  <img src={preview} alt="Preview" className="h-24 rounded-lg object-cover" />
                </div>
              )}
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
            <button
              type="submit"
              disabled={uploading || !form.imageUrl}
              className="rounded-lg bg-primary px-6 py-2 text-sm font-medium text-white hover:bg-primary-dark disabled:opacity-50"
            >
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
