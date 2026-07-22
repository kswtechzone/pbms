"use client"

import { useEffect, useState, useRef, type FormEvent, type DragEvent } from "react"
import {
  Plus,
  Search,
  X,
  Package,
  Upload,
  Trash2,
  Pencil,
  Image as ImageIcon,
  ChevronRight,
  ArrowLeft,
  Layers,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useCurrency } from "@/lib/hooks"

interface ProductLine {
  id: string
  name: string
  description: string | null
  imageUrl: string | null
  category: string | null
  isActive: boolean
  createdAt: string
  products: Product[]
}

interface Product {
  id: string
  name: string
  description: string | null
  sku: string | null
  barcode: string | null
  costPrice: number | null
  sellablePrice: number
  quantity: number
  lowStockThreshold: number
  category: string | null
  imageUrl: string | null
  productLineId: string | null
  isActive: boolean
  createdAt: string
}

const emptyLineForm = {
  name: "",
  description: "",
  imageUrl: "",
  category: "",
  isActive: true,
}

const emptyProductForm = {
  name: "",
  description: "",
  sku: "",
  barcode: "",
  costPrice: "",
  sellablePrice: "",
  quantity: "0",
  lowStockThreshold: "5",
  category: "",
  imageUrl: "",
  isActive: true,
}

