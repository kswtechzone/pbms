<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Codebase Conventions

## Tech Stack
- Next.js 16 App Router (NOT NestJS, NOT Pages Router)
- React 19, TypeScript, Tailwind CSS v4
- PostgreSQL + Prisma 7 ORM (schema at `prisma/schema.prisma`)
- JWT auth via cookies (`kswms_token`, `kswms_sa_token`)

## Key Patterns
- All pages are `"use client"` — no Server Components or Server Actions
- API routes at `src/app/api/admin/*` — use `@/lib/*` directly, no service layer
- Data fetching: raw `fetch()` in `useEffect` hooks
- State: local `useState`/`useEffect` only (no Redux/Zustand)
- Icons: `lucide-react`
- Utility: `cn()` from `src/lib/utils.ts` (clsx + tailwind-merge)

## Files to Know
- `prisma/schema.prisma` — all database models
- `src/lib/permissions.ts` — role-based permission definitions (4 roles, 10 flags)
- `src/lib/auth.ts` — JWT sign/verify, bcrypt
- `src/lib/prisma.ts` — Prisma client singleton
- `src/proxy.ts` — route protection (cookie auth)
- `src/components/admin/sidebar.tsx` — admin navigation
- `src/app/api/admin/bills/events/route.ts` — SSE endpoint + `broadcastToBusiness()`

## User & Staff System

### Models
- **User** — login account (`email`, `password`, `role`, `pin`, `permissions`, optional `staffId` FK to Staff)
- **Staff** — service provider (`employeeId` auto-generated EMP001, `name`, `role` as job title, `email`, `phone`, services via StaffService)
- **StaffService** — join table linking Staff to Services

### User-Staff Link
- `User.staffId` (optional, unique) links a login account to a staff record
- When creating a user with `isStaff: true`, the API creates a Staff record and links it
- The `staff` relation is included in user list/detail responses
- Users page shows staff badge (`employeeId · role`) on linked users
- The link is informational — Staff have no login credentials, Users have no service assignments

### Roles (4 system roles)
| Role | Key Permissions |
|------|----------------|
| admin | Full access (all 10 flags) |
| manager | Staff, services, bookings, POS, registers, attendance, analytics |
| analytics | View analytics only |
| cashier | POS + bookings only |

### Permission Flags (10)
`canManageBusiness`, `canManageStaff`, `canManageServices`, `canManageBookings`, `canViewAnalytics`, `canAccessPos`, `canManageUsers`, `canViewAttendance`, `canManageRegisters`, `canManageOutlets`

### Permission Gating by Resource
- **Register APIs** → `canManageRegisters` (admin + manager)
- **POS / Close Summary / Session open-close** → `canAccessPos` (admin + manager + cashier)
- **User management** → `canManageUsers` (admin only)
- **Staff management** → `canManageStaff` (admin + manager)
- **Devices** → `canManageUsers` (admin only)

## Register System (Per-Device Independent Names)

### Models
- **Register** — `name`, `isActive` (one auto-created per business, default name only)
- **RegisterSession** — `status` (open/closed), `openingFloat`, `closingFloat`, `expectedCash`, `actualCash`
- **LoginSession** — `userId`, `registerName`, `userAgent`, `ipAddress`, `isActive`, `lastSeenAt`

### Per-Device Register Names
- Each browser/device stores its own register name in cookie `kswms_register_name`
- First POS visit shows a prompt to set the register name (defaults to the global register name)
- Register name is sent with POS checkout and stored as `registerName` on Booking/ProductSale (denormalized)
- Sales history shows the register name that was active at time of sale (survives renames)

### Open/Close Flow
1. **Open**: POST `/api/admin/registers/session` `{ action: "open", registerId, openingFloat }` → creates RegisterSession
2. **Close**: GET `/api/admin/registers/{id}/close-summary` (expected per payment method) → modal shows expected/actual/difference → POST `/api/admin/registers/session` `{ action: "close", actualByPaymentMethod }`

### Close Summary API (`GET /api/admin/registers/[id]/close-summary`)
- Returns `byMethod` (expected amounts per payment method), `totalExpected`, `openingFloat`
- Calculates from session's booking notes (`POS sale - {method}`) and productSale `paymentMethod` field
- Cash expected includes opening float

## POS System

### Checkout Flow
- `handleCheckout()` POSTs to `/api/admin/pos`
- Creates Bookings (services) and ProductSales (products) linked to `registerId`, `registerSessionId`, and `registerName`
- Broadcasts `sale:completed` SSE event

