"use client"

import { useEffect, useState } from "react"
import { Clock, Save, Settings } from "lucide-react"
import { cn } from "@/lib/utils"

const CURRENCIES = [
  { code: "NPR", name: "Nepalese Rupee", symbol: "Rs", country: "NP" },
  { code: "INR", name: "Indian Rupee", symbol: "₹", country: "IN" },
  { code: "USD", name: "US Dollar", symbol: "$", country: "US" },
  { code: "EUR", name: "Euro", symbol: "€", country: "EU" },
  { code: "GBP", name: "British Pound", symbol: "£", country: "GB" },
  { code: "CAD", name: "Canadian Dollar", symbol: "CA$", country: "CA" },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", country: "AU" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", country: "JP" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥", country: "CN" },
  { code: "BRL", name: "Brazilian Real", symbol: "R$", country: "BR" },
  { code: "MXN", name: "Mexican Peso", symbol: "MX$", country: "MX" },
  { code: "KRW", name: "South Korean Won", symbol: "₩", country: "KR" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", country: "SG" },
  { code: "AED", name: "UAE Dirham", symbol: "د.إ", country: "AE" },
  { code: "SAR", name: "Saudi Riyal", symbol: "﷼", country: "SA" },
  { code: "ZAR", name: "South African Rand", symbol: "R", country: "ZA" },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF", country: "CH" },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$", country: "HK" },
  { code: "NZD", name: "New Zealand Dollar", symbol: "NZ$", country: "NZ" },
  { code: "SEK", name: "Swedish Krona", symbol: "kr", country: "SE" },
  { code: "THB", name: "Thai Baht", symbol: "฿", country: "TH" },
  { code: "IDR", name: "Indonesian Rupiah", symbol: "Rp", country: "ID" },
  { code: "MYR", name: "Malaysian Ringgit", symbol: "RM", country: "MY" },
  { code: "PHP", name: "Philippine Peso", symbol: "₱", country: "PH" },
  { code: "VND", name: "Vietnamese Dong", symbol: "₫", country: "VN" },
  { code: "EGP", name: "Egyptian Pound", symbol: "E£", country: "EG" },
  { code: "NGN", name: "Nigerian Naira", symbol: "₦", country: "NG" },
  { code: "KES", name: "Kenyan Shilling", symbol: "KSh", country: "KE" },
  { code: "GHS", name: "Ghanaian Cedi", symbol: "GH₵", country: "GH" },
  { code: "PKR", name: "Pakistani Rupee", symbol: "₨", country: "PK" },
  { code: "BDT", name: "Bangladeshi Taka", symbol: "৳", country: "BD" },
  { code: "LKR", name: "Sri Lankan Rupee", symbol: "Rs", country: "LK" },
  { code: "QAR", name: "Qatari Riyal", symbol: "﷼", country: "QA" },
  { code: "KWD", name: "Kuwaiti Dinar", symbol: "د.ك", country: "KW" },
  { code: "BHD", name: "Bahraini Dinar", symbol: "BD", country: "BH" },
  { code: "OMR", name: "Omani Rial", symbol: "﷼", country: "OM" },
  { code: "JOD", name: "Jordanian Dinar", symbol: "JD", country: "JO" },
]

