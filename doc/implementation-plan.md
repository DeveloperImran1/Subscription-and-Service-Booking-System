# Master Implementation Plan: Subscription & Service Booking System

## Executive Overview
This document serves as the master implementation blueprint for the **Subscription & Service Booking System**. Built as a robust **Monorepo** adhering to the proven enterprise patterns of **Life-Care-Plus**, the system integrates high-concurrency transactional guarantees, role-based access control, modular micro-architecture, and a modern frontend.

---

## 1. Monorepo & Infrastructure Architecture

```
Subscription & Service Booking System/
├── doc/                               # Architectural & Engineering Specifications
│   ├── architecture-analysis.md
│   ├── database-erd-design.md
│   ├── concurrency-and-business-rules.md
│   └── implementation-plan.md         # (This file)
├── server/                            # Node.js + Express 5 + TypeScript + Prisma 7
│   ├── prisma/
│   │   ├── schema/
│   │   │   ├── schema.prisma
│   │   │   ├── enums.prisma
│   │   │   ├── user.prisma
│   │   │   ├── service.prisma
│   │   │   ├── subscription.prisma
│   │   │   ├── slot.prisma
│   │   │   ├── booking.prisma
│   │   │   └── activity.prisma
│   │   └── seed.ts                    # Auto-seeds Admin, Staff, Customer, Plans, Services
│   ├── src/
│   │   ├── app/
│   │   │   ├── errors/                # ApiError, globalErrorHandler, zod & prisma parsers
│   │   │   ├── middlewares/           # auth, validateRequest, rateLimiter
│   │   │   ├── modules/
│   │   │   │   ├── auth/              # Credentials login, refresh, me
│   │   │   │   ├── user/              # User & Profile management
│   │   │   │   ├── category/          # Category CRUD
│   │   │   │   ├── service/           # Service CRUD & status toggles
│   │   │   │   ├── plan/              # Subscription plans & inclusions
│   │   │   │   ├── subscription/      # Customer subscription purchases & credit tracker
│   │   │   │   ├── slot/              # Availability slots & staff assignments
│   │   │   │   ├── booking/           # High-concurrency booking & atomic cancellation
│   │   │   │   ├── payment/           # Mock payment & refund processing
│   │   │   │   ├── activity/          # Audit logs & timeline
│   │   │   │   └── meta/              # Dashboard aggregations (Admin, Staff, Customer)
│   │   │   └── routes/                # Express v1 central router
│   │   ├── config/                    # Environment variables & constants
│   │   ├── helpers/                   # jwtHelpers, paginationHelper, pick
│   │   ├── lib/                       # Winston logger
│   │   ├── shared/                    # sendResponse, catchAsync, prisma client
│   │   ├── app.ts                     # Express app setup, CORS, cookies, routes
│   │   └── server.ts                  # Server entry, database bootstrap & seeding
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma.config.ts
│   └── .env
├── client/                            # Next.js 16 + React 19 + Tailwind CSS v4
│   ├── src/
│   │   ├── app/
│   │   │   ├── (auth)/                # Login & Registration with useActionState & Quick Login
│   │   │   ├── (dashboard)/
│   │   │   │   ├── admin/             # KPIs, Charts, Services, Plans, Slots, Bookings, Logs
│   │   │   │   ├── staff/             # Assigned slots & bookings, mark completed
│   │   │   │   └── customer/          # Active subscriptions, book slot, history, cancel
│   │   │   ├── (public)/              # Home, Explore Services, Subscription Plans showcase
│   │   │   ├── globals.css            # Tailwind v4 theme & modern styling
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── components/
│   │   │   ├── cards/                 # StatCard, ServiceCard, PlanCard
│   │   │   ├── charts/                # DynamicBarChart, DynamicPieChart (Recharts)
│   │   │   ├── common/                # InputFieldError, Navbar, Sidebar, Footer
│   │   │   ├── dialogs/               # BookingModal, ConfirmationDialog
│   │   │   ├── table/                 # ManagementTable, TablePagination, TableSkeleton
│   │   │   └── ui/                    # shadcn/ui primitives
│   │   ├── hooks/                     # useDebounce, useAuth
│   │   ├── lib/                       # auth-utils, cookie-config, zod-validator
│   │   ├── proxy.ts                   # Next.js route protection & role redirection middleware
│   │   ├── services/
│   │   │   └── http.ts                # ServerFetch helper with cookie auth
│   │   └── types/
│   ├── package.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   └── .env.local
└── docker-compose.yml                 # PostgreSQL 16 (port 5433) + Backend container
```