### Park Bills
- Clicking "Park" triggers `handlePark()` which checks if a customer name has been entered in the customer search field
- **If customer name is empty**: a modal prompt (`showParkCustomerPrompt`) appears asking the user to enter a customer name before parking. The modal has:
  - Text input with autofocus for the customer name
  - "Cancel" button to dismiss the modal and return to POS
  - "Park Bill" button (disabled until a name is entered) to confirm and park
  - Keyboard support: Enter to confirm, Escape to cancel
- **If customer name is already entered**: proceeds directly to parking without the prompt
- Once a name is confirmed (either from the prompt or already present), `doPark(name)` is called:
  - POSTs to `/api/admin/bills` with `registerId`, `items` (services with staff info, products with quantity), `customerName`, optional `customerEmail`, `customerPhone`, `discountAmount`, and `couponCode`
  - Creates a ParkedBill record with `status: "parked"`
  - Clears cart, customer fields, and coupon state
  - Navigates to `/admin/parked-invoices`
- The customer name is required — bills cannot be parked without identifying the customer

### Retrieve Parked Bills
- Parked invoices page shows all parked/claimed bills
- "Retrieve" button → POST `/api/admin/bills/claim` (atomic, race-safe) → stores bill data in `sessionStorage("kswms_parked_bill")` → navigates to POS
- POS `useEffect` on mount reads `kswms_parked_bill`, populates cart, clears sessionStorage

## Sales History

### API (`GET /api/admin/sales`)
- Fetches Bookings and ProductSales, groups by `posSessionId` into combined records
- Supports query params: `type`, `search`, `customer`, `product`
- Returns `registerId` and `registerName` (denormalized) for each sale

### Frontend (`/admin/sales`)
- Register column with violet badge showing register name
- Standard filters: search, customer, product, type (all/service/product)

## Devices Page (`/admin/devices`)

### API (`GET /api/admin/devices`)
- Lists all LoginSessions for the business with user info
- Returns: `userName`, `userEmail`, `userRole`, `registerName`, `userAgent`, `ipAddress`, `isActive`, `lastSeenAt`

### Frontend (`/admin/devices`)
- Shows active devices count, total sessions, unique registers
- Table with user, device type, browser/OS, register name, IP, status, last active
- Deactivate/activate toggle per session

## API Route Reference

### Registers
| Route | Method | Permission | Purpose |
|-------|--------|------------|---------|
| `/api/admin/registers` | GET | canAccessPos | Get single register (auto-creates if needed) |
| `/api/admin/registers` | PUT | canAccessPos | Update register name/isActive |
| `/api/admin/registers/[id]` | GET | canAccessPos | Single register with active session |
| `/api/admin/registers/session` | POST | canAccessPos | Open/close shift (`action: "open"/"close"`) |
| `/api/admin/registers/[id]/close-summary` | GET | canAccessPos | Expected amounts per payment method for open session |

### Users
| Route | Method | Purpose |
|-------|--------|---------|
| `/api/admin/users` | GET | List users with staff info |
| `/api/admin/users` | POST | Create user (optionally with `isStaff: true` to create+link staff) |
| `/api/admin/users/[id]` | PUT | Update user (name, email, role, pin, staffId) |
| `/api/admin/users/[id]/permissions` | PUT | Update user permission overrides |

### Bills (Parked)
| Route | Method | Purpose |
|-------|--------|---------|
| `/api/admin/bills` | POST | Park a bill (requires `customerName`, `registerId`, `items`) |
| `/api/admin/bills/parked` | GET | List parked/claimed bills |
| `/api/admin/bills/claim` | POST | Atomically claim a parked bill |
| `/api/admin/bills/cancel` | POST | Cancel a parked bill |
| `/api/admin/bills/events` | GET | SSE stream for real-time bill events |

### Sales
| Route | Method | Purpose |
|-------|--------|---------|
| `/api/admin/sales` | GET | List sales |
| `/api/admin/sales/[type]/[id]` | PUT/DELETE | Update/delete individual sale |
| `/api/admin/sales/session/[id]` | PUT/DELETE | Bulk update/delete combined POS session |

### Devices
| Route | Method | Permission | Purpose |
|-------|--------|------------|---------|
| `/api/admin/devices` | GET | canManageUsers | List all device sessions for the business |
| `/api/admin/devices` | PUT | canManageUsers | Activate/deactivate a device session |

## Lint / Typecheck
```bash
npx eslint src/           # lint
npx tsc --noEmit          # typecheck
```