const TIMEZONES = [
  { value: "Asia/Kathmandu", label: "Kathmandu", city: "Kathmandu", country: "NP", offset: "+05:45" },
  { value: "Asia/Kolkata", label: "Delhi / Mumbai", city: "Delhi", country: "IN", offset: "+05:30" },
  { value: "Asia/Colombo", label: "Colombo", city: "Colombo", country: "LK", offset: "+05:30" },
  { value: "Asia/Dhaka", label: "Dhaka", city: "Dhaka", country: "BD", offset: "+06:00" },
  { value: "Asia/Kathmandu", label: "Pokhara", city: "Pokhara", country: "NP", offset: "+05:45" },
  { value: "Asia/Kolkata", label: "Mumbai", city: "Mumbai", country: "IN", offset: "+05:30" },
  { value: "Asia/Kolkata", label: "Bangalore", city: "Bangalore", country: "IN", offset: "+05:30" },
  { value: "Asia/Kolkata", label: "Kolkata", city: "Kolkata", country: "IN", offset: "+05:30" },
  { value: "Asia/Karachi", label: "Karachi", city: "Karachi", country: "PK", offset: "+05:00" },
  { value: "Asia/Kabul", label: "Kabul", city: "Kabul", country: "AF", offset: "+04:30" },
  { value: "Asia/Tehran", label: "Tehran", city: "Tehran", country: "IR", offset: "+03:30" },
  { value: "Asia/Dubai", label: "Dubai", city: "Dubai", country: "AE", offset: "+04:00" },
  { value: "Asia/Qatar", label: "Doha", city: "Doha", country: "QA", offset: "+03:00" },
  { value: "Asia/Bahrain", label: "Manama", city: "Manama", country: "BH", offset: "+03:00" },
  { value: "Asia/Riyadh", label: "Riyadh", city: "Riyadh", country: "SA", offset: "+03:00" },
  { value: "Asia/Kuwait", label: "Kuwait City", city: "Kuwait City", country: "KW", offset: "+03:00" },
  { value: "Asia/Muscat", label: "Muscat", city: "Muscat", country: "OM", offset: "+04:00" },
  { value: "Asia/Amman", label: "Amman", city: "Amman", country: "JO", offset: "+03:00" },
  { value: "Europe/Istanbul", label: "Istanbul", city: "Istanbul", country: "TR", offset: "+03:00" },
  { value: "Europe/Moscow", label: "Moscow", city: "Moscow", country: "RU", offset: "+03:00" },
  { value: "Europe/London", label: "London", city: "London", country: "GB", offset: "+00:00" },
  { value: "Europe/Paris", label: "Paris", city: "Paris", country: "FR", offset: "+01:00" },
  { value: "Europe/Berlin", label: "Berlin", city: "Berlin", country: "DE", offset: "+01:00" },
  { value: "Europe/Rome", label: "Rome", city: "Rome", country: "IT", offset: "+01:00" },
  { value: "Europe/Madrid", label: "Madrid", city: "Madrid", country: "ES", offset: "+01:00" },
  { value: "Europe/Amsterdam", label: "Amsterdam", city: "Amsterdam", country: "NL", offset: "+01:00" },
  { value: "Europe/Zurich", label: "Zurich", city: "Zurich", country: "CH", offset: "+01:00" },
  { value: "Europe/Stockholm", label: "Stockholm", city: "Stockholm", country: "SE", offset: "+01:00" },
  { value: "Europe/Athens", label: "Athens", city: "Athens", country: "GR", offset: "+02:00" },
  { value: "Africa/Cairo", label: "Cairo", city: "Cairo", country: "EG", offset: "+02:00" },
  { value: "Africa/Lagos", label: "Lagos", city: "Lagos", country: "NG", offset: "+01:00" },
  { value: "Africa/Nairobi", label: "Nairobi", city: "Nairobi", country: "KE", offset: "+03:00" },
  { value: "Africa/Johannesburg", label: "Johannesburg", city: "Johannesburg", country: "ZA", offset: "+02:00" },
  { value: "Africa/Accra", label: "Accra", city: "Accra", country: "GH", offset: "+00:00" },
  { value: "Asia/Bangkok", label: "Bangkok", city: "Bangkok", country: "TH", offset: "+07:00" },
  { value: "Asia/Ho_Chi_Minh", label: "Ho Chi Minh", city: "Ho Chi Minh", country: "VN", offset: "+07:00" },
  { value: "Asia/Jakarta", label: "Jakarta", city: "Jakarta", country: "ID", offset: "+07:00" },
  { value: "Asia/Kuala_Lumpur", label: "Kuala Lumpur", city: "Kuala Lumpur", country: "MY", offset: "+08:00" },
  { value: "Asia/Singapore", label: "Singapore", city: "Singapore", country: "SG", offset: "+08:00" },
  { value: "Asia/Manila", label: "Manila", city: "Manila", country: "PH", offset: "+08:00" },
  { value: "Asia/Hong_Kong", label: "Hong Kong", city: "Hong Kong", country: "HK", offset: "+08:00" },
  { value: "Asia/Shanghai", label: "Shanghai / Beijing", city: "Shanghai", country: "CN", offset: "+08:00" },
  { value: "Asia/Tokyo", label: "Tokyo", city: "Tokyo", country: "JP", offset: "+09:00" },
  { value: "Asia/Seoul", label: "Seoul", city: "Seoul", country: "KR", offset: "+09:00" },
  { value: "Australia/Sydney", label: "Sydney", city: "Sydney", country: "AU", offset: "+10:00" },
  { value: "Australia/Perth", label: "Perth", city: "Perth", country: "AU", offset: "+08:00" },
  { value: "Pacific/Auckland", label: "Auckland", city: "Auckland", country: "NZ", offset: "+12:00" },
  { value: "America/Sao_Paulo", label: "São Paulo", city: "São Paulo", country: "BR", offset: "-03:00" },
  { value: "America/Mexico_City", label: "Mexico City", city: "Mexico City", country: "MX", offset: "-06:00" },
  { value: "America/Toronto", label: "Toronto", city: "Toronto", country: "CA", offset: "-05:00" },
  { value: "America/Chicago", label: "Chicago", city: "Chicago", country: "US", offset: "-06:00" },
  { value: "America/Denver", label: "Denver", city: "Denver", country: "US", offset: "-07:00" },
  { value: "America/Los_Angeles", label: "Los Angeles", city: "Los Angeles", country: "US", offset: "-08:00" },
  { value: "America/New_York", label: "New York", city: "New York", country: "US", offset: "-05:00" },
  { value: "UTC", label: "UTC (Universal)", city: "UTC", country: "WW", offset: "+00:00" },
]

