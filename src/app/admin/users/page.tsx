"use client"

import { useEffect, useState, type FormEvent } from "react"
import {
  Users, Plus, Shield, X, Check, Pencil, Settings2, AlertTriangle, UserCheck,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { getPermissions } from "@/lib/permissions"

interface StaffInfo {
  id: string
  employeeId: string
  name: string
  role: string | null
}

interface TeamUser {
  id: string
  name: string
  email: string
  role: string
  permissions: Record<string, boolean> | null
  staffId: string | null
  staff: StaffInfo | null
}

interface PermissionMap {
  [key: string]: boolean
}

interface ServiceOption {
  id: string
  name: string
}

const roleBadge: Record<string, { label: string; color: string }> = {
  admin: { label: "Admin", color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" },
  manager: { label: "Manager", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  analytics: { label: "Analytics", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" },
  cashier: { label: "Cashier", color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
}

const roleOptions = [
  { value: "manager", label: "Manager" },
  { value: "analytics", label: "Analytics" },
  { value: "cashier", label: "Cashier" },
]

const ALL_PERMISSIONS: { key: string; label: string }[] = [
  { key: "canManageBusiness", label: "Manage Business" },
  { key: "canManageStaff", label: "Manage Staff" },
  { key: "canManageServices", label: "Manage Services" },
  { key: "canManageBookings", label: "Manage Bookings" },
  { key: "canViewAnalytics", label: "View Analytics" },
  { key: "canAccessPos", label: "Access POS" },
  { key: "canManageUsers", label: "Manage Users" },
  { key: "canViewAttendance", label: "View Attendance" },
]

const PERMISSION_KEYS = ALL_PERMISSIONS.map((p) => p.key)

export default function UsersPage() {
  const [teamUsers, setTeamUsers] = useState<TeamUser[]>([])
  const [loading, setLoading] = useState(true)
  const [currentUserRole, setCurrentUserRole] = useState<string>("")
  const [error, setError] = useState("")
  const [services, setServices] = useState<ServiceOption[]>([])

  // Add user form
  const [showAddUser, setShowAddUser] = useState(false)
  const [newUserName, setNewUserName] = useState("")
  const [newUserEmail, setNewUserEmail] = useState("")
  const [newUserPassword, setNewUserPassword] = useState("")
  const [newUserRole, setNewUserRole] = useState("manager")
  const [newUserPin, setNewUserPin] = useState("")
  const [newUserIsStaff, setNewUserIsStaff] = useState(false)
  const [newUserStaffRole, setNewUserStaffRole] = useState("")
  const [newUserStaffPhone, setNewUserStaffPhone] = useState("")
  const [newUserStaffServices, setNewUserStaffServices] = useState<string[]>([])
  const [creatingUser, setCreatingUser] = useState(false)
  const [createError, setCreateError] = useState("")

  // Edit user modal
  const [editingUser, setEditingUser] = useState<TeamUser | null>(null)
  const [editName, setEditName] = useState("")
  const [editEmail, setEditEmail] = useState("")
  const [editRole, setEditRole] = useState("")
  const [editPin, setEditPin] = useState("")
  const [editStaffId, setEditStaffId] = useState<string | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState("")

  // Privilege modal
  const [privilegeUser, setPrivilegeUser] = useState<TeamUser | null>(null)
  const [privPerms, setPrivPerms] = useState<PermissionMap>({})
  const [savingPriv, setSavingPriv] = useState(false)
  const [privError, setPrivError] = useState("")

  const isAdmin = currentUserRole === "admin"

  useEffect(() => {
    const stored = sessionStorage.getItem("kswms_current_user")
    if (stored) {
      const u = JSON.parse(stored)
      setCurrentUserRole(u.role)
    }
  }, [])

  async function fetchUsers() {
    try {
      const res = await fetch("/api/admin/users")
      const json = await res.json()
      if (json.data) setTeamUsers(json.data)
    } catch {
      setError("Failed to load users")
    } finally {
      setLoading(false)
    }
  }

  async function fetchServices() {
    try {
      const res = await fetch("/api/admin/services")
      const json = await res.json()
      setServices((json.data || []).filter((s: { isActive: boolean }) => s.isActive))
    } catch {}
  }

  useEffect(() => { fetchUsers(); fetchServices() }, [])

  // Create user
  async function handleCreateUser(e: FormEvent) {
    e.preventDefault()
    setCreateError("")
    setCreatingUser(true)
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUserName,
          email: newUserEmail,
          password: newUserPassword,
          role: newUserRole,
          pin: newUserPin || undefined,
          isStaff: newUserIsStaff,
          staffRole: newUserIsStaff ? newUserStaffRole || undefined : undefined,
          staffPhone: newUserIsStaff ? newUserStaffPhone || undefined : undefined,
          serviceIds: newUserIsStaff && newUserStaffServices.length > 0 ? newUserStaffServices : undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setCreateError(json.error || "Failed to create user")
        return
      }
      setTeamUsers((prev) => [...prev, json.data])
      setNewUserName("")
      setNewUserEmail("")
      setNewUserPassword("")
      setNewUserRole("manager")
      setNewUserPin("")
      setNewUserIsStaff(false)
      setNewUserStaffRole("")
      setNewUserStaffPhone("")
      setNewUserStaffServices([])
      setShowAddUser(false)
    } catch {
      setCreateError("Something went wrong")
    } finally {
      setCreatingUser(false)
    }
  }

  // Update user
  function openEdit(user: TeamUser) {
    setEditingUser(user)
    setEditName(user.name)
    setEditEmail(user.email)
    setEditRole(user.role)
    setEditPin("")
    setEditStaffId(user.staffId)
    setEditError("")
  }

  async function handleEditUser(e: FormEvent) {
    e.preventDefault()
    if (!editingUser) return
    setSavingEdit(true)
    setEditError("")
    try {
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          email: editEmail,
          role: editRole,
          pin: editPin || undefined,
          staffId: editStaffId,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setEditError(json.error || "Failed to update")
        return
      }
      setTeamUsers((prev) => prev.map((u) => (u.id === editingUser.id ? { ...u, ...json.data } : u)))
      setEditingUser(null)
    } catch {
      setEditError("Something went wrong")
    } finally {
      setSavingEdit(false)
    }
  }

  // Privilege management
  function openPrivilege(user: TeamUser) {
    const base = getPermissions(user.role, null) as unknown as PermissionMap
    const merged: PermissionMap = {}
    for (const key of PERMISSION_KEYS) {
      merged[key] = user.permissions?.[key] ?? base[key]
    }
    setPrivPerms(merged)
    setPrivilegeUser(user)
    setPrivError("")
  }

  function togglePriv(key: string) {
    setPrivPerms((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  function resetPrivToRole() {
    if (!privilegeUser) return
    const base = getPermissions(privilegeUser.role, null) as unknown as PermissionMap
    const reset: PermissionMap = {}
    for (const key of PERMISSION_KEYS) {
      reset[key] = base[key]
    }
    setPrivPerms(reset)
  }

  async function handleSavePrivilege() {
    if (!privilegeUser) return
    setSavingPriv(true)
    setPrivError("")
    try {
      const res = await fetch(`/api/admin/users/${privilegeUser.id}/permissions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissions: privPerms }),
      })
      const json = await res.json()
      if (!res.ok) {
        setPrivError(json.error || "Failed to save")
        return
      }
      setTeamUsers((prev) => prev.map((u) => (u.id === privilegeUser.id ? { ...u, permissions: privPerms } : u)))
      setPrivilegeUser(null)
    } catch {
      setPrivError("Something went wrong")
    } finally {
      setSavingPriv(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-bg">
            <Users className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-primary-text">User Management</h1>
            <p className="text-sm text-secondary-text">Manage team members, roles, and permissions</p>
          </div>
        </div>
        <button
          onClick={() => setShowAddUser(!showAddUser)}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Add User
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-lg bg-danger-bg px-4 py-3 text-sm text-danger">
          <AlertTriangle className="h-4 w-4" />
          {error}
        </div>
      )}

      {/* Add User Form */}
      {showAddUser && (
        <form onSubmit={handleCreateUser} className="mb-8 rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 text-sm font-semibold text-primary-text">Add New User</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Name</label>
              <input
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                required
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Email</label>
              <input
                type="email"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                required
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Password</label>
              <input
                type="password"
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">PIN (optional, for quick login)</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newUserPin}
                onChange={(e) => setNewUserPin(e.target.value.replace(/\D/g, ""))}
                placeholder="4-6 digit PIN"
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary-text mb-1">Role</label>
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value)}
                className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
              >
                {roleOptions.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 border-t border-border pt-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newUserIsStaff}
                onChange={(e) => setNewUserIsStaff(e.target.checked)}
                className="rounded border-border"
              />
              <UserCheck className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-primary-text">Also create as Staff (service provider)</span>
            </label>
            {newUserIsStaff && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Staff Role / Title</label>
                  <input
                    value={newUserStaffRole}
                    onChange={(e) => setNewUserStaffRole(e.target.value)}
                    placeholder="e.g. Stylist, Esthetician"
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-secondary-text mb-1">Phone</label>
                  <input
                    value={newUserStaffPhone}
                    onChange={(e) => setNewUserStaffPhone(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-secondary-text mb-1">Services</label>
                  <div className="flex flex-wrap gap-2">
                    {services.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setNewUserStaffServices((prev) =>
                            prev.includes(s.id) ? prev.filter((id) => id !== s.id) : [...prev, s.id],
                          )
                        }}
                        className={cn(
                          "rounded-lg border px-3 py-1.5 text-xs font-medium transition-all",
                          newUserStaffServices.includes(s.id)
                            ? "border-primary bg-primary-bg text-primary"
                            : "border-border text-secondary-text hover:bg-card-hover",
                        )}
                      >
                        {s.name}
                      </button>
                    ))}
                    {services.length === 0 && (
                      <p className="text-xs text-muted-text">No services available</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {createError && <p className="mt-3 text-xs text-danger">{createError}</p>}
          <div className="mt-4 flex items-center gap-2">
            <button
              type="submit"
              disabled={creatingUser}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {creatingUser ? "Creating..." : "Create User"}
            </button>
            <button type="button" onClick={() => setShowAddUser(false)} className="text-xs text-secondary-text hover:text-primary-text">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Users List */}
      <div className="space-y-3">
        {teamUsers.map((u) => {
          const badge = roleBadge[u.role] || { label: u.role, color: "bg-page text-secondary-text" }
          return (
            <div key={u.id} className="flex items-center justify-between rounded-xl border border-border bg-card px-6 py-4">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-bg text-sm font-bold text-primary">
                  {u.name.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-primary-text">{u.name}</p>
                    <span className={cn("rounded px-2 py-0.5 text-[10px] font-medium uppercase", badge.color)}>
                      {badge.label}
                    </span>
                    {u.staff && (
                      <span className="rounded bg-info/10 px-2 py-0.5 text-[10px] font-medium text-info">
                        {u.staff.employeeId} · {u.staff.role || "Staff"}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-secondary-text">{u.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => openEdit(u)}
                  className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs text-secondary-text hover:bg-card-hover hover:text-primary-text"
                >
                  <Pencil className="h-3 w-3" />
                  Update
                </button>
                {isAdmin && (
                  <button
                    onClick={() => openPrivilege(u)}
                    className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs text-secondary-text hover:bg-card-hover hover:text-primary-text"
                  >
                    <Settings2 className="h-3 w-3" />
                    Privileges
                  </button>
                )}
              </div>
            </div>
          )
        })}
        {teamUsers.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-12 text-center">
            <Shield className="mx-auto mb-3 h-8 w-8 text-muted-text" />
            <p className="text-sm text-muted-text">No users yet. Add your first team member.</p>
          </div>
        )}
      </div>

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-overlay p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-primary-text">Update User</h3>
              <button onClick={() => setEditingUser(null)} className="text-muted-text hover:text-primary-text">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleEditUser} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Name</label>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Email</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  required
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Role</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                >
                  {Object.entries(roleBadge).map(([value, r]) => (
                    <option key={value} value={value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Set new PIN (leave blank to keep current)</label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={editPin}
                  onChange={(e) => setEditPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="4-6 digit PIN"
                  className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-primary-text focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-secondary-text mb-1">Staff Link</label>
                {editingUser.staff ? (
                  <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/5 px-3 py-2">
                    <UserCheck className="h-4 w-4 text-success" />
                    <span className="text-sm text-primary-text">
                      {editingUser.staff.employeeId} — {editingUser.staff.name}
                      {editingUser.staff.role && <span className="text-secondary-text"> ({editingUser.staff.role})</span>}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-muted-text">Not linked to a staff record</p>
                )}
              </div>
              {editError && <p className="text-xs text-danger">{editError}</p>}
              <div className="flex items-center gap-2 justify-end">
                <button type="button" onClick={() => setEditingUser(null)} className="text-xs text-secondary-text hover:text-primary-text">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Privilege Modal */}
      {privilegeUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-border bg-overlay p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-primary-text">Custom Privileges</h3>
                <p className="text-xs text-secondary-text mt-0.5">
                  Override default permissions for <strong className="text-primary-text">{privilegeUser.name}</strong>
                </p>
              </div>
              <button onClick={() => setPrivilegeUser(null)} className="text-muted-text hover:text-primary-text">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {ALL_PERMISSIONS.map((p) => (
                <label
                  key={p.key}
                  className="flex items-center justify-between rounded-lg border border-border bg-page px-4 py-3 cursor-pointer hover:bg-card-hover transition-colors"
                >
                  <span className="text-sm text-primary-text">{p.label}</span>
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={!!privPerms[p.key]}
                      onChange={() => togglePriv(p.key)}
                      className="sr-only"
                    />
                    <div className={cn(
                      "h-5 w-9 rounded-full transition-colors",
                      privPerms[p.key] ? "bg-primary" : "bg-border-light",
                    )}>
                      <div className={cn(
                        "h-4 w-4 rounded-full bg-white shadow transition-transform mt-0.5",
                        privPerms[p.key] ? "translate-x-4.5 ml-0.5" : "translate-x-0.5",
                      )} />
                    </div>
                  </div>
                </label>
              ))}
            </div>

            {privError && <p className="mt-3 text-xs text-danger">{privError}</p>}

            <div className="mt-4 flex items-center justify-between">
              <button
                onClick={resetPrivToRole}
                className="text-xs text-secondary-text hover:text-primary-text"
              >
                Reset to role defaults
              </button>
              <div className="flex items-center gap-2">
                <button onClick={() => setPrivilegeUser(null)} className="text-xs text-secondary-text hover:text-primary-text">
                  Cancel
                </button>
                <button
                  onClick={handleSavePrivilege}
                  disabled={savingPriv}
                  className="flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {savingPriv ? (
                    <><span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" /> Saving...</>
                  ) : (
                    <><Check className="h-3 w-3" /> Save Privileges</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
