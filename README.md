# KSWMS — Salon & Parlor Management System

Multi-tenant SaaS platform for managing salon/parlor operations: bookings, POS, staff, inventory, and analytics.

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript
- **UI:** React 19, Tailwind CSS v4
- **Database:** PostgreSQL + Prisma 7 ORM
- **Auth:** JWT (cookie-based)
- **Real-time:** Server-Sent Events (SSE)

## Features

### Admin Portal (`/admin`)
- **Dashboard** — bookings today, revenue, staff attendance, low-stock alerts
- **POS** — register-locked checkout with service/product sales, coupon discounts, payment methods
- **Parked Bills** — hold invoices and claim them from any register at the same outlet (real-time sync via SSE)
- **Bookings** — calendar view, status management, payment tracking
- **Outlets** — multi-location management
- **Registers** — shift open/close with opening float, session tracking
- **Staff** — profiles, schedules, service assignments, attendance (check-in/out, lunch breaks)
- **Inventory** — product lines, stock levels, low-stock alerts, stock adjustment
- **Customers** — profiles with visit history
- **Coupons** — percentage/fixed discounts, usage limits, expiry dates
- **Gallery** — image portfolio with categories
- **Analytics** — revenue charts, service popularity, staff performance

### Superadmin Portal (`/superadmin`)
- Business CRUD, onboarding, status management
- System health monitoring

### Public Embed Widget (`/embed`)
- Online booking widget for embedding in external websites

## Role Hierarchy

| Role | Access |
|------|--------|
| **Admin** | Full access — all settings, users, registers, outlets |
| **Manager** | Staff, services, bookings, POS, registers, attendance, analytics |
| **Analytics** | Read-only analytics dashboard |
| **Cashier** | POS and bookings only |

Permissions are granular and can be customized per-user via the `permissions` JSON field.

## Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL 16+

### Setup

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your DATABASE_URL and JWT_SECRET

# Push schema to database
npx prisma db push

# Seed demo data
npm run prisma:seed

# Start dev server
npm run dev
```

### Default Logins (from seed)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@prisan.com | admin123 |
| Manager | manager@prisan.com | manager123 |
| Cashier | cashier@prisan.com | cashier123 |
| Superadmin | superadmin@kswms.com | superadmin123 |

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Secret for signing JWT tokens |
| `PORT` | No | Server port (default: 3003) |
| `NEXT_PUBLIC_BASE_URL` | No | Public-facing URL |

## Project Structure

```
src/
  app/
    admin/           # Admin portal pages
    superadmin/      # Superadmin portal pages
    embed/           # Public booking widget
    api/
      admin/         # Admin API routes (JWT-authenticated)
      superadmin/    # Superadmin API routes
      v1/public/     # Public APIs (API key auth)
      embed/         # Embed widget APIs
  components/
    admin/           # Admin sidebar, topbar, theme
    superadmin/      # Superadmin sidebar
  lib/
    auth.ts          # JWT sign/verify, bcrypt
    prisma.ts        # Prisma client singleton
    permissions.ts   # Role-based permission definitions
    business.ts      # Business resolution
    utils.ts         # cn(), formatCurrency(), etc.
  proxy.ts           # Route protection (cookie auth)
prisma/
  schema.prisma      # Database schema (14 models)
  seed.ts            # Demo seed data
```

## License

Private — KSW Business
