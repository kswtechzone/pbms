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
  schema.prisma               # Database schema (14 models)
  seed.ts                     # Demo seed data
```

---

## Multi-Tenancy

Tenancy is **row-level** — every entity is scoped to a `businessId` foreign key.

| Entity | Scoping Column |
|--------|---------------|
| User | `businessId` |
| Service | `businessId` |
| Staff | `businessId` |
| Booking | `businessId` |
| Customer | `businessId` |
| Product / ProductLine | `businessId` |
| Attendance | `businessId` |
| TimeSlot | `businessId` |
| Outlet | `businessId` |
| Register | `businessId` |
| RegisterSession | `businessId` |
| ParkedBill | `businessId` |
| Coupon | `businessId` |
| GalleryMedia | `businessId` |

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

14 models in `prisma/schema.prisma`:

- **Business** — tenant root entity (name, slug, apiKey, currency, paymentMethods)
- **SuperAdmin** — SaaS-level admin (email, password hash)
- **User** — business-scoped user (email, password, role, optional pin & permissions JSON)
- **Service** — salon service (name, price, durationMinutes, category)
- **Staff** — employee (name, role, schedule JSON, isActive)
- **StaffService** — M2M join: which staff can perform which services
- **Booking** — appointment (serviceId, staffId, appointmentTime, status, paymentStatus, source, registerId, registerSessionId)
- **Customer** — customer profile (name, email, phone, totalVisits)
- **ProductLine** — product category/group
- **Product** — sellable item (name, sku, barcode, costPrice, sellablePrice, quantity, lowStockThreshold)
- **ProductSale** — POS product sale record (registerId, registerSessionId)
- **Attendance** — time tracking (checkIn, checkOut, lunchStart, lunchEnd)
- **TimeSlot** — availability slots (date, startTime, endTime, isBooked)
- **Coupon** — discount codes (percentage/fixed, usage limits, expiry)
- **GalleryMedia** — image portfolio entries
- **Outlet** — business location (name, code, address, phone)
- **Register** — POS terminal (name, status, outletId, currentSessionId)
- **RegisterEntry** — cash ledger entries (sale, return, cash_in, cash_out, opening/closing balance)
- **RegisterSession** — shift lifecycle (openingFloat, closingFloat, expectedCash, actualCash)
- **ParkedBill** — held invoices (shortCode, status, cartItems JSON, claimedByRegisterId)
- **OtpCode** — 2FA verification codes

---

## Outlet / Register / Parked Bill Architecture

### Outlets
Each business can have multiple outlets (locations). Outlets group registers and are the scope for parked bill visibility.

### Registers
Each register belongs to an outlet. Registers track:
- **Status**: `idle` | `active` | `offline` | `maintenance`
- **Current session**: linked to the active `RegisterSession`
- **Entries**: cash ledger per register

### Register Sessions (Shifts)
A session opens when a cashier starts a shift and closes when they end it:
- `openingFloat` — cash in drawer at start
- `closingFloat` — cash counted at end
- `expectedCash` / `actualCash` — reconciliation
- All sales during the shift are linked via `registerSessionId`

### Parked Bills
Bills can be parked (held) and claimed from any register at the same outlet:
1. **Park**: `POST /api/admin/bills` → creates `ParkedBill` with `status: "parked"` and a `shortCode` (e.g. `HOLD-402`)
2. **List parked**: `GET /api/admin/bills/parked?outletId=X` → returns all parked bills for the outlet
3. **Claim**: `POST /api/admin/bills/claim` → atomic SQL `UPDATE ... WHERE status = 'parked' RETURNING` (race-condition safe)
4. **Complete**: claimed bill flows through normal POS checkout
5. **Cancel**: `POST /api/admin/bills/cancel` → sets `status: "cancelled"`

### Real-Time Sync (SSE)
`GET /api/admin/bills/events` streams Server-Sent Events to all connected clients within a business. Events broadcast:
- `bill:parked` — new bill parked
- `bill:claimed` — bill claimed by a register
- `bill:completed` — bill completed after claim
- `bill:cancelled` — bill cancelled

The `broadcastToBusiness()` function from `src/app/api/admin/bills/events/route.ts` is imported and called from the park, claim, cancel, and POS checkout routes.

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
| canAccessPos | ✓ | ✓ | ✗ | ✓ |
| canManageUsers | ✓ | ✗ | ✗ | ✗ |
| canViewAttendance | ✓ | ✓ | ✗ | ✗ |
| canManageRegisters | ✓ | ✓ | ✗ | ✗ |
| canManageOutlets | ✓ | ✗ | ✗ | ✗ |

Custom permissions can override via the `permissions` JSON field on a User.

---

## State Management

- **No global state library** — no Redux, Zustand, or Jotai
- **Local `useState` / `useEffect`** in every page/component
- **React Context** — only for theme (`ThemeContext` with `{ theme, toggle }`)
- **sessionStorage** — for persisting selected user identity (`kswms_current_user`) and register selection (`kswms_register_id`)
- **localStorage** — for theme preference (`kswms_theme`)
- **Data fetching** — raw `fetch()` calls inside `useEffect` hooks (no React Query / SWR)
- **Hydration safety** — `useSyncExternalStore` used for reads that differ between server/client (e.g. `sessionStorage`)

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