function countryToFlag(countryCode: string): string {
  if (!countryCode || countryCode === "WW") return "🌍"
  const code = countryCode.toUpperCase()
  if (code === "EU") return "🇪🇺"
  return String.fromCodePoint(
    ...code.split("").map((c) => 0x1f1e6 - 65 + c.charCodeAt(0)),
  )
}

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const [currency, setCurrency] = useState("USD")
  const [timezone, setTimezone] = useState("UTC")
  const [country, setCountry] = useState("")

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin/business")
        if (res.ok) {
          const { data } = await res.json()
          if (data?.currency) setCurrency(data.currency)
          if (data?.timezone) setTimezone(data.timezone)
          if (data?.country) setCountry(data.country)
        }
      } catch {
        // ignore
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  async function handleSave() {
    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch("/api/admin/business", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency, timezone, country }),
      })
      if (res.ok) {
        setMessage("Settings saved successfully")
        sessionStorage.setItem("kswms_business_currency", currency)
        sessionStorage.setItem("kswms_business_timezone", timezone)
      } else {
        setMessage("Failed to save settings")
      }
    } catch {
      setMessage("Failed to save settings")
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  const selectedCurrency = CURRENCIES.find((c) => c.code === currency)
  const selectedTz = TIMEZONES.find((tz) => tz.value === timezone && tz.city === timezone.split("/").pop())
  const currencyFlag = selectedCurrency ? countryToFlag(selectedCurrency.country) : "💰"
  const tzFlag = selectedTz ? countryToFlag(selectedTz.country) : "🕐"

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <Settings className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-primary-text">Settings</h1>
            <p className="text-sm text-secondary-text">Configure currency, timezone, and regional preferences</p>
          </div>
        </div>
        {country && (
          <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2">
            <span className="text-2xl">{countryToFlag(country)}</span>
            <span className="text-sm font-medium text-primary-text">{country}</span>
          </div>
        )}
      </div>

      <div className="mx-auto max-w-2xl space-y-6">
        {message && (
          <div className={cn(
            "rounded-lg px-4 py-3 text-sm",
            message.includes("success") ? "bg-success/10 text-success" : "bg-danger/10 text-danger",
          )}>
            {message}
          </div>
        )}

        {/* Country Selector */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center gap-2">
            <span className="text-lg">🌍</span>
            <h2 className="text-sm font-semibold text-primary-text">Country</h2>
          </div>
          <p className="mb-4 text-xs text-muted-text">
            Select your business country. This determines the default currency and flag display.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {[
              { code: "NP", name: "Nepal" },
              { code: "IN", name: "India" },
              { code: "US", name: "United States" },
              { code: "GB", name: "United Kingdom" },
              { code: "AU", name: "Australia" },
              { code: "CA", name: "Canada" },
              { code: "AE", name: "UAE" },
              { code: "SA", name: "Saudi Arabia" },
              { code: "SG", name: "Singapore" },
              { code: "MY", name: "Malaysia" },
              { code: "TH", name: "Thailand" },
              { code: "PH", name: "Philippines" },
              { code: "BD", name: "Bangladesh" },
              { code: "PK", name: "Pakistan" },
              { code: "LK", name: "Sri Lanka" },
              { code: "JP", name: "Japan" },
              { code: "KR", name: "South Korea" },
              { code: "CN", name: "China" },
              { code: "DE", name: "Germany" },
              { code: "FR", name: "France" },
              { code: "IT", name: "Italy" },
              { code: "ES", name: "Spain" },
              { code: "NL", name: "Netherlands" },
              { code: "BR", name: "Brazil" },
              { code: "MX", name: "Mexico" },
              { code: "ZA", name: "South Africa" },
              { code: "NG", name: "Nigeria" },
              { code: "KE", name: "Kenya" },
              { code: "EG", name: "Egypt" },
            ].map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => {
                  setCountry(c.code)
                  const matchCurrency = CURRENCIES.find((cur) => cur.country === c.code)
                  if (matchCurrency) setCurrency(matchCurrency.code)
                  const matchTz = TIMEZONES.find((tz) => tz.country === c.code)
                  if (matchTz) setTimezone(matchTz.value)
                }}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-all",
                  country === c.code
                    ? "border-primary bg-primary/5 text-primary-text ring-1 ring-primary"
                    : "border-border bg-page text-secondary-text hover:border-border hover:bg-card-hover",
                )}
              >
                <span className="text-lg">{countryToFlag(c.code)}</span>
                <span className="font-medium">{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Currency Selector */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center gap-2">
            <span className="text-lg">{currencyFlag}</span>
            <h2 className="text-sm font-semibold text-primary-text">Currency</h2>
          </div>
          <p className="mb-4 text-xs text-muted-text">
            Select the currency used for all prices, sales, and financial displays across the application.
          </p>
          <div className="relative">
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full appearance-none rounded-lg border border-border bg-input px-3 py-2.5 pr-10 text-sm text-primary-text focus:border-primary focus:outline-none"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {countryToFlag(c.country)} {c.symbol} — {c.name} ({c.code})
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-text">
              ▼
            </div>
          </div>
          {selectedCurrency && (
            <div className="mt-3 flex items-center gap-3 rounded-lg bg-page px-4 py-3">
              <span className="text-2xl">{currencyFlag}</span>
              <div>
                <p className="text-sm font-medium text-primary-text">
                  {selectedCurrency.symbol}1,234.56 = {selectedCurrency.name}
                </p>
                <p className="text-xs text-muted-text">{selectedCurrency.code}</p>
              </div>
            </div>
          )}
        </div>

        {/* Timezone Selector */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center gap-2">
            <span className="text-lg">{tzFlag}</span>
            <Clock className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold text-primary-text">Timezone</h2>
          </div>
          <p className="mb-4 text-xs text-muted-text">
            Set the timezone for your business. This affects how dates and times are displayed in attendance, bookings, sales history, and reports.
          </p>

          {country && (
            <div className="mb-3">
              <p className="mb-2 text-xs font-medium text-secondary-text">
                {countryToFlag(country)} Popular in {TIMEZONES.find((t) => t.country === country)?.country || country}
              </p>
              <div className="flex flex-wrap gap-2">
                {TIMEZONES.filter((tz) => tz.country === country).map((tz) => (
                  <button
                    key={`${tz.value}-${tz.city}`}
                    type="button"
                    onClick={() => setTimezone(tz.value)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-all",
                      timezone === tz.value
                        ? "border-primary bg-primary/5 text-primary-text ring-1 ring-primary"
                        : "border-border bg-page text-secondary-text hover:bg-card-hover",
                    )}
                  >
                    <span>{countryToFlag(tz.country)}</span>
                    <span className="font-medium">{tz.city}</span>
                    <span className="text-muted-text">({tz.offset})</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <select
            value={`${timezone}`}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full appearance-none rounded-lg border border-border bg-input px-3 py-2.5 pr-10 text-sm text-primary-text focus:border-primary focus:outline-none"
          >
            {Object.entries(
              TIMEZONES.reduce((acc, tz) => {
                const region = tz.value.split("/")[0]
                if (!acc[region]) acc[region] = []
                acc[region].push(tz)
                return acc
              }, {} as Record<string, typeof TIMEZONES>),
            ).map(([region, tzs]) => (
              <optgroup key={region} label={region.replace("_", " ")}>
                {tzs.map((tz) => (
                  <option key={`${tz.value}-${tz.city}`} value={tz.value}>
                    {countryToFlag(tz.country)} {tz.city} (UTC{tz.offset})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <p className="mt-2 text-xs text-muted-text">
            Current time:{" "}
            {new Date().toLocaleTimeString("en-US", {
              timeZone: timezone,
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            })}{" "}
            {selectedTz ? `(${selectedTz.city})` : `(${timezone})`}
          </p>
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50"
          >
            {saving ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>
    </div>
  )
}