---

## 2. Step-by-Step Implementation Roadmap

### Phase 1: Environment & Project Scaffolding
- **Step 1.1**: Initialize monorepo directory structure (`server/`, `client/`, `doc/`).
- **Step 1.2**: Create root `docker-compose.yml` with:
  - `postgres:16-alpine` (Host port `5433:5432`, `POSTGRES_DB: subscription_booking_db`).
  - `backend` service linked to postgres container.
- **Step 1.3**: Configure `server/package.json`, `server/tsconfig.json`, `server/prisma.config.ts`, and `server/.env`.
- **Step 1.4**: Configure `client/package.json`, `client/tsconfig.json`, Tailwind v4 with PostCSS, and `client/.env.local`.

---

### Phase 2: Database Schema & Seeding (Prisma 7)
- **Step 2.1**: Implement modular Prisma schema files:
  - `enums.prisma`: Roles (`ADMIN`, `STAFF`, `CUSTOMER`), Booking/Payment/Service statuses.
  - `user.prisma`: `User`, `Profile`.
  - `service.prisma`: `Category`, `Service`.
  - `subscription.prisma`: `SubscriptionPlan`, `PlanService`, `Subscription`.
  - `slot.prisma`: `Slot`, `StaffSlot`.
  - `booking.prisma`: `Booking`, `Payment`.
  - `activity.prisma`: `ActivityLog`.
- **Step 2.2**: Generate Prisma Client and run migrations.
- **Step 2.3**: Build comprehensive database seeder (`server/prisma/seed.ts`):
  - Super Admin (`admin@system.com` / `admin1234`)
  - Staff (`staff@system.com` / `staff1234`)
  - Customer (`customer@system.com` / `customer1234`)
  - 3 Categories (Home Cleaning, Electronics & AC, Plumbing & Maintenance)
  - 6 Services with prices and durations
  - 2 Subscription Plans (Standard Plan, Premium Plan) with linked services
  - Multiple upcoming Slots with capacity and staff assignments.

---

### Phase 3: Backend Core Engine & Auth Module
- **Step 3.1**: Build shared utilities and error handling:
  - `shared/prisma.ts` with connection pooling and slow query detection.
  - `shared/sendResponse.ts` and `shared/catchAsync.ts`.
  - `app/errors/ApiError.ts`, `app/errors/handleZodError.ts`, `app/errors/prismaErrorParser.ts`.
  - `app/middlewares/globalErrorHandler.ts` with Sentry/Winston logging.
  - `app/middlewares/validateRequest.ts` with Zod parsing.
  - `app/middlewares/auth.ts` with JWT bearer/cookie extraction and role checking.
- **Step 3.2**: Implement Auth Module (`src/app/modules/auth/`):
  - `POST /api/v1/auth/register`: Public customer registration.
  - `POST /api/v1/auth/login`: Credentials login, password verify via `bcryptjs`, issues `accessToken` & `refreshToken` in httpOnly cookies and response.
  - `POST /api/v1/auth/refresh-token`: Rotates access token seamlessly.
  - `GET /api/v1/auth/me`: Fetches authenticated user profile.
  - `POST /api/v1/auth/logout`: Clears cookies.

---

### Phase 4: Service & Subscription Management Engine
- **Step 4.1**: Category Module (`src/app/modules/category/`):
  - CRUD operations with slug generation, protected for `ADMIN` & `STAFF`.
- **Step 4.2**: Service Module (`src/app/modules/service/`):
  - CRUD operations, filter by category, price range, search by name/description.
  - Active/Inactive status toggle (inactive services rejected from booking).
- **Step 4.3**: Plan Module (`src/app/modules/plan/`):
  - Subscription plan creation with assigned services (`PlanService` relation).
  - Public listing of plans with inclusions and credit count.
