export type Role = "admin" | "manager" | "analytics" | "cashier"

export interface Permission {
  canManageBusiness: boolean
  canManageStaff: boolean
  canManageServices: boolean
  canManageBookings: boolean
  canViewAnalytics: boolean
  canAccessPos: boolean
  canManageUsers: boolean
  canViewAttendance: boolean
  canManageRegisters: boolean
  canManageOutlets: boolean
}

const permissions: Record<Role, Permission> = {
  admin: {
    canManageBusiness: true,
    canManageStaff: true,
    canManageServices: true,
    canManageBookings: true,
    canViewAnalytics: true,
    canAccessPos: true,
    canManageUsers: true,
    canViewAttendance: true,
    canManageRegisters: true,
    canManageOutlets: true,
  },
  manager: {
    canManageBusiness: false,
    canManageStaff: true,
    canManageServices: true,
    canManageBookings: true,
    canViewAnalytics: true,
    canAccessPos: true,
    canManageUsers: false,
    canViewAttendance: true,
    canManageRegisters: true,
    canManageOutlets: false,
  },
  analytics: {
    canManageBusiness: false,
    canManageStaff: false,
    canManageServices: false,
    canManageBookings: false,
    canViewAnalytics: true,
    canAccessPos: false,
    canManageUsers: false,
    canViewAttendance: false,
    canManageRegisters: false,
    canManageOutlets: false,
  },
  cashier: {
    canManageBusiness: false,
    canManageStaff: false,
    canManageServices: false,
    canManageBookings: true,
    canViewAnalytics: false,
    canAccessPos: true,
    canManageUsers: false,
    canViewAttendance: false,
    canManageRegisters: false,
    canManageOutlets: false,
  },
}

export function getPermissions(role: string, customPermissions?: Record<string, boolean> | null): Permission {
  const base = { ...(permissions[role as Role] || permissions.admin) }
  if (customPermissions) {
    for (const key of Object.keys(base)) {
      if (typeof customPermissions[key] === "boolean") {
        (base as Record<string, boolean>)[key] = customPermissions[key]
      }
    }
  }
  return base
}
