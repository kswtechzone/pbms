"use client"

import { useEffect, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Search, ShoppingCart, X, DollarSign, User, Check, Package, Tag, Minus, Plus, Printer, Phone, Store, Wallet } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCurrency } from "@/lib/hooks"

interface Service {
  id: string
  name: string
  price: number
  durationMinutes: number
  category: string | null
  isActive: boolean
}

interface Product {
  id: string
  name: string
  sellablePrice: number
  quantity: number
  category: string | null
  imageUrl: string | null
  productLineId: string | null
  sku: string | null
  barcode: string | null
  isActive: boolean
}

interface ProductLine {
  id: string
  name: string
  imageUrl: string | null
  category: string | null
  isActive: boolean
  products: Product[]
}

interface StaffMember {
  id: string
  name: string
}

interface Customer {
  id: string
  name: string
  email: string | null
  phone: string | null
  totalVisits: number
  creditBalance: number
  creditLimit: number
}

interface Coupon {
  id: string
  code: string
  discountType: string
  discountValue: number
  minOrderAmount: number | null
  isActive: boolean
}

type CartItem =
  | { type: "service"; serviceId: string; name: string; price: number; staffId: string | null; staffName: string | null }
  | { type: "product"; productId: string; name: string; lineName: string | null; price: number; quantity: number; stock: number; sku: string | null }

