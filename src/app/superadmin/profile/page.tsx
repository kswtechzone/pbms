"use client"

import { useEffect, useState } from "react"
import { Shield, Mail, Calendar, User, Smartphone } from "lucide-react"
import { cn } from "@/lib/utils"

interface Profile {
  id: string
  name: string
  email: string
  role: string
  createdAt: string
  otpEnabled: boolean
}

const tabs = ["Profile", "Security"] as const
type Tab = (typeof tabs)[number]

export default function SuperAdminProfilePage() {
  const [activeTab, setActiveTab] = useState<Tab>("Profile")
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const [otpEnabled, setOtpEnabled] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState("")
  const [otpError, setOtpError] = useState("")
  const [otpSending, setOtpSending] = useState(false)
  const [otpVerifying, setOtpVerifying] = useState(false)

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await fetch("/api/superadmin/profile")
        const json = await res.json()
        if (json.data) {
          setProfile(json.data)
          setOtpEnabled(json.data.otpEnabled)
        }
      } catch {
        console.error("Failed to fetch profile")
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [])

  async function handleSendOtp() {
    setOtpError("")
    setOtpSending(true)
    try {
      const res = await fetch("/api/superadmin/profile/2fa/send", { method: "POST" })
      const json = await res.json()
      if (!res.ok) {
        setOtpError(json.error || "Failed to send OTP")
        return
      }
      setOtpSent(true)
      setOtpCode("")
    } catch {
      setOtpError("Something went wrong")
    } finally {
      setOtpSending(false)
    }
  }

  async function handleVerifyOtp() {
    setOtpError("")
    setOtpVerifying(true)
    try {
      const action = otpEnabled ? "disable" : "enable"
      const res = await fetch("/api/superadmin/profile/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: otpCode, action }),
      })
      const json = await res.json()
      if (!res.ok) {
        setOtpError(json.error || "Verification failed")
        return
      }
      setOtpEnabled(json.otpEnabled)
      setOtpSent(false)
      setOtpCode("")
    } catch {
      setOtpError("Something went wrong")
    } finally {
      setOtpVerifying(false)
    }
  }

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
        <p className="text-sm text-secondary-text">Manage your account details and security</p>
      </div>

      <div className="mb-6 flex gap-1 border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px",
              activeTab === tab
                ? "border-primary text-primary"
                : "border-transparent text-secondary-text hover:text-primary-text",
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Profile" && (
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
      )}

      {activeTab === "Security" && (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-bg">
              <Smartphone className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-primary-text">Two-Factor Authentication</h2>
              <p className="text-xs text-secondary-text">Add an extra layer of security to your account</p>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-page p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-lg",
                  otpEnabled ? "bg-success-bg" : "bg-muted-bg",
                )}>
                  <Shield className={cn("h-5 w-5", otpEnabled ? "text-success" : "text-muted-text")} />
                </div>
                <div>
                  <p className="text-sm font-medium text-primary-text">Authenticator App (OTP via Email)</p>
                  <p className="text-xs text-secondary-text">
                    {otpEnabled
                      ? "Two-factor authentication is enabled"
                      : "Protect your account with a one-time verification code"
                    }
                  </p>
                </div>
              </div>
              <span className={cn(
                "rounded-full px-3 py-1 text-xs font-medium",
                otpEnabled
                  ? "bg-success-bg text-success"
                  : "bg-muted-bg text-secondary-text",
              )}>
                {otpEnabled ? "Enabled" : "Disabled"}
              </span>
            </div>

            {!otpSent && (
              <div className="mt-4">
                <button
                  onClick={handleSendOtp}
                  disabled={otpSending}
                  className={cn(
                    "rounded-lg px-4 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50",
                    otpEnabled
                      ? "bg-danger hover:opacity-90"
                      : "bg-primary hover:bg-primary-dark",
                  )}
                >
                  {otpSending ? "Sending..." : otpEnabled ? "Disable 2FA" : "Enable 2FA"}
                </button>
              </div>
            )}

            {otpSent && (
              <div className="mt-4 space-y-3">
                <p className="text-xs text-secondary-text">
                  Enter the 6-digit code sent to <strong>{profile.email}</strong>
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000"
                    className="w-32 rounded-lg border border-border bg-input px-3 py-2 text-lg font-mono text-center text-primary-text focus:border-primary focus:outline-none tracking-widest"
                  />
                  <button
                    onClick={handleVerifyOtp}
                    disabled={otpVerifying || otpCode.length !== 6}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-primary-dark disabled:opacity-50"
                  >
                    {otpVerifying ? "Verifying..." : "Verify"}
                  </button>
                  <button
                    onClick={() => setOtpSent(false)}
                    className="text-xs text-secondary-text hover:text-primary-text"
                  >
                    Cancel
                  </button>
                </div>
                {otpError && (
                  <p className="text-xs text-danger">{otpError}</p>
                )}
                <button
                  onClick={handleSendOtp}
                  disabled={otpSending}
                  className="text-xs text-primary hover:text-primary-dark"
                >
                  {otpSending ? "Sending..." : "Resend code"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
