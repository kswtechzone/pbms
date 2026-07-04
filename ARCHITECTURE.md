# KSWMS Architecture

## Overview

KSWMS is a **multi-tenant salon/parlor management SaaS platform** built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, and PostgreSQL (Prisma ORM v7).

It provides two portals:
- **Admin Portal** (`/admin/*`) — per-business salon operations (POS, bookings, staff, attendance, inventory)
- **Superadmin Portal** (`/superadmin/*`) — SaaS-level management across all businesses

Plus a **public embed widget** (`/embed`) for online booking.

---

## Directory Structure

```
src/
  app/                        # Next.js App Router (routes = pages + API)
    admin/                    #   Business admin pages + sub-layout
    superadmin/               #   SaaS admin pages + sub-layout
    embed/                    #   Public booking widget
    api/                      #   All API routes
      admin/                  #     Session-authenticated business APIs
      superadmin/             #     Session-authenticated superadmin APIs
      v1/public/              #     Public APIs (business resolved via headers)
      embed/                  #     Embed widget APIs
  components/                 # Shared UI components
    admin/                    #   Admin sidebar, topbar, theme-provider
    superadmin/               #   Superadmin sidebar
  lib/                        # Shared business logic
    auth.ts                   #   JWT helpers (sign/verify), bcrypt
    prisma.ts                 #   Prisma client singleton
    permissions.ts            #   Role-based permission definitions
    business.ts               #   Business lookup/resolution
    api-key.ts                #   API key generation/validation
    utils.ts                  #   cn(), formatCurrency(), formatDate(), etc.
  proxy.ts                    #   Route protection (cookie-based auth)
prisma/
  schema.prisma               # Database schema (11 models)
  seed.ts                     # Demo seed data
```

---

## Multi-Tenancy

Tenancy is **row-level** — every entity is scoped to a `businessId` foreign key.

| Entity       | Scoping Column |
|-------------|----------------|
| User        | `businessId`   |
| Service     | `businessId`   |
| Staff       | `businessId`   |
| Booking     | `businessId`   |
| Customer    | `businessId`   |
| InventoryItem | `businessId` |
| Attendance  | `businessId`   |
| TimeSlot    | `businessId`   |

Business resolution depends on the API layer:
- **Admin APIs** — extracted from the JWT session (`kswms_token` cookie payload)
- **Superadmin APIs** — global scope; no business filtering
- **Public APIs** (`/api/v1/public/*`) — resolved via `X-Business-ID` or `X-API-Key` header
- **Embed API** (`/api/embed/*`) — accepts `businessId` in the request body

---

## API Layers

| Layer | Auth | Business Scope | Cookie |
|-------|------|----------------|--------|
| `/api/admin/*` | JWT session | From JWT payload | `kswms_token` |
| `/api/superadmin/*` | JWT session | Global | `kswms_sa_token` |
| `/api/v1/public/*` | API key / header | From header | None |
| `/api/embed/*` | None | From body | None |

---

## Authentication Flow

### Admin
1. Login at `/admin/login` → `POST /api/admin/login` → sets `kswms_token` cookie (JWT with `{ userId, businessId, role, permissions? }`)
2. Redirect to `/admin/select-user` → user picks a staff account, enters PIN → `POST /api/admin/switch-user` → new `kswms_token` issued with switched identity
3. Redirect to `/admin/dashboard`

### Superadmin
1. Login at `/superadmin/login` → `POST /api/superadmin/login` → sets `kswms_sa_token` cookie (JWT with `{ id, email, type: "superadmin" }`)
2. Redirect to `/superadmin/dashboard`

### Route Protection (`src/proxy.ts`)
- Not Next.js middleware — it is a custom proxy export
- Intercepts `/admin/*` (except `/admin/login`) — validates `kswms_token`, redirects to login if invalid
- Intercepts `/superadmin/*` (except `/superadmin/login`) — validates `kswms_sa_token`, redirects to login if invalid

---

## Database Schema (Prisma)

11 models in `prisma/schema.prisma`:

- **Business** — tenant root entity (name, slug, apiKey)
- **SuperAdmin** — SaaS-level admin (email, password hash)
- **User** — business-scoped user (email, password, role, optional pin & permissions JSON)
- **Service** — salon service (name, price, durationMinutes, category)
- **Staff** — employee (name, role, schedule JSON, isActive)
- **StaffService** — M2M join: which staff can perform which services
- **Booking** — appointment (serviceId, staffId, appointmentTime, status, paymentStatus, source)
- **Customer** — customer profile (name, email, phone, totalVisits)
- **InventoryItem** — product stock (name, quantity, unitPrice, lowStockThreshold)
- **Attendance** — time tracking (checkIn, checkOut, lunchStart, lunchEnd)
- **TimeSlot** — availability slots (date, startTime, endTime, isBooked)

---

## Permissions System

Defined in `src/lib/permissions.ts`. Four roles with granular boolean flags:

| Permission | admin | manager | analytics | cashier |
|-----------|-------|---------|-----------|---------|
| canManageBusiness | ✓ | ✗ | ✗ | ✗ |
| canManageStaff | ✓ | ✓ | ✗ | ✗ |
| canManageServices | ✓ | ✓ | ✗ | ✗ |
| canManageBookings | ✓ | ✓ | ✗ | ✓ |
| canViewAnalytics | ✓ | ✓ | ✓ | ✗ |
| canAccessPos | ✓ | ✗ | ✗ | ✓ |
| canManageUsers | ✓ | ✗ | ✗ | ✗ |
| canViewAttendance | ✓ | ✓ | ✗ | ✗ |

Custom permissions can override via the `permissions` JSON field on a User.

---

## State Management

- **No global state library** — no Redux, Zustand, or Jotai
- **Local `useState` / `useEffect`** in every page/component
- **React Context** — only for theme (`ThemeContext` with `{ theme, toggle }`)
- **sessionStorage** — for persisting the selected user identity (`kswms_current_user`)
- **localStorage** — for theme preference (`kswms_theme`)
- **Data fetching** — raw `fetch()` calls inside `useEffect` hooks (no React Query / SWR)

---

## Key Conventions

- **All pages are client components** (`"use client"`) — no Server Components or Server Actions
- **API routes** use the `@/lib/*` utilities directly (no service layer abstraction)
- **CSS** — Tailwind v4 with CSS custom properties for light/dark theming
- **Theme** — class-based (`.dark` on `<html>`), manual toggle
- **No testing framework** is configured
- **Stripe** is installed as a dependency but not yet wired into any route

---

## Component Patterns

```
Page:          "use client" → useState/useEffect → fetch() → render
Layout:        "use client" → wraps children in sidebar + topbar
Component:     functional components with Tailwind classes
Utility class: cn() from src/lib/utils.ts (clsx + tailwind-merge)
Icons:         lucide-react
```

---

## Environment

```
DATABASE_URL="postgresql://user@localhost:5432/kswms_new?schema=public"
JWT_SECRET="kswms-dev-secret-change-in-production"
```