- **Step 4.4**: Subscription Module (`src/app/modules/subscription/`):
  - `POST /api/v1/subscriptions/purchase`: Customer purchases plan. Sets `startDate = now()`, `endDate = now() + durationDays`, `totalCredits`, `remainingCredits = totalCredits`, `status = ACTIVE`.
  - `GET /api/v1/subscriptions/my-subscriptions`: Retrieves customer active/past subscriptions.
  - Activity log entry on purchase.

---

### Phase 5: Availability & Slot Management Engine
- **Step 5.1**: Slot Module (`src/app/modules/slot/`):
  - `POST /api/v1/slots`: Admin/Staff creates slots for a service (date, startTime, endTime, capacity, assigned staff).
  - `GET /api/v1/slots`: Filter by service, date, availability (`bookedCount < capacity`).
  - `GET /api/v1/slots/available`: Optimized endpoint returning open slots.

---

### Phase 6: High-Concurrency Booking & Mock Payment Engine
- **Step 6.1**: Booking Creation Module with Concurrency Control (`src/app/modules/booking/`):
  - **Subscription Booking Flow**:
    - Validates active subscription, eligible plan service, remaining credits $> 0$.
    - Acquires PostgreSQL row lock `SELECT * FROM slots WHERE id = $1 FOR UPDATE`.
    - Verifies `slot.bookedCount < slot.capacity`.
    - Atomically increments `slot.bookedCount`, decrements `subscription.remainingCredits`, creates `Booking` (status `CONFIRMED`), and writes `ActivityLog`.
  - **One-Time Booking Flow**:
    - Acquires row lock on slot.
    - Atomically increments `slot.bookedCount`, creates `Booking` (status `PENDING`), creates `Payment` record (status `PENDING`), and writes `ActivityLog`.
- **Step 6.2**: Mock Payment & Instant Confirmation (`src/app/modules/payment/`):
  - `POST /api/v1/payments/process`: Simulates mock payment gateway checkout.
  - Transitions `Payment.status = PAID`, `Booking.status = CONFIRMED`.
  - Idempotency guard prevents duplicate payments.
- **Step 6.3**: Atomic Cancellation Engine (`src/app/modules/booking/`):
  - `PATCH /api/v1/bookings/:id/cancel`:
    - Validates booking is not `COMPLETED` or `CANCELLED`.
    - Executes atomic transaction:
      1. `Booking.status = CANCELLED`
      2. `Slot.bookedCount = Slot.bookedCount - 1`
      3. If Subscription booking: `Subscription.remainingCredits = Subscription.remainingCredits + 1`
      4. If Paid One-Time booking: `Payment.status = REFUNDED`
      5. `ActivityLog` created for cancellation & refund/credit restore.

---

### Phase 7: Dashboard Aggregations & Activity Log
- **Step 7.1**: Activity Log Module (`src/app/modules/activity/`):
  - Query recent system activities with user names and event descriptions.
- **Step 7.2**: Meta Module (`src/app/modules/meta/`):
  - `GET /api/v1/meta`: Role-aware stats endpoint:
    - **Admin**: Total Customers, Active Subscriptions, Today's Bookings, Today's Revenue, Completed vs Cancelled Bookings, Monthly booking chart data, Recent activities.
    - **Staff**: Assigned Bookings today, Upcoming Services, Completed Services.
    - **Customer**: Current Subscription, Remaining Credits, Upcoming Bookings, Total Spent, Booking History.

---

### Phase 8: Frontend Infrastructure, Auth & Route Protection
- **Step 8.1**: Next.js 16 App Router Setup with Tailwind CSS v4 & Google Font (Outfit/Inter).
- **Step 8.2**: Route Protection via `client/src/proxy.ts`:
  - Decodes JWT from cookies, redirects unauthenticated users to `/login?redirect=...`.
  - Enforces RBAC paths (`/admin/*`, `/staff/*`, `/customer/*`).
- **Step 8.3**: Auth UI:
  - `LoginForm.tsx`: Built with `useActionState`, Zod validation, and **Quick Login Buttons** (`Admin`, `Staff`, `Customer`).
  - `RegisterForm.tsx`: Customer sign-up with client-side & server-side validation.
  - `token-handlers.service.ts`: Cookie management.

---

