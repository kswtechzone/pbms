"use client"

import { useEffect, useState } from "react"
import { Shield, Mail, Calendar, User } from "lucide-react"

interface Profile {
  id: string
  name: string
  email: string
  role: string
  createdAt: string
}

export default function SuperAdminProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch("/api/superadmin/profile")
        const json = await res.json()
        if (json.data) setProfile(json.data)
      } catch {
        console.error("Failed to fetch profile")
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [])

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-0px)] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="p-8 text-center text-secondary-text">
        Failed to load profile.
      </div>
    )
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-primary-text">Profile</h1>
        <p className="text-sm text-secondary-text">Your superadmin account details</p>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-bg">
              <User className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-primary-text">{profile.name}</h2>
              <p className="text-xs text-secondary-text">{profile.email}</p>
            </div>
          </div>
          <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-medium text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">
            Superadmin
          </span>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-page p-3">
            <Mail className="h-4 w-4 text-muted-text" />
            <div>
              <p className="text-xs text-secondary-text">Email</p>
              <p className="text-sm font-medium text-primary-text">{profile.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-border bg-page p-3">
            <Shield className="h-4 w-4 text-muted-text" />
            <div>
              <p className="text-xs text-secondary-text">Role</p>
              <p className="text-sm font-medium text-primary-text">Superadmin</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-lg border border-border bg-page p-3">
            <Calendar className="h-4 w-4 text-muted-text" />
            <div>
              <p className="text-xs text-secondary-text">Member Since</p>
              <p className="text-sm font-medium text-primary-text">
                {new Date(profile.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