export default function InventoryPage() {
  const fmt = useCurrency()
  const [view, setView] = useState<"lines" | "items">("lines")
  const [lines, setLines] = useState<ProductLine[]>([])
  const [selectedLine, setSelectedLine] = useState<ProductLine | null>(null)
  const [allProducts, setAllProducts] = useState<Product[]>([])
  const [standaloneProducts, setStandaloneProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("")

  const [showLineForm, setShowLineForm] = useState(false)
  const [lineForm, setLineForm] = useState(emptyLineForm)
  const [editingLineId, setEditingLineId] = useState<string | null>(null)

  const [showProductForm, setShowProductForm] = useState(false)
  const [productForm, setProductForm] = useState(emptyProductForm)
  const [editingProductId, setEditingProductId] = useState<string | null>(null)

  const [uploading, setUploading] = useState(false)
  const [imageMode, setImageMode] = useState<"upload" | "url">("upload")
  const [preview, setPreview] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [adjustModal, setAdjustModal] = useState<Product | null>(null)
  const [adjustType, setAdjustType] = useState<"received" | "adjusted" | "damaged">("received")
  const [adjustQty, setAdjustQty] = useState("")
  const [adjustNotes, setAdjustNotes] = useState("")

  async function fetchLines() {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (categoryFilter) params.set("category", categoryFilter)
    const res = await fetch(`/api/admin/inventory/product-lines?${params}`)
    const json = await res.json()
    setLines(json.data || [])
    const prodRes = await fetch("/api/admin/inventory")
    const prodJson = await prodRes.json()
    setStandaloneProducts((prodJson.data || []).filter((p: Product) => !p.productLineId))
    setLoading(false)
  }

  async function fetchProducts() {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (categoryFilter) params.set("category", categoryFilter)
    const res = await fetch(`/api/admin/inventory?${params}`)
    const json = await res.json()
    setAllProducts(json.data || [])
    setLoading(false)
  }

  async function refreshSelectedLine() {
    if (!selectedLine) return
    const res = await fetch(`/api/admin/inventory/product-lines/${selectedLine.id}`)
    const json = await res.json()
    if (json.data) setSelectedLine(json.data)
  }

  useEffect(() => {
    if (view === "lines") fetchLines()
    else fetchProducts()
  }, [search, categoryFilter, view])

  const lineCategories = [...new Set(lines.map((l) => l.category).filter(Boolean))] as string[]
  const productCategories = [...new Set((view === "items" && !selectedLine ? allProducts.filter((p) => !p.productLineId) : allProducts).map((p) => p.category).filter(Boolean))] as string[]
  const categories = view === "lines" ? lineCategories : productCategories

  async function uploadFile(file: File): Promise<string | null> {
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData })
      const json = await res.json()
      if (!res.ok) return null
      return json.url
    } catch {
      return null
    } finally {
      setUploading(false)
    }
  }

  function handleFileSelect(file: File, target: "line" | "product") {
    if (!file.type.startsWith("image/")) return
    if (file.size > 10 * 1024 * 1024) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    uploadFile(file).then((uploadedUrl) => {
      if (uploadedUrl) {
        if (target === "line") setLineForm((prev) => ({ ...prev, imageUrl: uploadedUrl }))
        else setProductForm((prev) => ({ ...prev, imageUrl: uploadedUrl }))
      }
    })
  }

  function handleDrop(e: DragEvent, target: "line" | "product") {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFileSelect(file, target)
  }

  function openLineEdit(line: ProductLine) {
    setLineForm({
      name: line.name,
      description: line.description || "",
      imageUrl: line.imageUrl || "",
      category: line.category || "",
      isActive: line.isActive,
    })
    setEditingLineId(line.id)
    setPreview(line.imageUrl)
    setImageMode("upload")
    setShowLineForm(true)
  }

  function openProductEdit(product: Product) {
    setProductForm({
      name: product.name,
      description: product.description || "",
      sku: product.sku || "",
      barcode: product.barcode || "",
      costPrice: product.costPrice?.toString() || "",
      sellablePrice: product.sellablePrice.toString(),
      quantity: product.quantity.toString(),
      lowStockThreshold: product.lowStockThreshold.toString(),
      category: product.category || "",
      imageUrl: product.imageUrl || "",
      isActive: product.isActive,
    })
    setEditingProductId(product.id)
    setPreview(product.imageUrl)
    setImageMode("upload")
    setShowProductForm(true)
  }

  function resetLineForm() {
    setLineForm(emptyLineForm)
    setEditingLineId(null)
    setPreview(null)
    setShowLineForm(false)
    setImageMode("upload")
  }

  function resetProductForm() {
    setProductForm(emptyProductForm)
    setEditingProductId(null)
    setPreview(null)
    setShowProductForm(false)
    setImageMode("upload")
  }

  async function handleLineSubmit(e: FormEvent) {
    e.preventDefault()
    const url = editingLineId ? `/api/admin/inventory/product-lines/${editingLineId}` : "/api/admin/inventory/product-lines"
    const method = editingLineId ? "PUT" : "POST"
    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lineForm),
    })
    resetLineForm()
    fetchLines()
  }

  async function handleProductSubmit(e: FormEvent) {
    e.preventDefault()
    const url = editingProductId ? `/api/admin/inventory/${editingProductId}` : "/api/admin/inventory"
    const method = editingProductId ? "PUT" : "POST"
    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...productForm,
        productLineId: selectedLine?.id || null,
      }),
    })
    resetProductForm()
    if (selectedLine) refreshSelectedLine()
    fetchProducts()
    if (view === "lines") fetchLines()
  }

  async function deleteLine(id: string) {
    if (!confirm("Delete this product line and all its items?")) return
    await fetch(`/api/admin/inventory/product-lines/${id}`, { method: "DELETE" })
    fetchLines()
  }

  async function deleteProduct(id: string) {
    if (!confirm("Delete this product?")) return
    await fetch(`/api/admin/inventory/${id}`, { method: "DELETE" })
    if (selectedLine) refreshSelectedLine()
    fetchProducts()
  }

  async function handleAdjust() {
    if (!adjustModal || !adjustQty) return
    const qty = parseInt(adjustQty)
    const newQty =
      adjustType === "received"
        ? adjustModal.quantity + qty
        : adjustType === "damaged"
          ? adjustModal.quantity - qty
          : qty

    await fetch(`/api/admin/inventory/${adjustModal.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: Math.max(0, newQty) }),
    })

    setAdjustModal(null)
    setAdjustQty("")
    setAdjustNotes("")
    if (selectedLine) refreshSelectedLine()
    fetchProducts()
  }

  function stockColor(p: Product) {
    if (p.quantity === 0) return "text-red-400 bg-red-500/10 border-red-500/20"
    if (p.quantity <= p.lowStockThreshold) return "text-amber-400 bg-amber-500/10 border-amber-500/20"
    return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
  }

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary-text">
            {view === "items" && selectedLine ? (
              <button onClick={() => { setView("lines"); setSelectedLine(null); setSearch(""); setCategoryFilter("") }} className="flex items-center gap-2 hover:text-primary transition-colors">
                <ArrowLeft className="h-6 w-6" />
                {selectedLine.name}
              </button>
            ) : view === "items" && !selectedLine ? (
              <button onClick={() => { setView("lines"); setSelectedLine(null); setSearch(""); setCategoryFilter("") }} className="flex items-center gap-2 hover:text-primary transition-colors">
                <ArrowLeft className="h-6 w-6" />
                Standalone Items
              </button>
            ) : (
              "Inventory"
            )}
          </h1>
          <p className="text-sm text-secondary-text">
            {view === "items" && selectedLine
              ? `${selectedLine.products.length} items in this line`
              : view === "items" && !selectedLine
                ? `${allProducts.filter((p) => !p.productLineId).length} items not in any line`
                : "Manage your product lines and items"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {view === "lines" ? (
            <>
              <button
                onClick={() => { resetProductForm(); setSelectedLine(null); setView("items"); setShowProductForm(true) }}
                className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-secondary-text hover:bg-page transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add Item
              </button>
              <button
                onClick={() => { resetLineForm(); setShowLineForm(!showLineForm) }}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-all hover:bg-primary-dark"
              >
                {showLineForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {showLineForm ? "Cancel" : "Add Product Line"}
              </button>
            </>
          ) : (
            <button
              onClick={() => { resetProductForm(); setShowProductForm(!showProductForm) }}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-all hover:bg-primary-dark"
            >
              {showProductForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showProductForm ? "Cancel" : "Add Item"}
            </button>
          )}
        </div>
      </div>

      {showLineForm && (
        <form onSubmit={handleLineSubmit} className="mb-8 rounded-xl border border-border bg-card p-6">
          <h3 className="text-sm font-semibold text-primary-text mb-4">{editingLineId ? "Edit Product Line" : "New Product Line"}</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Name *</label>
              <input
                type="text"
                value={lineForm.name}
                onChange={(e) => setLineForm({ ...lineForm, name: e.target.value })}
                required
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="e.g. Rayben Sunglasses"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Category</label>
              <input
                type="text"
                value={lineForm.category}
                onChange={(e) => setLineForm({ ...lineForm, category: e.target.value })}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="Eyewear, Hair Care..."
              />
            </div>
            <div className="flex items-end gap-2">
              <label className="flex items-center gap-2 text-sm text-primary-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={lineForm.isActive}
                  onChange={(e) => setLineForm({ ...lineForm, isActive: e.target.checked })}
                  className="rounded border-border"
                />
                Active
              </label>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-secondary-text mb-1">Description</label>
              <textarea
                value={lineForm.description}
                onChange={(e) => setLineForm({ ...lineForm, description: e.target.value })}
                rows={2}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="Product line description..."
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-secondary-text mb-2">Image</label>
              <div className="flex items-center gap-2 mb-2">
                <button type="button" onClick={() => setImageMode("upload")} className={cn("rounded-lg px-3 py-1.5 text-xs font-medium transition-colors", imageMode === "upload" ? "bg-primary text-white" : "bg-page text-secondary-text border border-border")}>
                  <Upload className="inline h-3 w-3 mr-1" /> Upload
                </button>
                <button type="button" onClick={() => setImageMode("url")} className={cn("rounded-lg px-3 py-1.5 text-xs font-medium transition-colors", imageMode === "url" ? "bg-primary text-white" : "bg-page text-secondary-text border border-border")}>
                  <ImageIcon className="inline h-3 w-3 mr-1" /> URL
                </button>
              </div>
              {imageMode === "upload" ? (
                <div
                  onDrop={(e) => handleDrop(e, "line")}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={(e) => { e.preventDefault(); setDragOver(false) }}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn("flex h-32 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors", dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50")}
                >
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0], "line")} />
                  {uploading ? (
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  ) : preview ? (
                    <div className="relative h-full w-full p-2">
                      <img src={preview} alt="Preview" className="h-full w-full rounded object-contain" />
                      <p className="mt-1 text-center text-[10px] text-secondary-text">Click or drop to replace</p>
                    </div>
                  ) : (
                    <>
                      <Package className="h-8 w-8 text-secondary-text mb-1" />
                      <p className="text-xs text-secondary-text">Click to upload or drag and drop</p>
                    </>
                  )}
                </div>
              ) : (
                <input
                  type="text"
                  value={lineForm.imageUrl}
                  onChange={(e) => { setLineForm({ ...lineForm, imageUrl: e.target.value }); setPreview(e.target.value) }}
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  placeholder="https://example.com/image.jpg"
                />
              )}
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={resetLineForm} className="rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-page">Cancel</button>
            <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              {editingLineId ? "Update Line" : "Create Line"}
            </button>
          </div>
        </form>
      )}

      {showProductForm && (
        <form onSubmit={handleProductSubmit} className="mb-8 rounded-xl border border-border bg-card p-6">
          <h3 className="text-sm font-semibold text-primary-text mb-4">{editingProductId ? "Edit Item" : `Add Item${selectedLine ? ` to ${selectedLine.name}` : ""}`}</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Name *</label>
              <input
                type="text"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                required
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="e.g. Model 1"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">SKU</label>
              <input
                type="text"
                value={productForm.sku}
                onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="SKU-001"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Barcode</label>
              <input
                type="text"
                value={productForm.barcode}
                onChange={(e) => setProductForm({ ...productForm, barcode: e.target.value })}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="123456789"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Sellable Price *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={productForm.sellablePrice}
                onChange={(e) => setProductForm({ ...productForm, sellablePrice: e.target.value })}
                required
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Cost Price</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={productForm.costPrice}
                onChange={(e) => setProductForm({ ...productForm, costPrice: e.target.value })}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Quantity</label>
              <input
                type="number"
                min="0"
                value={productForm.quantity}
                onChange={(e) => setProductForm({ ...productForm, quantity: e.target.value })}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Low Stock Threshold</label>
              <input
                type="number"
                min="0"
                value={productForm.lowStockThreshold}
                onChange={(e) => setProductForm({ ...productForm, lowStockThreshold: e.target.value })}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Category</label>
              <input
                type="text"
                value={productForm.category}
                onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="Hair Care, Tools..."
              />
            </div>
            <div className="flex items-end gap-2">
              <label className="flex items-center gap-2 text-sm text-primary-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={productForm.isActive}
                  onChange={(e) => setProductForm({ ...productForm, isActive: e.target.checked })}
                  className="rounded border-border"
                />
                Active
              </label>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-secondary-text mb-1">Description</label>
              <textarea
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                rows={2}
                className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                placeholder="Product description..."
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-secondary-text mb-2">Image</label>
              <div className="flex items-center gap-2 mb-2">
                <button type="button" onClick={() => setImageMode("upload")} className={cn("rounded-lg px-3 py-1.5 text-xs font-medium transition-colors", imageMode === "upload" ? "bg-primary text-white" : "bg-page text-secondary-text border border-border")}>
                  <Upload className="inline h-3 w-3 mr-1" /> Upload
                </button>
                <button type="button" onClick={() => setImageMode("url")} className={cn("rounded-lg px-3 py-1.5 text-xs font-medium transition-colors", imageMode === "url" ? "bg-primary text-white" : "bg-page text-secondary-text border border-border")}>
                  <ImageIcon className="inline h-3 w-3 mr-1" /> URL
                </button>
              </div>
              {imageMode === "upload" ? (
                <div
                  onDrop={(e) => handleDrop(e, "product")}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={(e) => { e.preventDefault(); setDragOver(false) }}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn("flex h-32 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors", dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50")}
                >
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0], "product")} />
                  {uploading ? (
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  ) : preview ? (
                    <div className="relative h-full w-full p-2">
                      <img src={preview} alt="Preview" className="h-full w-full rounded object-contain" />
                      <p className="mt-1 text-center text-[10px] text-secondary-text">Click or drop to replace</p>
                    </div>
                  ) : (
                    <>
                      <Package className="h-8 w-8 text-secondary-text mb-1" />
                      <p className="text-xs text-secondary-text">Click to upload or drag and drop</p>
                    </>
                  )}
                </div>
              ) : (
                <input
                  type="text"
                  value={productForm.imageUrl}
                  onChange={(e) => { setProductForm({ ...productForm, imageUrl: e.target.value }); setPreview(e.target.value) }}
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  placeholder="https://example.com/image.jpg"
                />
              )}
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={resetProductForm} className="rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-page">Cancel</button>
            <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark">
              {editingProductId ? "Update Item" : "Add Item"}
            </button>
          </div>
        </form>
      )}

      <div className="mb-4 flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary-text" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={view === "lines" ? "Search product lines..." : "Search items..."}
            className="w-full rounded-lg border border-border bg-card pl-9 pr-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-border bg-card px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c!}>{c}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      ) : view === "lines" ? (
        lines.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-12 text-center">
            <Layers className="mx-auto h-12 w-12 text-secondary-text/50" />
            <p className="mt-3 text-sm text-secondary-text">No product lines yet. Create your first product line to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lines.map((line) => {
              const totalStock = line.products.reduce((sum, p) => sum + p.quantity, 0)
              const activeProducts = line.products.filter((p) => p.isActive)
              return (
                <div key={line.id} className="rounded-xl border border-border bg-card p-4 transition-all hover:shadow-md">
                  <div className="flex items-start gap-3">
                    {line.imageUrl ? (
                      <img src={line.imageUrl} alt={line.name} className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-page">
                        <Layers className="h-6 w-6 text-secondary-text/50" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-primary-text truncate">{line.name}</p>
                      {line.category && <p className="text-[11px] text-secondary-text">{line.category}</p>}
                      <p className="mt-1 text-xs text-secondary-text">{activeProducts.length} items · {totalStock} in stock</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-1">
                    <button
                      onClick={() => { setView("items"); setSelectedLine(line) }}
                      className="flex-1 flex items-center justify-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-secondary-text hover:bg-page transition-colors"
                    >
                      View Items <ChevronRight className="h-3 w-3" />
                    </button>
                    <button onClick={() => openLineEdit(line)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-secondary-text hover:bg-page transition-colors">
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button onClick={() => deleteLine(line.id)} className="rounded-lg border border-red-500/20 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )
            })}
            {standaloneProducts.length > 0 && (
              <div
                onClick={() => { setView("items"); setSelectedLine(null); fetchProducts() }}
                className="rounded-xl border border-dashed border-border bg-card/50 p-4 transition-all hover:shadow-md hover:border-primary/30 cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-page">
                    <Package className="h-6 w-6 text-secondary-text/50" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-primary-text">Standalone Items</p>
                    <p className="text-[11px] text-secondary-text">Not assigned to any product line</p>
                    <p className="mt-1 text-xs text-secondary-text">{standaloneProducts.length} items</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-secondary-text shrink-0 mt-1" />
                </div>
                <div className="mt-3 flex items-center gap-1">
                  <span className="text-xs text-primary font-medium">View Items</span>
                </div>
              </div>
            )}
          </div>
        )
      ) : allProducts.filter((p) => !p.productLineId).length === 0 && !selectedLine ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <Package className="mx-auto h-12 w-12 text-secondary-text/50" />
          <p className="mt-3 text-sm text-secondary-text">No standalone items yet. Add items that don&#39;t belong to any product line.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(selectedLine ? selectedLine.products : allProducts.filter((p) => !p.productLineId)).map((product) => (
            <div key={product.id} className="rounded-xl border border-border bg-card p-4 transition-all hover:shadow-md">
              <div className="flex items-start gap-3">
                {product.imageUrl || (selectedLine?.imageUrl) ? (
                  <img src={product.imageUrl || selectedLine!.imageUrl!} alt={product.name} className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-page">
                    <Package className="h-6 w-6 text-secondary-text/50" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-primary-text truncate">{product.name}</p>
                  {product.sku && <p className="text-[11px] text-secondary-text">SKU: {product.sku}</p>}
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-sm font-bold text-primary-text">{fmt(product.sellablePrice)}</span>
                    {product.costPrice && (
                      <span className="text-[11px] text-secondary-text">{"Cost: " + fmt(product.costPrice || 0)}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <button
                  onClick={() => setAdjustModal(product)}
                  className={cn("rounded-lg border px-2.5 py-1 text-xs font-semibold", stockColor(product))}
                >
                  Stock: {product.quantity}
                </button>
                {product.category && (
                  <span className="rounded bg-page px-2 py-0.5 text-[10px] font-medium text-secondary-text">{product.category}</span>
                )}
              </div>

              <div className="mt-3 flex items-center gap-1">
                <button onClick={() => openProductEdit(product)} className="flex-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-secondary-text hover:bg-page transition-colors">
                  <Pencil className="inline h-3 w-3 mr-1" /> Edit
                </button>
                <button onClick={() => deleteProduct(product.id)} className="rounded-lg border border-red-500/20 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {adjustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-card p-6 shadow-2xl border border-border">
            <h3 className="text-lg font-semibold text-primary-text mb-1">Adjust Stock</h3>
            <p className="text-sm text-secondary-text mb-4">{adjustModal.name} — Current: {adjustModal.quantity}</p>

            <div className="flex gap-2 mb-3">
              {(["received", "adjusted", "damaged"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAdjustType(t)}
                  className={cn(
                    "flex-1 rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors border",
                    adjustType === t ? "bg-primary text-white border-primary" : "border-border text-secondary-text hover:bg-page",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>

            <input
              type="number"
              min="1"
              value={adjustQty}
              onChange={(e) => setAdjustQty(e.target.value)}
              placeholder="Quantity"
              autoFocus
              className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none mb-3"
            />

            <input
              type="text"
              value={adjustNotes}
              onChange={(e) => setAdjustNotes(e.target.value)}
              placeholder="Notes (optional)"
              className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none mb-4"
            />

            <div className="flex gap-2">
              <button onClick={() => { setAdjustModal(null); setAdjustQty(""); setAdjustNotes("") }} className="flex-1 rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-page">Cancel</button>
              <button onClick={handleAdjust} disabled={!adjustQty} className="flex-1 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50">
                {adjustType === "received" ? `+${adjustQty || 0}` : adjustType === "damaged" ? `-${adjustQty || 0}` : `Set ${adjustQty || 0}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
