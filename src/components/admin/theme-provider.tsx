"use client"

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"

type Theme = "light" | "dark"

interface BusinessTheme {
  primaryColor: string | null
  logo: string | null
  name: string
}

interface ThemeContextValue {
  theme: "light" | "dark"
  toggle: () => void
  businessTheme: BusinessTheme | null
  applyPrimaryColor: (hex: string) => void
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggle: () => {},
  businessTheme: null,
  applyPrimaryColor: () => {},
})

export function useTheme() {
  return useContext(ThemeContext)
}

function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
    else if (max === g) h = ((b - r) / d + 2) / 6
    else h = ((r - g) / d + 4) / 6
  }

  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)]
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100
  l /= 100
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, "0")
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

function generateColorScale(hex: string) {
  const [h, s] = hexToHsl(hex)
  return {
    primary: hex,
    primaryLight: hslToHex(h, Math.min(s + 10, 100), Math.min(60, 80)),
    primaryDark: hslToHex(h, Math.min(s + 5, 100), Math.max(30, 50)),
    primaryBg: hslToHex(h, Math.min(s + 20, 100), 95),
  }
}

function applyColorVars(hex: string) {
  const root = document.documentElement
  const colors = generateColorScale(hex)
  root.style.setProperty("--primary", colors.primary)
  root.style.setProperty("--primary-light", colors.primaryLight)
  root.style.setProperty("--primary-dark", colors.primaryDark)
  root.style.setProperty("--primary-bg", colors.primaryBg)
  root.style.setProperty("--color-primary", colors.primary)
  root.style.setProperty("--color-primary-light", colors.primaryLight)
  root.style.setProperty("--color-primary-dark", colors.primaryDark)
  root.style.setProperty("--color-primary-bg", colors.primaryBg)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark")
  const [businessTheme, setBusinessTheme] = useState<BusinessTheme | null>(null)

  useEffect(() => {
    const stored = localStorage.getItem("kswms_theme") as Theme | null
    if (stored) {
      setTheme(stored)
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (theme === "dark") {
      root.classList.add("dark")
    } else {
      root.classList.remove("dark")
    }
    localStorage.setItem("kswms_theme", theme)
  }, [theme])

  useEffect(() => {
    fetch("/api/admin/business")
      .then((r) => r.json())
      .then((d) => {
        if (d.data) {
          setBusinessTheme({
            primaryColor: d.data.primaryColor,
            logo: d.data.logo,
            name: d.data.name,
          })
          if (d.data.primaryColor && d.data.primaryColor !== "#6366f1") {
            applyColorVars(d.data.primaryColor)
          }
        }
      })
      .catch(() => {})
  }, [])

  const applyPrimaryColor = useCallback((hex: string) => {
    applyColorVars(hex)
    setBusinessTheme((prev) => (prev ? { ...prev, primaryColor: hex } : prev))
  }, [])

  function toggle() {
    setTheme((t) => (t === "dark" ? "light" : "dark"))
  }

  return (
    <ThemeContext.Provider value={{ theme, toggle, businessTheme, applyPrimaryColor }}>
      {children}
    </ThemeContext.Provider>
  )
}