export default function POSPage() {
  const router = useRouter()
  const fmt = useCurrency()
  const [activeTab, setActiveTab] = useState<"services" | "products">("services")
  const [services, setServices] = useState<Service[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [productLines, setProductLines] = useState<ProductLine[]>([])
  const [lineModal, setLineModal] = useState<ProductLine | null>(null)
  const [lineSearch, setLineSearch] = useState("")
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [customerName, setCustomerName] = useState("")
  const [customerEmail, setCustomerEmail] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [customerSearch, setCustomerSearch] = useState("")
  const [customerResults, setCustomerResults] = useState<Customer[]>([])
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [search, setSearch] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("cash")
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split("T")[0])
  const [bookingTime, setBookingTime] = useState(
    new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }),
  )
  const [processing, setProcessing] = useState(false)
  const [success, setSuccess] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [couponCode, setCouponCode] = useState("")
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null)
  const [couponError, setCouponError] = useState("")
  const [couponLoading, setCouponLoading] = useState(false)
  const [manualDiscount, setManualDiscount] = useState(0)
  const [manualDiscountType, setManualDiscountType] = useState<"fixed" | "percentage">("fixed")
  const [editingDiscount, setEditingDiscount] = useState(false)
  const [draftDiscount, setDraftDiscount] = useState("")
  const [draftDiscountType, setDraftDiscountType] = useState<"fixed" | "percentage">("fixed")
  const [editingPriceIdx, setEditingPriceIdx] = useState<number | null>(null)
  const [editingPriceValue, setEditingPriceValue] = useState("")
  const [registerId, setRegisterId] = useState("")
  const [registerName, setRegisterName] = useState("")
  const [showRegisterPrompt, setShowRegisterPrompt] = useState(false)
  const [registerNameDraft, setRegisterNameDraft] = useState("")
  const [showParkCustomerPrompt, setShowParkCustomerPrompt] = useState(false)
  const [parkCustomerNameDraft, setParkCustomerNameDraft] = useState("")
  const [hasActiveSession, setHasActiveSession] = useState(true)
  const [openShiftModal, setOpenShiftModal] = useState(false)
  const [openingFloat, setOpeningFloat] = useState("")
  const [openingNotes, setOpeningNotes] = useState("")
  const [openingLoading, setOpeningLoading] = useState(false)
  const [closeRegisterOpen, setCloseRegisterOpen] = useState(false)
  const [closeSummary, setCloseSummary] = useState<{ byMethod: Record<string, number>; totalExpected: number; openingFloat: number; openedAt: string } | null>(null)
  const [actualAmounts, setActualAmounts] = useState<Record<string, string>>({ cash: "", card: "", check: "", upi: "", other: "" })
  const [closeNotes, setCloseNotes] = useState("")
  const [closeLoading, setCloseLoading] = useState(false)
  const [closeReportData, setCloseReportData] = useState<{
    registerName: string; date: string; openedAt: string; closedAt: string;
    openingFloat: number; byMethod: Record<string, number>; totalExpected: number; notes: string
  } | null>(null)
  const [paymentMethods, setPaymentMethods] = useState<Array<{ id: string; label: string; isActive: boolean }>>([
    { id: "cash", label: "Cash", isActive: true },
    { id: "card", label: "Card", isActive: true },
    { id: "other", label: "Other", isActive: true },
  ])
  const [billingStep, setBillingStep] = useState<1 | 2>(1)
  const [lastInvoice, setLastInvoice] = useState<{
    customerName: string
    customerEmail: string | null
    customerPhone: string | null
    items: CartItem[]
    subtotal: number
    discountAmount: number
    total: number
    paymentMethod: string
    date: string
    couponCode: string | null
  } | null>(null)

  const [businessInfo, setBusinessInfo] = useState<{
    name: string
    logo: string | null
    phone: string | null
    email: string | null
    address: string | null
    city: string | null
    state: string | null
    country: string | null
    postalCode: string | null
    tagline: string | null
    gstNumber: string | null
  } | null>(null)

  useEffect(() => {
    sessionStorage.setItem("kswms_pos_cart", JSON.stringify(cart))
    sessionStorage.setItem("kswms_pos_customerName", customerName)
    sessionStorage.setItem("kswms_pos_customerEmail", customerEmail)
    sessionStorage.setItem("kswms_pos_customerPhone", customerPhone)
  }, [cart, customerName, customerEmail, customerPhone])

  useEffect(() => {
    try {
      const savedCart = sessionStorage.getItem("kswms_pos_cart")
      if (savedCart) {
        const parsed = JSON.parse(savedCart)
        if (Array.isArray(parsed) && parsed.length > 0) setCart(parsed)
      }
      const savedName = sessionStorage.getItem("kswms_pos_customerName")
      if (savedName) setCustomerName(savedName)
      const savedEmail = sessionStorage.getItem("kswms_pos_customerEmail")
      if (savedEmail) setCustomerEmail(savedEmail)
      const savedPhone = sessionStorage.getItem("kswms_pos_customerPhone")
      if (savedPhone) setCustomerPhone(savedPhone)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    async function fetchData() {
      try {
        const [servicesRes, staffRes, productsRes, linesRes, bizRes, registersRes] = await Promise.all([
          fetch("/api/admin/services"),
          fetch("/api/admin/staff"),
          fetch("/api/admin/inventory"),
          fetch("/api/admin/inventory/product-lines"),
          fetch("/api/admin/business"),
          fetch("/api/admin/registers"),
        ])
        const safeJson = async (res: Response) => {
          try { const text = await res.text(); return text ? JSON.parse(text) : {} } catch { return {} }
        }
        setServices((await safeJson(servicesRes)).data || [])
        setStaff((await safeJson(staffRes)).data || [])
        setProducts(((await safeJson(productsRes)).data || []).filter((p: Product) => p.isActive && p.quantity > 0))
        setProductLines(((await safeJson(linesRes)).data || []).filter((l: ProductLine) => l.isActive))
        const bizJson = await safeJson(bizRes)
        if (bizJson.data) {
          setBusinessInfo(bizJson.data)
          if (bizJson.data.paymentMethods) {
            const active = bizJson.data.paymentMethods.filter((pm: { isActive: boolean }) => pm.isActive)
            if (active.length > 0) setPaymentMethods(active)
          }
        }
        const regJson = await safeJson(registersRes)
        const reg = regJson.data
        if (reg) {
          setRegisterId(reg.id)
          let savedName = ""
          try {
            const raw = document.cookie.split("; ").find((c) => c.startsWith("kswms_register_name="))
            if (raw) savedName = decodeURIComponent(raw.split("=")[1])
          } catch {}
          if (savedName) {
            setRegisterName(savedName)
          } else {
            setRegisterNameDraft(reg.name)
            setShowRegisterPrompt(true)
          }
          setHasActiveSession(!!reg.activeSession)
          window.dispatchEvent(new CustomEvent("register-changed", { detail: { id: reg.id, name: savedName || reg.name } }))
        }
      } catch (e) {
        console.error("Failed to fetch POS data", e)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    const raw = sessionStorage.getItem("kswms_parked_bill")
    if (raw) {
      try {
        const parked = JSON.parse(raw)
        const restored: CartItem[] = (parked.items || []).map((item: Record<string, unknown>) => {
          if (item.type === "service") {
            return { type: "service", serviceId: item.serviceId as string, name: item.name as string, price: (item.amount as number) || 0, staffId: (item.staffId as string) || null, staffName: (item.staffName as string) || null }
          }
          return { type: "product", productId: item.productId as string, name: item.name as string, lineName: null, price: (item.unitPrice as number) || 0, quantity: (item.quantity as number) || 1, stock: 999, sku: null }
        })
        if (restored.length > 0) setCart(restored)
        if (parked.customerName) setCustomerName(parked.customerName)
        if (parked.customerEmail) setCustomerEmail(parked.customerEmail)
        if (parked.customerPhone) setCustomerPhone(parked.customerPhone)
      } catch { /* ignore */ }
      sessionStorage.removeItem("kswms_parked_bill")
    }
  }, [])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (!(e.target as HTMLElement).closest("[data-customer-dropdown]")) {
        setCustomerDropdownOpen(false)
      }
    }
    if (customerDropdownOpen) document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [customerDropdownOpen])

  const serviceCategories = Array.from(new Set(services.map((s) => s.category).filter(Boolean))) as string[]
  const productLineCategories = Array.from(new Set(productLines.map((l) => l.category).filter(Boolean))) as string[]
  const categories = activeTab === "services" ? serviceCategories : productLineCategories

  const filteredServices = services.filter((s) => {
    if (!s.isActive) return false
    if (selectedCategory && s.category !== selectedCategory) return false
    if (search && !s.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const filteredLines = productLines.filter((l) => {
    if (selectedCategory && l.category !== selectedCategory) return false
    if (search) {
      const q = search.toLowerCase()
      if (l.name.toLowerCase().includes(q)) return true
      if (l.products.some((p) => p.name.toLowerCase().includes(q) || (p.sku && p.sku.toLowerCase().includes(q)) || (p.barcode && p.barcode.toLowerCase().includes(q)))) return true
      return false
    }
    return true
  })

  const searchedProducts = search ? products.filter((p) => {
    const q = search.toLowerCase()
    return p.name.toLowerCase().includes(q) || (p.sku && p.sku.toLowerCase().includes(q)) || (p.barcode && p.barcode.toLowerCase().includes(q))
  }) : []

  const subtotal = cart.reduce((sum, item) => {
    if (item.type === "service") return sum + item.price
    return sum + item.price * item.quantity
  }, 0)

  let discountAmount = 0
  if (appliedCoupon) {
    if (appliedCoupon.discountType === "percentage") {
      discountAmount = subtotal * (appliedCoupon.discountValue / 100)
    } else {
      discountAmount = Math.min(appliedCoupon.discountValue, subtotal)
    }
  }
  if (manualDiscount > 0) {
    const manualDisc = manualDiscountType === "percentage"
      ? subtotal * (manualDiscount / 100)
      : Math.min(manualDiscount, subtotal)
    discountAmount += manualDisc
  }
  discountAmount = Math.min(discountAmount, subtotal)
  const total = Math.max(0, subtotal - discountAmount)

  function addToCart(service: Service) {
    setCart((prev) => [...prev, { type: "service", serviceId: service.id, name: service.name, price: service.price, staffId: null, staffName: null }])
  }

  function addProductToCart(product: Product, lineName?: string) {
    setCart((prev) => {
      const existing = prev.find((c) => c.type === "product" && (c as { type: "product"; productId: string }).productId === product.id)
      if (existing) {
        if (existing.type === "product" && existing.quantity < existing.stock) {
          return prev.map((c) =>
            c.type === "product" && (c as { type: "product"; productId: string }).productId === product.id
              ? { ...c, quantity: c.quantity + 1 }
              : c,
          )
        }
        return prev
      }
      return [...prev, { type: "product", productId: product.id, name: product.name, lineName: lineName || null, price: product.sellablePrice, quantity: 1, stock: product.quantity, sku: product.sku }]
    })
  }

  function updateProductQty(productId: string, delta: number) {
    setCart((prev) =>
      prev.map((item) => {
        if (item.type === "product" && item.productId === productId) {
          const newQty = item.quantity + delta
          if (newQty < 1) return item
          if (newQty > item.stock) return item
          return { ...item, quantity: newQty }
        }
        return item
      }),
    )
  }

  function updateStaff(cartIndex: number, staffMember: StaffMember | null) {
    setCart((prev) =>
      prev.map((item, i) =>
        i === cartIndex && item.type === "service"
          ? { ...item, staffId: staffMember?.id || null, staffName: staffMember?.name || null }
          : item,
      ),
    )
  }

  function removeFromCart(index: number) {
    setCart((prev) => prev.filter((_, i) => i !== index))
  }

  function confirmPriceEdit(index: number) {
    const val = parseFloat(editingPriceValue)
    if (!isNaN(val) && val >= 0) {
      setCart((prev) =>
        prev.map((item, i) => (i === index ? { ...item, price: val } : item)),
      )
    }
    setEditingPriceIdx(null)
    setEditingPriceValue("")
  }

  function selectCustomer(customer: Customer) {
    setCustomerName(customer.name)
    setCustomerEmail(customer.email || "")
    setCustomerPhone(customer.phone || "")
    setSelectedCustomer(customer)
    setCustomerSearch("")
    setCustomerResults([])
    setCustomerDropdownOpen(false)
  }

  function clearCustomer() {
    setCustomerName("")
    setCustomerEmail("")
    setCustomerPhone("")
    setSelectedCustomer(null)
  }

  async function searchCustomers(query: string) {
    setCustomerSearch(query)
    if (query.length < 2) { setCustomerResults([]); return }
    try {
      const res = await fetch(`/api/admin/customers?search=${encodeURIComponent(query)}`)
      const json = await res.json()
      setCustomerResults(json.data || [])
    } catch { setCustomerResults([]) }
  }

  async function applyCoupon() {
    if (!couponCode.trim()) return
    setCouponLoading(true)
    setCouponError("")
    try {
      const res = await fetch(`/api/admin/coupons`)
      const json = await res.json()
      const allCoupons: Coupon[] = json.data || []
      const found = allCoupons.find((c) => c.code === couponCode.toUpperCase() && c.isActive)
      if (!found) {
        setCouponError("Invalid coupon code")
        setAppliedCoupon(null)
        return
      }
      if (found.minOrderAmount && subtotal < found.minOrderAmount) {
        setCouponError(`Minimum order ${fmt(found.minOrderAmount)} required`)
        setAppliedCoupon(null)
        return
      }
      setAppliedCoupon(found)
      setCouponError("")
    } catch {
      setCouponError("Failed to validate coupon")
    } finally {
      setCouponLoading(false)
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null)
    setCouponCode("")
    setCouponError("")
  }

  async function handlePark() {
    if (cart.length === 0 || !registerId) return
    if (!customerName.trim()) {
      setParkCustomerNameDraft("")
      setShowParkCustomerPrompt(true)
      return
    }
    await doPark(customerName.trim())
  }

  async function doPark(name: string) {
    if (cart.length === 0 || !registerId) return
    const items = cart.map((c) => {
      if (c.type === "service") return { type: "service", serviceId: c.serviceId, name: c.name, amount: c.price, staffId: c.staffId, staffName: c.staffName }
      return { type: "product", productId: c.productId, name: c.name, unitPrice: c.price, quantity: c.quantity }
    })
    try {
      const res = await fetch("/api/admin/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          registerId,
          items,
          customerName: name,
          customerEmail: customerEmail || undefined,
          customerPhone: customerPhone || undefined,
          discountAmount: discountAmount || undefined,
          couponCode: appliedCoupon?.code || undefined,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Failed to park" }))
        console.error("Park failed:", err.error)
        return
      }
      setCart([])
      setCustomerName("")
      setCustomerEmail("")
      setCustomerPhone("")
      removeCoupon()
      setBillingStep(1)
      sessionStorage.removeItem("kswms_pos_cart")
      sessionStorage.removeItem("kswms_pos_customerName")
      sessionStorage.removeItem("kswms_pos_customerEmail")
      sessionStorage.removeItem("kswms_pos_customerPhone")
      router.push("/admin/parked-invoices")
    } catch (e) {
      console.error("Park failed:", e)
    }
  }

  async function handleOpenShift() {
    if (!registerId || !openingFloat) return
    setOpeningLoading(true)
    try {
      const res = await fetch("/api/admin/registers/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "open",
          registerId,
          openingFloat: parseFloat(openingFloat),
          notes: openingNotes || undefined,
        }),
      })
      if (!res.ok) {
        console.error("Open shift failed")
        return
      }
      setHasActiveSession(true)
      setOpenShiftModal(false)
      setOpeningFloat("")
      setOpeningNotes("")
      window.dispatchEvent(new CustomEvent("register-changed", { detail: { id: registerId, name: registerName } }))
    } finally {
      setOpeningLoading(false)
    }
  }

  function handleVoid() {
    setCart([])
    setCustomerName("")
    setCustomerEmail("")
    setCustomerPhone("")
    setCustomerSearch("")
    setCustomerResults([])
    setSelectedCustomer(null)
    setManualDiscount(0)
    setManualDiscountType("fixed")
    setEditingDiscount(false)
    setDraftDiscount("")
    setDraftDiscountType("fixed")
    removeCoupon()
    setBillingStep(1)
    sessionStorage.removeItem("kswms_pos_cart")
    sessionStorage.removeItem("kswms_pos_customerName")
    sessionStorage.removeItem("kswms_pos_customerEmail")
    sessionStorage.removeItem("kswms_pos_customerPhone")
  }

  async function openCloseRegister() {
    if (!registerId) return
    try {
      const res = await fetch(`/api/admin/registers/${registerId}/close-summary`)
      const json = await res.json()
      if (json.data) {
        setCloseSummary(json.data)
        const initial: Record<string, string> = {}
        for (const key of Object.keys(json.data.byMethod)) initial[key] = ""
        setActualAmounts(initial)
        setCloseNotes("")
        setCloseRegisterOpen(true)
      }
    } catch {
      console.error("Failed to fetch close summary")
    }
  }

  async function handleCloseRegister() {
    if (!registerId || !closeSummary) return
    setCloseLoading(true)
    try {
      const actualByPaymentMethod: Record<string, number> = {}
      for (const [method, val] of Object.entries(actualAmounts)) {
        actualByPaymentMethod[method] = parseFloat(val) || 0
      }
      const totalActual = Object.values(actualByPaymentMethod).reduce((a, b) => a + b, 0)
      const res = await fetch("/api/admin/registers/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "close",
          registerId,
          closingFloat: actualByPaymentMethod.cash || 0,
          actualCash: totalActual,
          actualByPaymentMethod,
          notes: closeNotes || undefined,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Failed to close" }))
        console.error("Close failed:", err.error)
        return
      }
      setCloseReportData({
        registerName,
        date: new Date().toISOString().split("T")[0],
        openedAt: closeSummary.openedAt || new Date().toISOString(),
        closedAt: new Date().toISOString(),
        openingFloat: closeSummary.openingFloat,
        byMethod: closeSummary.byMethod,
        totalExpected: closeSummary.totalExpected,
        notes: closeNotes || "",
      })
      setCloseRegisterOpen(false)
      setCloseSummary(null)
      setHasActiveSession(false)
      const expires = new Date(Date.now() + 864e5).toUTCString()
      document.cookie = `kswms_selected_register=${encodeURIComponent(JSON.stringify({ id: registerId, name: registerName }))};expires=${expires};path=/;SameSite=Lax`
      window.dispatchEvent(new CustomEvent("register-changed", { detail: { id: registerId, name: registerName } }))
    } catch (e) {
      console.error("Close failed:", e)
    } finally {
      setCloseLoading(false)
    }
  }

  function handlePrintCloseReport() {
    if (!closeReportData) return
    const d = closeReportData
    const methods = Object.entries(d.byMethod).filter(([, v]) => v > 0)
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<html><head><title>Daily Report - ${d.registerName}</title><style>
      body{font-family:system-ui,sans-serif;padding:24px;font-size:12px;color:#1a1a1a;margin:0}
      h1{font-size:20px;margin:0 0 2px}h2{font-size:14px;margin:16px 0 8px;color:#555;border-bottom:1px solid #eee;padding-bottom:4px}
      .subtitle{color:#888;font-size:11px;margin:0 0 16px}
      table{width:100%;border-collapse:collapse}th,td{padding:6px 8px;text-align:left;border-bottom:1px solid #f0f0f0}
      th{font-size:10px;text-transform:uppercase;color:#888;font-weight:600}
      .text-right{text-align:right}.text-center{text-align:center}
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
        <thead><tr><th>Method</th><th class="text-right">Expected</th><th class="text-center">Status</th></tr></thead>
        <tbody>
          ${methods.map(([method, expected]) => `<tr><td style="text-transform:capitalize;font-weight:600">${method}</td><td class="text-right">${fmt(expected)}</td><td class="text-center"><span style="background:#dcfce7;color:#16a34a;padding:2px 8px;border-radius:10px;font-size:10px;font-weight:600">Active</span></td></tr>`).join("")}
          ${methods.length === 0 ? '<tr><td colspan="3" class="text-center" style="color:#888">No sales recorded</td></tr>' : ""}
        </tbody>
        <tfoot><tr style="font-weight:700;border-top:2px solid #333"><td>Total Expected</td><td class="text-right">${fmt(d.totalExpected)}</td><td /></tr></tfoot>
      </table>
      ${d.notes ? `<div style="margin-top:16px;padding:10px;border:1px solid #eee;border-radius:8px;background:#fafafa"><div class="label">Notes</div><div style="margin-top:4px">${d.notes}</div></div>` : ""}
      <div class="divider"></div>
      <p style="text-align:center;color:#aaa;font-size:10px">Generated ${new Date().toLocaleString()} &middot; KSWMS</p>
    </body></html>`)
    w.document.close()
    w.print()
  }

  async function handleCheckout(e: FormEvent) {
    e.preventDefault()
    if (!customerName || cart.length === 0 || !registerId) return
    if (!hasActiveSession) {
      setOpenShiftModal(true)
      return
    }
    setProcessing(true)

    try {
      const serviceItems = cart.filter((c) => c.type === "service").map((c) => {
        if (c.type !== "service") return null
        return { type: "service", serviceId: c.serviceId, staffId: c.staffId, amount: c.price }
      }).filter(Boolean)

      const productItems = cart.filter((c) => c.type === "product").map((c) => {
        if (c.type !== "product") return null
        return { type: "product", productId: c.productId, quantity: c.quantity, unitPrice: c.price }
      }).filter(Boolean)

      await fetch("/api/admin/pos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail: customerEmail || undefined,
          customerPhone: customerPhone || undefined,
          customerId: paymentMethod === "credit" ? selectedCustomer?.id : undefined,
          paymentMethod,
          appointmentTime: `${bookingDate}T${bookingTime}:00`,
          couponCode: appliedCoupon?.code || null,
          discountAmount,
          items: [...serviceItems, ...productItems],
          registerId,
          registerName,
        }),
      })

      setLastInvoice({
        customerName,
        customerEmail: customerEmail || null,
        customerPhone: customerPhone || null,
        items: [...cart],
        subtotal,
        discountAmount,
        total,
        paymentMethod,
        date: new Date().toISOString(),
        couponCode: appliedCoupon?.code || null,
      })
      setSuccess(true)
      setCart([])
      setCustomerName("")
      setCustomerEmail("")
      setCustomerPhone("")
      setCustomerSearch("")
      setCustomerResults([])
      setSelectedCustomer(null)
      setManualDiscount(0)
      setManualDiscountType("fixed")
      setEditingDiscount(false)
      setDraftDiscount("")
      setDraftDiscountType("fixed")
      removeCoupon()
      sessionStorage.removeItem("kswms_pos_cart")
      sessionStorage.removeItem("kswms_pos_customerName")
      sessionStorage.removeItem("kswms_pos_customerEmail")
      sessionStorage.removeItem("kswms_pos_customerPhone")

      const productsRes = await fetch("/api/admin/inventory")
      setProducts(((await productsRes.json()).data || []).filter((p: Product) => p.isActive && p.quantity > 0))

      const linesRes = await fetch("/api/admin/inventory/product-lines")
      setProductLines(((await linesRes.json()).data || []).filter((l: ProductLine) => l.isActive))
    } catch {
      console.error("Checkout failed")
    } finally {
      setProcessing(false)
    }
  }

  function handlePrintInvoice() {
    if (!lastInvoice) return
    const w = window.open("", "_blank", "width=400,height=700")
    if (!w) return
    const biz = businessInfo
    const invoiceItems = lastInvoice.items.map((item) => {
      if (item.type === "service") {
        return `<div class="item"><div class="row"><span class="name">${item.name} (Service)</span><span>${fmt(item.price)}</span></div></div>`
      }
      const displayName = item.lineName ? `${item.lineName} - ${item.name}` : item.name
      return `<div class="item"><div class="row"><span class="name">${displayName}${item.sku ? ` (${item.sku})` : ""} × ${item.quantity}</span><span>${fmt(item.price * item.quantity)}</span></div></div>`
    }).join("")

    const logoHtml = biz?.logo ? `<img src="${biz.logo}" style="max-height:60px;max-width:160px;object-fit:contain;margin:0 auto 8px;display:block" />` : ""
    const addressParts = [biz?.address, [biz?.city, biz?.state].filter(Boolean).join(", "), [biz?.country, biz?.postalCode].filter(Boolean).join(" ")].filter(Boolean)
    const addressLine = addressParts.join(", ")

    w.document.write(`<!DOCTYPE html>
<html><head><title>Invoice - ${lastInvoice.customerName}</title>
<style>
  body{font-family:'Courier New',monospace;margin:0;padding:20px;font-size:13px;color:#000;max-width:360px;margin:0 auto}
  .header{text-align:center;border-bottom:2px dashed #000;padding-bottom:10px;margin-bottom:10px}
  .header h2{margin:0;font-size:18px}
  .header p{margin:2px 0;font-size:11px}
  .header .tagline{font-style:italic;color:#555;font-size:10px}
  .row{display:flex;justify-content:space-between;padding:3px 0}
  .item{margin:4px 0}
  .name{font-weight:bold}
  .total{border-top:2px solid #000;margin-top:10px;padding-top:8px;font-size:15px;font-weight:bold}
  .footer{text-align:center;margin-top:15px;border-top:2px dashed #000;padding-top:10px;font-size:11px}
  .biz-info{text-align:center;font-size:10px;color:#555;margin-top:4px}
  @media print{body{padding:10px}}
</style></head><body>
<div class="header">
  ${logoHtml}
  <h2>${biz?.name || "KSWMS"}</h2>
  ${biz?.tagline ? `<p class="tagline">${biz.tagline}</p>` : ""}
  <p>Sales Invoice</p>
  <p>${new Date(lastInvoice.date).toLocaleDateString()} ${new Date(lastInvoice.date).toLocaleTimeString()}</p>
</div>
<div class="biz-info">
  ${biz?.phone ? `<p>Phone: ${biz.phone}</p>` : ""}
  ${biz?.email ? `<p>Email: ${biz.email}</p>` : ""}
  ${addressLine ? `<p>${addressLine}</p>` : ""}
  ${biz?.gstNumber ? `<p>GST: ${biz.gstNumber}</p>` : ""}
</div>
<hr style="border:none;border-top:1px dashed #000;margin:10px 0" />
<p><strong>Bill To:</strong></p>
<p>${lastInvoice.customerName}</p>
${lastInvoice.customerPhone ? `<p>Phone: ${lastInvoice.customerPhone}</p>` : ""}
${lastInvoice.customerEmail ? `<p>Email: ${lastInvoice.customerEmail}</p>` : ""}
<hr style="border:none;border-top:1px dashed #000;margin:10px 0" />
${invoiceItems}
<div class="total">
  <div class="row"><span>Subtotal</span><span>${fmt(lastInvoice.subtotal)}</span></div>
  ${lastInvoice.discountAmount > 0 ? `<div class="row"><span>Discount (${lastInvoice.couponCode})</span><span>-${fmt(lastInvoice.discountAmount)}</span></div>` : ""}
  <div class="row" style="font-size:16px;margin-top:5px"><span>TOTAL</span><span>${fmt(lastInvoice.total)}</span></div>
</div>
<div class="row" style="margin-top:5px"><span>Payment</span><span>${lastInvoice.paymentMethod.toUpperCase()}</span></div>
<div class="footer">
  <p>Thank you for your purchase!</p>
  <p>Powered by KSWMS</p>
</div>
</body></html>`)
    w.document.close()
    w.print()
  }

  const serviceCount = cart.filter((c) => c.type === "service").length
  const productCount = cart.filter((c) => c.type === "product").length

  return (
    <div className="flex h-[calc(100vh-0px)]">
      <div className="flex-1 overflow-y-auto p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-primary-text">Point of Sale</h1>
            <p className="text-sm text-secondary-text">Process walk-in sales</p>
          </div>
          {registerName && (
            <div className="flex items-center gap-3">
              <div className={cn(
                "flex items-center gap-2 rounded-lg border px-3 py-2",
                hasActiveSession ? "border-success/30 bg-success/5" : "border-warning/30 bg-warning/5",
              )}>
                <Store className={cn("h-4 w-4", hasActiveSession ? "text-success" : "text-warning")} />
                <span className={cn("text-xs font-medium", hasActiveSession ? "text-success" : "text-warning")}>
                  {registerName}
                </span>
                {hasActiveSession ? (
                  <span className="rounded-full bg-success/20 px-1.5 py-0.5 text-[9px] font-semibold text-success">OPEN</span>
                ) : (
                  <span className="rounded-full bg-warning/20 px-1.5 py-0.5 text-[9px] font-semibold text-warning">CLOSED</span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mb-4 flex gap-2">
          <button
            onClick={() => { setActiveTab("services"); setSelectedCategory(null); setSearch("") }}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-medium transition-all",
              activeTab === "services" ? "bg-primary text-white" : "border border-border text-secondary-text hover:bg-card-hover",
            )}
          >
            Services
          </button>
          <button
            onClick={() => { setActiveTab("products"); setSelectedCategory(null); setSearch("") }}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-medium transition-all",
              activeTab === "products" ? "bg-primary text-white" : "border border-border text-secondary-text hover:bg-card-hover",
            )}
          >
            Products
          </button>
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services, products, SKUs, barcodes..."
            className="w-full rounded-xl border border-border bg-input py-2.5 pl-10 pr-4 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-text hover:text-primary-text">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory(null)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
              !selectedCategory ? "bg-primary text-white" : "border border-border text-secondary-text hover:bg-card-hover",
            )}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                selectedCategory === cat ? "bg-primary text-white" : "border border-border text-secondary-text hover:bg-card-hover",
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {activeTab === "services" ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredServices.map((service) => (
              <button
                key={service.id}
                onClick={() => addToCart(service)}
                className="rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/30 hover:bg-primary-bg/50"
              >
                <p className="text-sm font-semibold text-primary-text">{service.name}</p>
                <p className="mt-1 text-xs text-secondary-text">{service.durationMinutes} min</p>
                <p className="mt-2 text-lg font-bold text-primary">{fmt(service.price)}</p>
              </button>
            ))}
          </div>
        ) : search && searchedProducts.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-secondary-text/50" />
            <p className="mt-3 text-sm text-secondary-text">No products found for &quot;{search}&quot;</p>
          </div>
        ) : search ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {searchedProducts.map((product) => {
              const line = productLines.find((l) => l.id === product.productLineId)
              return (
                <button
                  key={product.id}
                  onClick={() => addProductToCart(product, line?.name)}
                  className="rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/30 hover:bg-primary-bg/50 active:scale-[0.98]"
                >
                  <div className="flex items-start gap-3">
                    {product.imageUrl || line?.imageUrl ? (
                      <img src={product.imageUrl || line!.imageUrl!} alt={product.name} className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-page">
                        <Package className="h-5 w-5 text-secondary-text/50" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-primary-text truncate">{product.name}</p>
                      {line && <p className="text-[10px] text-muted-text">{line.name}</p>}
                      {product.sku && <p className="text-[10px] text-muted-text">SKU: {product.sku}</p>}
                      {product.barcode && <p className="text-[10px] text-muted-text">Barcode: {product.barcode}</p>}
                      <p className="mt-1 text-lg font-bold text-primary">{fmt(product.sellablePrice)}</p>
                      <p className={cn("text-[11px] font-medium", product.quantity <= 5 ? "text-amber-500" : "text-emerald-500")}>
                        {product.quantity} in stock
                      </p>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredLines.map((line) => {
              const totalStock = line.products.reduce((sum, p) => sum + p.quantity, 0)
              const prices = line.products.map((p) => p.sellablePrice)
              const priceRange = prices.length > 0
                ? `${fmt(Math.min(...prices))} - ${fmt(Math.max(...prices))}`
                : "No items"
              return (
                <button
                  key={line.id}
                  onClick={() => { setLineModal(line); setLineSearch("") }}
                  className="rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/30 hover:bg-primary-bg/50"
                >
                  <div className="flex items-start gap-3">
                    {line.imageUrl ? (
                      <img src={line.imageUrl} alt={line.name} className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-page">
                        <Package className="h-6 w-6 text-secondary-text/50" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-primary-text truncate">{line.name}</p>
                      <p className="mt-1 text-xs text-secondary-text">{line.products.length} items · {totalStock} in stock</p>
                      <p className="mt-1 text-sm font-bold text-primary">{priceRange}</p>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
        </div>

      <div className="w-96 border-l border-border bg-card p-6 overflow-y-auto">
        {closeRegisterOpen && closeSummary ? (
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                <h2 className="text-sm font-semibold text-primary-text">Close Register</h2>
              </div>
              <button onClick={() => { setCloseRegisterOpen(false); setCloseSummary(null) }} className="text-muted-text hover:text-primary-text">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 rounded-lg border border-red-300/30 bg-red-500/5 px-3 py-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-red-500">
                  {registerName} — Active Session
                </span>
                <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[9px] font-semibold text-red-500">OPEN</span>
              </div>
            </div>

            <div className="mb-3 flex items-center justify-between rounded-lg border border-border bg-page px-3 py-2">
              <span className="text-[10px] text-muted-text uppercase">Opening Float</span>
              <span className="text-xs font-bold text-primary-text">{fmt(closeSummary.openingFloat)}</span>
            </div>

            <div className="mb-4 overflow-hidden rounded-lg border border-border">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border bg-page">
                    <th className="px-3 py-2 text-left font-medium text-secondary-text">Mode</th>
                    <th className="px-3 py-2 text-center font-medium text-secondary-text">Status</th>
                    <th className="px-3 py-2 text-right font-medium text-secondary-text">Expected</th>
                    <th className="px-3 py-2 text-right font-medium text-secondary-text">Actual</th>
                    <th className="px-3 py-2 text-right font-medium text-secondary-text">Diff</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(closeSummary.byMethod).map(([method, expected]) => {
                    const actual = parseFloat(actualAmounts[method]) || 0
                    const diff = actual - expected
                    const hasInput = actualAmounts[method] !== ""
                    return (
                      <tr key={method} className="border-b border-border-light">
                        <td className="px-3 py-2 font-medium capitalize text-primary-text">{method}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={cn(
                            "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-semibold",
                            expected > 0 ? "bg-success/10 text-success" : "bg-muted-bg text-muted-text",
                          )}>
                            <span className={cn("h-1 w-1 rounded-full", expected > 0 ? "bg-success" : "bg-muted-text")} />
                            {expected > 0 ? "Active" : "Idle"}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-medium text-primary-text">{fmt(expected)}</td>
                        <td className="px-3 py-2 text-right">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={actualAmounts[method]}
                            onChange={(e) => setActualAmounts({ ...actualAmounts, [method]: e.target.value })}
                            placeholder="0.00"
                            className="w-20 rounded border border-border bg-input px-2 py-1 text-right text-xs text-primary-text focus:border-primary focus:outline-none"
                          />
                        </td>
                        <td className={cn("px-3 py-2 text-right font-semibold", hasInput ? (diff === 0 ? "text-success" : diff > 0 ? "text-success" : "text-danger") : "text-muted-text")}>
                          {hasInput ? (
                            <span className="flex items-center justify-end gap-1">
                              {diff === 0 ? "✓" : diff > 0 ? "↑" : "↓"}
                              {diff >= 0 ? "+" : ""}{fmt(Math.abs(diff))}
                            </span>
                          ) : "—"}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-border bg-page font-bold">
                    <td className="px-3 py-2 text-primary-text">Total</td>
                    <td />
                    <td className="px-3 py-2 text-right text-primary-text">{fmt(closeSummary.totalExpected)}</td>
                    <td className="px-3 py-2 text-right text-primary-text">
                      {fmt(Object.values(actualAmounts).reduce((s, v) => s + (parseFloat(v) || 0), 0))}
                    </td>
                    <td className={cn("px-3 py-2 text-right", (() => {
                      const totalDiff = Object.values(actualAmounts).reduce((s, v) => s + (parseFloat(v) || 0), 0) - closeSummary.totalExpected
                      return totalDiff === 0 ? "text-success" : totalDiff > 0 ? "text-success" : "text-danger"
                    })())}>
                      {(() => {
                        const totalDiff = Object.values(actualAmounts).reduce((s, v) => s + (parseFloat(v) || 0), 0) - closeSummary.totalExpected
                        return (
                          <span className="flex items-center justify-end gap-1">
                            {totalDiff === 0 ? "✓ Balanced" : `${totalDiff >= 0 ? "+" : "-"}${fmt(Math.abs(totalDiff))}`}
                          </span>
                        )
                      })()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-medium text-secondary-text mb-1">Notes</label>
              <textarea
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
                placeholder="Shift notes (optional)"
                rows={2}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-xs text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
              />
            </div>

            <div className="mb-3 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2">
              <p className="text-[10px] text-warning font-medium">Closing will lock this register until a new shift is opened.</p>
            </div>

            <button
              onClick={handleCloseRegister}
              disabled={closeLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-500 py-3 text-sm font-semibold text-white transition-all hover:bg-red-600 disabled:opacity-50"
            >
              {closeLoading ? "Closing..." : "Close Register"}
            </button>
          </div>
        ) : success ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success-bg">
              <Check className="h-8 w-8 text-success" />
            </div>
            <h3 className="text-lg font-semibold text-primary-text">Sale Complete</h3>
            <p className="mt-1 text-sm text-secondary-text">Transaction processed successfully</p>
            <div className="mt-4 flex gap-3">
              <button
                onClick={handlePrintInvoice}
                className="flex items-center gap-2 rounded-lg border border-border bg-page px-4 py-2 text-sm font-medium text-secondary-text hover:bg-card-hover"
              >
                <Printer className="h-4 w-4" /> Print Invoice
              </button>
              <button
                onClick={() => { setSuccess(false); setBillingStep(1) }}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-dark"
              >
                Start New Sale
              </button>
            </div>
          </div>
        ) : (
          <>
          {/* Step indicator */}
          <div className="mb-6 flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold",
                billingStep === 1 ? "bg-primary text-white" : "bg-primary/10 text-primary",
              )}>
                {billingStep === 2 ? <Check className="h-3.5 w-3.5" /> : "1"}
              </span>
              <span className={cn("text-xs font-medium", billingStep === 1 ? "text-primary-text" : "text-muted-text")}>Items</span>
            </div>
            <div className="h-px w-6 bg-border" />
            <div className="flex items-center gap-1.5">
              <span className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold",
                billingStep === 2 ? "bg-primary text-white" : "border border-border text-muted-text",
              )}>
                2
              </span>
              <span className={cn("text-xs font-medium", billingStep === 2 ? "text-primary-text" : "text-muted-text")}>Payment</span>
            </div>
          </div>

          {billingStep === 1 ? (
            <>
            {/* Step 1: Items & Customer */}
            <div className="mb-4 flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary-text" />
              <h2 className="text-sm font-semibold text-primary-text">
                Cart ({cart.length})
                {serviceCount > 0 && productCount > 0 && (
                  <span className="text-muted-text"> · {serviceCount} svc, {productCount} prod</span>
                )}
              </h2>
              {cart.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handlePark}
                    className="rounded border border-purple-300 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 hover:bg-purple-50 dark:border-purple-500/30 dark:text-purple-400 dark:hover:bg-purple-900/20"
                  >
                    Park
                  </button>
                  <button
                    type="button"
                    onClick={handleVoid}
                    className="rounded border border-danger/30 px-1.5 py-0.5 text-[10px] font-medium text-danger hover:bg-danger-bg dark:border-danger/30"
                  >
                    Void
                  </button>
                </>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-text">Select services or products to add to cart</p>
            ) : (
              <div className="mb-6 space-y-2">
                {cart.map((item, i) => (
                  <div key={i} className="rounded-lg border border-border bg-page p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 flex-1">
                        {item.type === "service" ? (
                          <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold text-primary">SVC</span>
                        ) : (
                          <span className="shrink-0 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-400">PRD</span>
                        )}
                        <div className="flex-1 min-w-0">
                          {item.type === "product" && item.lineName ? (
                            <>
                              <p className="text-sm font-medium text-primary-text truncate">{item.lineName}</p>
                              <p className="text-[11px] text-muted-text truncate">{item.name}</p>
                            </>
                          ) : (
                            <p className="text-sm font-medium text-primary-text truncate">{item.name}</p>
                          )}
                          {editingPriceIdx === i ? (
                            <div className="flex items-center gap-1 mt-0.5">
                              <span className="text-xs text-muted-text">{fmt(0).replace(/[\d.,]/g, "")}</span>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={editingPriceValue}
                                onChange={(e) => setEditingPriceValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") confirmPriceEdit(i)
                                  if (e.key === "Escape") { setEditingPriceIdx(null); setEditingPriceValue("") }
                                }}
                                onBlur={() => confirmPriceEdit(i)}
                                autoFocus
                                className="w-20 rounded border border-primary bg-input px-1.5 py-0.5 text-xs font-semibold text-primary-text focus:outline-none"
                              />
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => { setEditingPriceIdx(i); setEditingPriceValue(item.price.toFixed(2)) }}
                              className="text-left group"
                            >
                              {item.type === "service" ? (
                                <p className="text-xs font-semibold text-primary group-hover:text-primary/80 transition-colors">{fmt(item.price)}</p>
                              ) : (
                                <p className="text-xs text-secondary-text group-hover:text-primary transition-colors">
                                  {fmt(item.price)} x {item.quantity} = <span className="font-semibold text-primary">{fmt(item.price * item.quantity)}</span>
                                </p>
                              )}
                              <p className="text-[9px] text-muted-text opacity-0 group-hover:opacity-100 transition-opacity">click to edit price</p>
                            </button>
                          )}
                        </div>
                      </div>
                      <button type="button" onClick={() => removeFromCart(i)} className="text-muted-text hover:text-danger shrink-0">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    {item.type === "service" && (
                      <div className="mt-2">
                        <select
                          value={item.staffId || ""}
                          onChange={(e) => {
                            const member = staff.find((s) => s.id === e.target.value) || null
                            updateStaff(i, member)
                          }}
                          className="w-full rounded border border-border bg-input px-2 py-1 text-xs text-secondary-text focus:border-primary focus:outline-none"
                        >
                          <option value="">No staff assigned</option>
                          {staff.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    {item.type === "product" && (
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateProductQty(item.productId, -1)}
                          disabled={item.quantity <= 1}
                          className="flex h-6 w-6 items-center justify-center rounded border border-border text-secondary-text hover:bg-page disabled:opacity-30"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[2rem] text-center text-sm font-medium text-primary-text">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateProductQty(item.productId, 1)}
                          disabled={item.quantity >= item.stock}
                          className="flex h-6 w-6 items-center justify-center rounded border border-border text-secondary-text hover:bg-page disabled:opacity-30"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <span className="text-[10px] text-muted-text ml-auto">Max: {item.stock}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mb-4 space-y-3">
              <div className="relative" data-customer-dropdown>
                <div className="flex items-center gap-2 rounded-lg border border-border bg-input px-3 py-2">
                  <User className="h-4 w-4 text-muted-text" />
                  {selectedCustomer ? (
                    <>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-primary-text truncate">{selectedCustomer.name}</p>
                        <p className="text-[10px] text-muted-text">
                          {selectedCustomer.phone && `${selectedCustomer.phone} · `}
                          {selectedCustomer.email || `${selectedCustomer.totalVisits} visits`}
                          {selectedCustomer.creditBalance > 0 && ` · Credit: ${fmt(selectedCustomer.creditBalance)}`}
                        </p>
                      </div>
                      <button type="button" onClick={clearCustomer} className="text-muted-text hover:text-danger">
                        <X className="h-4 w-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <input
                        value={customerSearch || customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value)
                          searchCustomers(e.target.value)
                          setCustomerDropdownOpen(true)
                        }}
                        onFocus={() => { if (customerSearch || customerName) setCustomerDropdownOpen(true) }}
                        placeholder="Search customer or type new name *"
                        required
                        className="flex-1 bg-transparent text-sm text-primary-text placeholder:text-muted-text focus:outline-none"
                      />
                      {customerName && (
                        <button type="button" onClick={() => { setCustomerName(""); setCustomerSearch(""); setCustomerResults([]) }} className="text-muted-text hover:text-primary-text">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
                {customerDropdownOpen && !selectedCustomer && (customerResults.length > 0 || customerName.length >= 2) && (
                  <div className="absolute z-50 mt-1 w-full rounded-xl border border-border bg-card shadow-xl max-h-48 overflow-y-auto">
                    {customerResults.length > 0 ? (
                      customerResults.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => selectCustomer(c)}
                          className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-page transition-colors"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                            {c.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-primary-text truncate">{c.name}</p>
                            <p className="text-[10px] text-muted-text">
                              {c.phone && `${c.phone} · `}
                              {c.email || `${c.totalVisits} visits`}
                              {(c.creditBalance ?? 0) > 0 && ` · Credit: ${fmt(c.creditBalance)}`}
                            </p>
                          </div>
                        </button>
                      ))
                    ) : customerName.length >= 2 ? (
                      <div className="px-3 py-2.5">
                        <p className="text-xs text-muted-text mb-2">No existing customer found</p>
                        <p className="text-[11px] text-secondary-text">
                          &ldquo;{customerName}&rdquo; will be saved as a new customer
                        </p>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
              {!selectedCustomer && (
                <>
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-input px-3 py-2">
                    <User className="h-4 w-4 text-muted-text" />
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="Customer email (optional)"
                      className="flex-1 bg-transparent text-sm text-primary-text placeholder:text-muted-text focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-input px-3 py-2">
                    <Phone className="h-4 w-4 text-muted-text" />
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Phone number (optional)"
                      className="flex-1 bg-transparent text-sm text-primary-text placeholder:text-muted-text focus:outline-none"
                    />
                  </div>
                </>
              )}
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-secondary-text mb-1">Date</label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-secondary-text mb-1">Time</label>
                  <input
                    type="time"
                    value={bookingTime}
                    onChange={(e) => setBookingTime(e.target.value)}
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Proceed to Payment button */}
            <button
              type="button"
              onClick={() => setBillingStep(2)}
              disabled={cart.length === 0 || !customerName || !hasActiveSession}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50"
            >
              Proceed to Payment
            </button>
            <div className="mt-2 text-center text-xs text-muted-text">
              {cart.length === 0 ? "Cart is empty" : !customerName ? "Enter a customer name" : !hasActiveSession ? "Open shift first" : `${cart.length} item${cart.length !== 1 ? "s" : ""} \u00b7 ${fmt(total)}`}
            </div>
            </>
          ) : (
            <>
            {/* Step 2: Payment & Complete */}
            <form onSubmit={handleCheckout}>
              {/* Collapsible cart summary */}
              <details className="mb-4">
                <summary className="flex cursor-pointer items-center gap-2 text-sm font-medium text-primary-text">
                  <ShoppingCart className="h-4 w-4" />
                  Cart ({cart.length}) &middot; {fmt(subtotal)}
                </summary>
                <div className="mt-2 space-y-1">
                  {cart.map((item, i) => (
                    <div key={i} className="flex items-center justify-between rounded bg-page px-2 py-1 text-xs">
                      <span className="text-secondary-text truncate">{item.name}{item.type === "product" ? ` x${(item as { type: "product"; productId: string; name: string; lineName: string | null; price: number; quantity: number; stock: number; sku: string | null }).quantity}` : ""}</span>
                      <span className="text-primary-text font-medium">{fmt(item.type === "product" ? item.price * (item as { type: "product"; productId: string; name: string; lineName: string | null; price: number; quantity: number; stock: number; sku: string | null }).quantity : item.price)}</span>
                    </div>
                  ))}
                </div>
              </details>

              {/* Back button */}
              <button type="button" onClick={() => setBillingStep(1)} className="mb-4 flex items-center gap-1 text-xs font-medium text-secondary-text hover:text-primary-text transition-colors">
                &larr; Back to Items
              </button>

              {/* Customer name (display only) */}
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-input px-3 py-2">
                <User className="h-4 w-4 text-muted-text" />
                <span className="flex-1 text-sm font-medium text-primary-text">{customerName}</span>
                <button type="button" onClick={() => setBillingStep(1)} className="text-[10px] text-secondary-text hover:text-primary underline">change</button>
              </div>

              <div className="mb-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-2">Payment Method</label>
                  <div className="flex gap-2">
                    {paymentMethods.map((method) => (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id)}
                        className={cn(
                          "flex-1 rounded-lg border py-2 text-xs font-medium capitalize transition-all",
                          paymentMethod === method.id
                            ? "border-primary bg-primary-bg text-primary"
                            : "border-border text-secondary-text hover:border-border",
                        )}
                      >
                        {method.label}
                      </button>
                    ))}
                    {selectedCustomer && (
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("credit")}
                        className={cn(
                          "flex-1 rounded-lg border py-2 text-xs font-medium transition-all",
                          paymentMethod === "credit"
                            ? "border-amber-500 bg-amber-500/10 text-amber-400"
                            : "border-border text-secondary-text hover:border-border",
                        )}
                      >
                        Credit
                      </button>
                    )}
                  </div>
                  {paymentMethod === "credit" && selectedCustomer && (
                    <div className="mt-2 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2">
                      <Wallet className="h-4 w-4 text-amber-400 shrink-0" />
                      <span className="text-xs text-amber-400 font-medium">Balance: {fmt(selectedCustomer.creditBalance)}</span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Coupon Code</label>
                  {appliedCoupon ? (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2">
                      <Tag className="h-4 w-4 text-emerald-400" />
                      <span className="flex-1 text-sm font-mono font-semibold text-emerald-400">{appliedCoupon.code}</span>
                      <span className="text-xs text-secondary-text">
                        {appliedCoupon.discountType === "percentage" ? `${appliedCoupon.discountValue}% off` : `${fmt(appliedCoupon.discountValue)} off`}
                      </span>
                      <button type="button" onClick={removeCoupon} className="text-muted-text hover:text-danger">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        placeholder="Enter code"
                        className="flex-1 rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), applyCoupon())}
                      />
                      <button
                        type="button"
                        onClick={applyCoupon}
                        disabled={couponLoading || !couponCode.trim()}
                        className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-secondary-text hover:bg-page disabled:opacity-50"
                      >
                        {couponLoading ? "..." : "Apply"}
                      </button>
                    </div>
                  )}
                  {couponError && <p className="mt-1 text-[11px] text-red-400">{couponError}</p>}
                </div>

                <div>
                  {manualDiscount > 0 ? (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Tag className="h-4 w-4 text-emerald-400" />
                          <span className="text-sm font-medium text-emerald-400">
                            {manualDiscountType === "percentage" ? `${manualDiscount}% off` : `${fmt(manualDiscount)} off`}
                          </span>
                        </div>
                        <button type="button" onClick={() => { setManualDiscount(0); setManualDiscountType("fixed") }} className="text-muted-text hover:text-danger">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : editingDiscount ? (
                    <div className="space-y-2">
                      <div className="flex gap-2 items-center">
                        <button
                          type="button"
                          onClick={() => setDraftDiscountType("fixed")}
                          className={cn(
                            "rounded-lg border px-3 py-2 text-xs font-medium transition-all",
                            draftDiscountType === "fixed" ? "border-primary bg-primary-bg text-primary" : "border-border text-secondary-text hover:bg-page",
                          )}
                        >
                          {fmt(0).replace(/[\d.,]/g, "")} Fixed
                        </button>
                        <button
                          type="button"
                          onClick={() => setDraftDiscountType("percentage")}
                          className={cn(
                            "rounded-lg border px-3 py-2 text-xs font-medium transition-all",
                            draftDiscountType === "percentage" ? "border-primary bg-primary-bg text-primary" : "border-border text-secondary-text hover:bg-page",
                          )}
                        >
                          % Percentage
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex items-center gap-1 rounded-lg border border-border bg-input px-2 flex-1">
                          <span className="text-xs text-muted-text">{draftDiscountType === "fixed" ? fmt(0).replace(/[\d.,]/g, "") : ""}</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max={draftDiscountType === "percentage" ? 100 : undefined}
                            value={draftDiscount}
                            onChange={(e) => setDraftDiscount(e.target.value)}
                            placeholder={draftDiscountType === "fixed" ? "0.00" : "0"}
                            className="w-full bg-transparent py-2 text-sm text-primary-text placeholder:text-muted-text focus:outline-none"
                            autoFocus
                          />
                          {draftDiscountType === "percentage" && <span className="text-xs text-muted-text">%</span>}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const val = parseFloat(draftDiscount)
                            if (!isNaN(val) && val > 0) {
                              setManualDiscount(draftDiscountType === "percentage" ? Math.min(val, 100) : val)
                              setManualDiscountType(draftDiscountType)
                            }
                            setEditingDiscount(false)
                            setDraftDiscount("")
                          }}
                          className="rounded-lg bg-primary px-4 py-2 text-xs font-medium text-white hover:bg-primary-dark"
                        >
                          OK
                        </button>
                        <button
                          type="button"
                          onClick={() => { setEditingDiscount(false); setDraftDiscount(""); setDraftDiscountType("fixed") }}
                          className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-secondary-text hover:bg-page"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setDraftDiscountType("fixed"); setDraftDiscount(""); setEditingDiscount(true) }}
                      className="w-full rounded-lg border border-dashed border-border px-3 py-2 text-xs font-medium text-secondary-text hover:border-primary/30 hover:text-primary transition-all"
                    >
                      + Add Discount
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1 border-t border-border pt-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-text">Subtotal</span>
                  <span className="text-primary-text">{fmt(subtotal)}</span>
                </div>
                {appliedCoupon && (
                  <div className="flex justify-between text-sm">
                    <span className="text-emerald-400">Coupon ({appliedCoupon.code})</span>
                    <span className="text-emerald-400">
                      {appliedCoupon.discountType === "percentage"
                        ? `-${fmt(subtotal * (appliedCoupon.discountValue / 100))}`
                        : `-${fmt(Math.min(appliedCoupon.discountValue, subtotal))}`}
                    </span>
                  </div>
                )}
                {manualDiscount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-emerald-400">Manual Discount{manualDiscountType === "percentage" ? ` (${manualDiscount}%)` : ""}</span>
                    <span className="text-emerald-400">
                      -{fmt(manualDiscountType === "percentage" ? subtotal * (manualDiscount / 100) : Math.min(manualDiscount, subtotal))}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-2 mt-2">
                  <span className="text-sm font-semibold text-primary-text">Total</span>
                  <span className="text-2xl font-bold text-primary-text">{fmt(total)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={!customerName || cart.length === 0 || processing || !hasActiveSession}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50"
              >
                <DollarSign className="h-4 w-4" />
                {processing ? "Processing..." : !hasActiveSession ? "Open Shift First" : `Charge ${fmt(total)}`}
              </button>
            </form>
            {hasActiveSession && (
              <button
                type="button"
                onClick={openCloseRegister}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-red-300 py-2.5 text-xs font-medium text-red-500 transition-all hover:bg-red-500/10 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
              >
                Close Register
              </button>
            )}
            </>
          )}
          </>
        )}
      </div>

      {lineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setLineModal(null)}>
          <div className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-card shadow-2xl border border-border flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div className="flex items-center gap-3">
                {lineModal.imageUrl && <img src={lineModal.imageUrl} alt={lineModal.name} className="h-10 w-10 rounded-lg object-cover" />}
                <div>
                  <h3 className="text-lg font-semibold text-primary-text">{lineModal.name}</h3>
                  <p className="text-xs text-secondary-text">{lineModal.products.filter((p) => p.isActive && p.quantity > 0).length} items available</p>
                </div>
              </div>
              <button onClick={() => setLineModal(null)} className="rounded-lg p-1.5 text-muted-text hover:bg-page hover:text-primary-text transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-6 py-3 border-b border-border">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                <input
                  value={lineSearch}
                  onChange={(e) => setLineSearch(e.target.value)}
                  placeholder={`Search ${lineModal.name}...`}
                  className="w-full rounded-lg border border-border bg-input py-2 pl-9 pr-3 text-sm text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none"
                  autoFocus
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid gap-3 sm:grid-cols-2">
                {lineModal.products
                  .filter((p) => p.isActive && p.quantity > 0 && (!lineSearch || p.name.toLowerCase().includes(lineSearch.toLowerCase()) || (p.sku && p.sku.toLowerCase().includes(lineSearch.toLowerCase())) || (p.barcode && p.barcode.toLowerCase().includes(lineSearch.toLowerCase()))))
                  .map((product) => (
                    <button
                      key={product.id}
                      onClick={() => { addProductToCart(product, lineModal.name); setLineModal(null) }}
                      className="rounded-xl border border-border bg-page p-4 text-left transition-all hover:border-primary/30 hover:bg-primary-bg/50 active:scale-[0.98]"
                    >
                      <div className="flex items-start gap-3">
                        {product.imageUrl || lineModal.imageUrl ? (
                          <img src={product.imageUrl || lineModal.imageUrl!} alt={product.name} className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-card">
                            <Package className="h-5 w-5 text-secondary-text/50" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-primary-text truncate">{product.name}</p>
                          {product.sku && <p className="text-[10px] text-muted-text">SKU: {product.sku}</p>}
                          {product.barcode && <p className="text-[10px] text-muted-text">Barcode: {product.barcode}</p>}
                          <p className="mt-1 text-lg font-bold text-primary">{fmt(product.sellablePrice)}</p>
                          <p className={cn("text-[11px] font-medium", product.quantity <= 5 ? "text-amber-500" : "text-emerald-500")}>
                            {product.quantity} in stock
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                {lineModal.products.filter((p) => p.isActive && p.quantity > 0 && (!lineSearch || p.name.toLowerCase().includes(lineSearch.toLowerCase()) || (p.sku && p.sku.toLowerCase().includes(lineSearch.toLowerCase())) || (p.barcode && p.barcode.toLowerCase().includes(lineSearch.toLowerCase())))).length === 0 && (
                  <div className="col-span-2 py-8 text-center text-sm text-muted-text">No products found</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {openShiftModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-card shadow-2xl border border-border" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2">
                <Store className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold text-primary-text">Open Shift</h3>
              </div>
            </div>
            <div className="px-5 py-4 space-y-3">
              <p className="text-sm text-secondary-text">
                Enter the opening cash float for <strong className="text-primary-text">{registerName}</strong> to start using POS.
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium text-secondary-text">Opening Float</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={openingFloat}
                  onChange={(e) => setOpeningFloat(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && handleOpenShift()}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-secondary-text">Notes (optional)</label>
                <input
                  type="text"
                  value={openingNotes}
                  onChange={(e) => setOpeningNotes(e.target.value)}
                  placeholder="Shift notes..."
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
              <button
                onClick={() => setOpenShiftModal(false)}
                className="rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-page transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleOpenShift}
                disabled={!openingFloat || openingLoading}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {openingLoading ? "Opening..." : "Open Shift"}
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
                <h3 className="text-lg font-semibold text-primary-text">Register Closed</h3>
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

      {showParkCustomerPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-card shadow-2xl border border-border" onClick={(e) => e.stopPropagation()}>
            <div className="border-b border-border px-5 py-4">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold text-primary-text">Customer Name Required</h3>
              </div>
            </div>
            <div className="px-5 py-4 space-y-3">
              <p className="text-sm text-secondary-text">
                Please enter a customer name before parking this bill. This helps identify the bill when it is retrieved later.
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium text-secondary-text">Customer Name</label>
                <input
                  type="text"
                  value={parkCustomerNameDraft}
                  onChange={(e) => setParkCustomerNameDraft(e.target.value)}
                  placeholder="e.g. John Smith, Walk-in..."
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && parkCustomerNameDraft.trim()) {
                      setCustomerName(parkCustomerNameDraft.trim())
                      setShowParkCustomerPrompt(false)
                      doPark(parkCustomerNameDraft.trim())
                    }
                    if (e.key === "Escape") setShowParkCustomerPrompt(false)
                  }}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
              <button
                onClick={() => setShowParkCustomerPrompt(false)}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-secondary-text hover:bg-page transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (parkCustomerNameDraft.trim()) {
                    setCustomerName(parkCustomerNameDraft.trim())
                    setShowParkCustomerPrompt(false)
                    doPark(parkCustomerNameDraft.trim())
                  }
                }}
                disabled={!parkCustomerNameDraft.trim()}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                Park Bill
              </button>
            </div>
          </div>
        </div>
      )}

      {showRegisterPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-card shadow-2xl border border-border" onClick={(e) => e.stopPropagation()}>
            <div className="border-b border-border px-5 py-4">
              <div className="flex items-center gap-2">
                <Store className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold text-primary-text">Name This Register</h3>
              </div>
            </div>
            <div className="px-5 py-4 space-y-3">
              <p className="text-sm text-secondary-text">
                Enter a name for this register/device. Each device can have its own register name.
              </p>
              <div>
                <label className="mb-1 block text-xs font-medium text-secondary-text">Register Name</label>
                <input
                  type="text"
                  value={registerNameDraft}
                  onChange={(e) => setRegisterNameDraft(e.target.value)}
                  placeholder="e.g. Front Desk, Counter 1..."
                  className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && registerNameDraft.trim()) {
                      const name = registerNameDraft.trim()
                      setRegisterName(name)
                      const expires = new Date(Date.now() + 864e5 * 365).toUTCString()
                      document.cookie = `kswms_register_name=${encodeURIComponent(name)};expires=${expires};path=/;SameSite=Lax`
                      setShowRegisterPrompt(false)
                    }
                  }}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
              <button
                onClick={() => {
                  const name = registerNameDraft.trim() || "Main Register"
                  setRegisterName(name)
                  const expires = new Date(Date.now() + 864e5 * 365).toUTCString()
                  document.cookie = `kswms_register_name=${encodeURIComponent(name)};expires=${expires};path=/;SameSite=Lax`
                  setShowRegisterPrompt(false)
                }}
                disabled={!registerNameDraft.trim()}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
