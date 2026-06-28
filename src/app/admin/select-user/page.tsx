"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Store, Lock, UserIcon } from "lucide-react"
import { cn } from "@/lib/utils"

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

export default function SelectUserPage() {
  const router = useRouter()
  const [users, setUsers] = useState<UserInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [sessionChecked, setSessionChecked] = useState(false)
  const [pinModal, setPinModal] = useState<UserInfo | null>(null)
  const [pinValue, setPinValue] = useState("")
  const [pinError, setPinError] = useState("")
  const [pinLoading, setPinLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    ;(async () => {
      try {
        const meRes = await fetch("/api/admin/me")
        const meJson = await meRes.json()
        if (!meJson.user) {
          router.replace("/admin/login")
          return
        }
        setSessionChecked(true)
        const usersRes = await fetch("/api/admin/users")
        const usersJson = await usersRes.json()
        if (usersJson.data) setUsers(usersJson.data)
      } catch {
        router.replace("/admin/login")
      } finally {
        setLoading(false)
      }
    })()
  }, [router])

  async function handlePinSubmit() {
    if (!pinModal) return
    setPinLoading(true)
    setPinError("")
    setError("")
    try {
      const res = await fetch("/api/admin/switch-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: pinModal.id, pin: pinValue }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPinError(data.error || "Invalid PIN")
        return
      }
      sessionStorage.setItem("kswms_current_user", JSON.stringify(data.user))
      router.replace("/admin/dashboard")
    } catch {
      setPinError("Something went wrong")
    } finally {
      setPinLoading(false)
    }
  }

  if (loading || !sessionChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary-light border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-xl bg-primary/20">
            <Store className="h-8 w-8 text-primary-light" />
          </div>
          <h1 className="text-2xl font-bold text-white">KSWMS</h1>
          <p className="mt-1 text-sm text-white/50">Select your user account and enter your PIN</p>
        </div>

        <div className="space-y-2">
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => {
                setError("")
                setPinModal(user)
                setPinValue("")
                setPinError("")
              }}
              className="flex w-full items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-4 text-left transition-all hover:bg-white/10 hover:border-white/20"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/20">
                <UserIcon className="h-5 w-5 text-primary-light" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                <p className="text-xs text-white/40 truncate">{user.email}</p>
              </div>
              <span className={cn("shrink-0 rounded px-2 py-1 text-[10px] font-semibold uppercase", roleBadge[user.role]?.color)}>
                {roleBadge[user.role]?.label || user.role}
              </span>
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 rounded-lg bg-red-500/10 border border-red-500/20 px-4 py-2.5 text-sm text-red-400 text-center">
            {error}
          </div>
        )}

        <div className="mt-6 text-center">
          <button
            onClick={() => {
              fetch("/api/admin/logout", { method: "POST" }).then(() => router.replace("/admin/login"))
            }}
            className="text-xs text-white/30 hover:text-white/50 underline"
          >
            Sign in with a different account
          </button>
        </div>
      </div>

      {pinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-800 p-6 shadow-2xl border border-white/10">
            <div className="mb-4 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/20">
                <Lock className="h-5 w-5 text-primary-light" />
              </div>
              <h3 className="text-lg font-semibold text-white">Enter PIN</h3>
              <p className="mt-1 text-sm text-white/50">{pinModal.name}</p>
            </div>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinValue}
              onChange={(e) => setPinValue(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter PIN"
              autoFocus
              className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-center text-lg tracking-widest text-white placeholder:text-white/30 focus:border-primary-light focus:outline-none focus:ring-1 focus:ring-primary-light"
              onKeyDown={(e) => e.key === "Enter" && handlePinSubmit()}
            />
            {pinError && (
              <p className="mt-2 text-center text-sm text-red-400">{pinError}</p>
            )}
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setPinModal(null)}
                className="flex-1 rounded-lg border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handlePinSubmit}
                disabled={pinLoading || pinValue.length === 0}
                className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50"
              >
                {pinLoading ? "Verifying..." : "Login"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
