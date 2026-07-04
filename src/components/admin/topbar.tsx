"use client"

import { usePathname, useRouter } from "next/navigation"
import { useState, useEffect, useCallback } from "react"
import { Shield, ChevronDown, Sun, Moon, Lock, LogOut, UserIcon, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useTheme } from "@/components/admin/theme-provider"

interface UserInfo {
  id: string
  name: string
  email: string
  role: string
}

const roleBadge: Record<string, { label: string; color: string }> = {
  admin: { label: "Admin", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
  manager: { label: "Manager", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  analytics: { label: "Analytics", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  cashier: { label: "Cashier", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
}

const pageTitles: Record<string, string> = {
  "/admin/dashboard": "Dashboard",
  "/admin/services": "Services",
  "/admin/gallery": "Gallery",
  "/admin/staff": "Staff",
  "/admin/bookings": "Bookings",
  "/admin/pos": "POS",
  "/admin/profile": "Profile",
  "/admin/attendance": "Attendance",
  "/admin/users": "Users",
}

export function TopBar() {
  const pathname = usePathname()
  const router = useRouter()
  const { theme, toggle } = useTheme()
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null)
  const [users, setUsers] = useState<UserInfo[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [pinTarget, setPinTarget] = useState<UserInfo | null>(null)
  const [pinValue, setPinValue] = useState("")
  const [pinError, setPinError] = useState("")
  const [pinLoading, setPinLoading] = useState(false)
  const [loading, setLoading] = useState(true)

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/users")
      const json = await res.json()
      if (json.data) setUsers(json.data)
    } catch {}
  }, [])

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/me")
      const json = await res.json()
      if (json.user) {
        const stored = sessionStorage.getItem("kswms_current_user")
        if (stored) {
          setCurrentUser(JSON.parse(stored))
        } else {
          router.replace("/admin/select-user")
          return
        }
      } else {
        router.replace("/admin/login")
        return
      }
    } catch {
      router.replace("/admin/login")
      return
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    loadSession()
    fetchUsers()
  }, [loadSession, fetchUsers])

  function openModal() {
    setModalOpen(true)
    setPinTarget(null)
    setPinValue("")
    setPinError("")
  }

  async function handleSignOutUser() {
    sessionStorage.removeItem("kswms_current_user")
    setCurrentUser(null)
    setPinTarget(null)
    setPinValue("")
    setPinError("")
    await fetch("/api/admin/logout", { method: "POST" })
    window.location.href = "/admin/login"
  }

  function handleUserClick(user: UserInfo) {
    if (user.id === currentUser?.id) return
    setPinTarget(user)
    setPinValue("")
    setPinError("")
  }

  async function handlePinSubmit() {
    if (!pinTarget) return
    setPinLoading(true)
    setPinError("")
    try {
      const res = await fetch("/api/admin/switch-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: pinTarget.id, pin: pinValue }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPinError(data.error || "Invalid PIN")
        return
      }
      setCurrentUser(data.user)
      sessionStorage.setItem("kswms_current_user", JSON.stringify(data.user))
      setModalOpen(false)
      setPinTarget(null)
      router.refresh()
    } catch {
      setPinError("Something went wrong")
    } finally {
      setPinLoading(false)
    }
  }

  const pageTitle = Object.entries(pageTitles).find(([path]) => pathname.startsWith(path))?.[1] || ""

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-page">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-sidebar px-6">
        <div>
          <h2 className="text-sm font-semibold text-primary-text">{pageTitle}</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            className="rounded-lg p-2 text-secondary-text hover:bg-sidebar-hover hover:text-primary-text transition-colors"
            title="Toggle theme"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {currentUser && (
            <button
              onClick={openModal}
              className="flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs transition-colors hover:bg-sidebar-hover"
            >
              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-bg">
                <Shield className="h-2.5 w-2.5 text-primary" />
              </div>
              <span className="text-sm font-medium text-primary-text">{currentUser.name}</span>
              <span className={cn("rounded px-1 py-0.5 text-[9px] font-medium uppercase leading-none", roleBadge[currentUser.role]?.color)}>
                {roleBadge[currentUser.role]?.label || currentUser.role}
              </span>
              <ChevronDown className="h-3 w-3 text-muted-text" />
            </button>
          )}
        </div>
      </header>

      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-primary-text">
                {currentUser ? "Switch User" : "Select a User"}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-muted-text hover:text-primary-text">
                <X className="h-4 w-4" />
              </button>
            </div>

            {pinTarget ? (
              /* PIN input view */
              <div className="text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-bg">
                  <Lock className="h-5 w-5 text-primary" />
                </div>
                <p className="mb-1 text-sm font-medium text-primary-text">{pinTarget.name}</p>
                <p className="mb-4 text-xs text-secondary-text">Enter PIN to sign in</p>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinValue}
                  onChange={(e) => setPinValue(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter PIN"
                  autoFocus
                  className="w-full rounded-lg border border-border bg-input px-4 py-2.5 text-center text-lg tracking-widest text-primary-text placeholder:text-muted-text focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  onKeyDown={(e) => e.key === "Enter" && handlePinSubmit()}
                />
                {pinError && (
                  <p className="mt-2 text-sm text-red-500">{pinError}</p>
                )}
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => { setPinTarget(null); setPinError("") }}
                    className="flex-1 rounded-lg border border-border px-4 py-2 text-sm text-secondary-text hover:bg-sidebar-hover transition-colors"
                  >
                    Back
                  </button>
                  <button
                    onClick={handlePinSubmit}
                    disabled={pinLoading || pinValue.length === 0}
                    className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50"
                  >
                    {pinLoading ? "Verifying..." : "Sign In"}
                  </button>
                </div>
              </div>
            ) : (
              /* User list view */
              <>
                {currentUser && (
                  <div className="mb-3 flex items-center justify-between rounded-lg border border-border bg-page px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-bg">
                        <UserIcon className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-primary-text">{currentUser.name}</p>
                        <span className={cn("inline-block rounded px-1.5 py-0.5 text-[9px] font-medium uppercase", roleBadge[currentUser.role]?.color)}>
                          {roleBadge[currentUser.role]?.label || currentUser.role}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={handleSignOutUser}
                      className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs text-danger transition-colors hover:bg-danger-bg"
                    >
                      <LogOut className="h-3 w-3" />
                      Sign Out
                    </button>
                  </div>
                )}
                {!currentUser && (
                  <p className="mb-3 text-xs text-secondary-text text-center">Choose a user to sign in</p>
                )}
                <div className="space-y-1 max-h-64 overflow-y-auto">
                  {users.map((user) => {
                    const isActive = user.id === currentUser?.id
                    return (
                      <button
                        key={user.id}
                        onClick={() => handleUserClick(user)}
                        disabled={switching || isActive}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs transition-all",
                          isActive
                            ? "bg-primary-bg cursor-default"
                            : "hover:bg-sidebar-hover hover:shadow-sm hover:-translate-y-px cursor-pointer",
                        )}
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-bg">
                          <Shield className="h-3.5 w-3.5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-primary-text truncate">{user.name}</p>
                          <span className={cn("inline-block rounded px-1.5 py-0.5 text-[9px] font-medium uppercase", roleBadge[user.role]?.color)}>
                            {roleBadge[user.role]?.label || user.role}
                          </span>
                        </div>
                        {isActive && (
                          <span className="shrink-0 text-[9px] text-primary font-medium">Active</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
