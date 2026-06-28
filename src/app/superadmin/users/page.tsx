"use client"

import { useEffect, useState } from "react"
import { Mail, Building2, Shield } from "lucide-react"

interface User {
  id: string
  email: string
  name: string
  role: string
  createdAt: string
  business: { id: string; name: string; slug: string }
}

export default function SuperAdminUsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchUsers() {
      try {
        const res = await fetch("/api/superadmin/users")
        setUsers((await res.json()).data || [])
      } catch {
        console.error("Failed to fetch")
      } finally {
        setLoading(false)
      }
    }
    fetchUsers()
  }, [])

  if (loading) {
    return (
      <div className="p-8">
        <div className="mb-8 h-8 w-48 animate-pulse rounded bg-card" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-card" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary-text">Platform Users</h1>
        <p className="text-sm text-secondary-text">All users across all businesses</p>
      </div>

      <div className="space-y-3">
        {users.length === 0 && (
          <p className="text-sm text-muted-text">No users found.</p>
        )}
        {users.map((u) => (
          <div key={u.id} className="flex items-center justify-between rounded-xl border border-border bg-card px-6 py-4">
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-bg text-sm font-semibold text-primary">
                {u.name.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-semibold text-primary-text">{u.name}</p>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="flex items-center gap-1 text-xs text-secondary-text">
                    <Mail className="h-3 w-3" /> {u.email}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-secondary-text">
                    <Building2 className="h-3 w-3" /> {u.business.name}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 rounded bg-primary-bg px-2 py-0.5 text-[10px] font-medium text-primary">
                <Shield className="h-3 w-3" /> {u.role}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