### Phase 9: Frontend Dashboards & Feature Interfaces
- **Step 9.1**: Public Pages:
  - Homepage with modern hero section, featured services, interactive subscription plan cards, and booking CTA.
  - Service catalog with category filtering and search.
- **Step 9.2**: Customer Portal:
  - Dashboard overview (Subscription status card, remaining credits badge, quick booking).
  - Slot Booking Modal with real-time capacity indicator, booking type selector (Use Credit vs One-Time Mock Pay).
  - My Bookings table with active status badges and **Cancel Booking** modal (auto restores credit/refund).
- **Step 9.3**: Admin Dashboard:
  - KPI Stat Cards (`Total Customers`, `Active Subscriptions`, `Today's Bookings`, `Today's Revenue`).
  - Recharts Visualizations (`Monthly Bookings BarChart`, `Booking Status PieChart`).
  - Category, Service, Subscription Plan, and Slot Management tables with CRUD dialogs.
  - Audit Trail Activity Feed.
- **Step 9.4**: Staff Dashboard:
  - Daily assigned slots, attendee list, one-click service status updater (`Confirmed` $\rightarrow$ `Completed`).

---

### Phase 10: Verification, Load Testing & Deliverables
- **Step 10.1**: Concurrency Load Test Script (`test/concurrency_test.ts`):
  - Spawns 10 parallel asynchronous HTTP requests targeting a single slot with `capacity = 1`.
  - Verifies exactly 1 request succeeds and 9 receive `409 Conflict`, with zero negative capacity.
- **Step 10.2**: Docker Compose execution test & seed validation.
- **Step 10.3**: Production README with architecture diagrams, setup instructions, demo credentials, API documentation, and deployment guides.

---

## 3. Technology Strategy & Engineering Comparison

| Architectural Decision | Chosen Engineered Strategy | Alternative Approach | Rationale for Chosen Strategy |
| :--- | :--- | :--- | :--- |
| **Concurrency & Race Condition** | **PostgreSQL Row-Level Locking (`SELECT FOR UPDATE`) + Prisma Interactive Tx** | Naive Read-then-Write / Application Memory Mutex | **Guaranteed ACID Invariant**: Database-level locks prevent race conditions across multiple server instances or clusters without single-point-of-failure memory bottlenecks. |
| **Data Fetching & Mutations** | **Next.js Server Actions + `useActionState` + `serverFetch` with HTTP-Only Cookies** | Pure Client-side `useEffect` + Axios / React Query | **Zero-JS Server Security**: Tokens remain in secure httpOnly cookies, eliminating XSS token theft, while Next.js App Router optimizes SSR and automatic cache revalidation. |
| **Backend Code Structure** | **Layered Modular Pattern (`routes` $\rightarrow$ `controller` $\rightarrow$ `service` $\rightarrow$ `validation`)** | Monolithic Controller or Minimal Route Handlers | **Separation of Concerns**: Business logic is testable, decoupled from HTTP frameworks, and easily maintainable. |
| **Form Validation** | **Shared Zod Schemas on Client and Server** | Separate manual validation or HTML5 attributes | **Type-Safe Invariants**: Guarantees identical validation rules on the frontend form and backend API gateway. |

---

## 4. Environment Variables Reference

### Backend (`server/.env`)
```env
NODE_ENV=development
PORT=5000
DATABASE_URL="postgresql://postgres:123456@db:5432/subscription_booking_db"
# Local connection string (when connecting from host):
# DATABASE_URL="postgresql://postgres:123456@localhost:5433/subscription_booking_db"

JWT_SECRET="subscription_system_jwt_secret_key_ultra_secure_2026"
REFRESH_TOKEN_SECRET="subscription_system_refresh_token_secret_key_ultra_secure_2026"
EXPIRES_IN="7d"
REFRESH_TOKEN_EXPIRES_IN="90d"

FRONTEND_URL="http://localhost:3000"
BACKEND_URL="http://localhost:5000/api/v1"

SUPER_ADMIN_EMAIL="admin@system.com"
SUPER_ADMIN_PASSWORD="admin1234"
SALT_ROUND=10
```

### Frontend (`client/.env.local`)
```env
NEXT_PUBLIC_BASE_API_URL="http://localhost:5000/api/v1"
JWT_SECRET="subscription_system_jwt_secret_key_ultra_secure_2026"
```
