# Life-Care-Plus Architecture & Pattern Analysis

This document provides a comprehensive breakdown of the architectural patterns, state management, authentication/authorization flows, and design paradigms extracted from the reference project **Life-Care-Plus** (`D:\Programing Hero All\projects\Life Care Team Project\life-care-plus`), and how they are adapted for the **Subscription & Service Booking System**.

---

## 1. Monorepo & Execution Strategy

### Life-Care-Plus Setup
- **Monorepo Layout**: Single repository containing independent `server/` (Node/Express/Prisma) and `client/` (Next.js App Router) packages.
- **Docker Compose Setup**:
  - `postgres:16-alpine` running on exposed host port `5433` (internal `5432`).
  - `redis:7-alpine` on host port `6380` (internal `6379`).
  - `backend` running Express inside container with mounted volumes for live reload (`ts-node-dev`).
  - `frontend` running locally on host (`npm run dev` with Next.js Turbopack) connecting to `http://localhost:5000/api/v1`.

### Adaptation for Subscription & Service Booking System
- Exact same structure will be adopted:
  - Root `docker-compose.yml` with PostgreSQL (port `5433:5432`), Redis (port `6380:6379`), and Backend service.
  - Client runs locally via `next dev --turbo` at `http://localhost:3000`.
  - Database URL switchable between Docker network (`@db:5432`) and local connection (`@localhost:5433`).

---

## 2. Backend Architecture & Design Patterns

### 2.1 Layered Modular Architecture
Each domain entity lives in `server/src/app/modules/{moduleName}/` containing:
1. `{module}.routes.ts`: Defines endpoints, applies rate limiters, auth middleware, and Zod request validation middleware.
2. `{module}.controller.ts`: Handles HTTP request/response parsing wrapped in `catchAsync`, delegates to Service layer, and formats responses via `sendResponse`.
3. `{module}.service.ts`: Houses pure business logic, database queries via Prisma, concurrency control, and atomic transactions.
4. `{module}.validation.ts`: Zod validation schemas for `body`, `query`, and `params`.
5. `{module}.interfaces.ts`: TypeScript interfaces and filter/search types.
6. `{module}.constant.ts`: Searchable fields, filterable fields, pagination constants.

```mermaid
graph LR
    ClientReq[Client Request] --> Route[Express Route]
    Route --> AuthMW[Auth & Role MW]
    AuthMW --> ValMW[Zod Validate MW]
    ValMW --> Controller[Module Controller catchAsync]
    Controller --> Service[Module Service Business Logic]
    Service --> Prisma[Prisma ORM + PostgreSQL Tx]
    Service --> Response[sendResponse Helper]
    Response --> ClientRes[Standardized JSON Output]
```

### 2.2 Standardized Response & Error Handling
- **Unified Response Formatter (`sendResponse.ts`)**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Operation successful",
    "meta": { "page": 1, "limit": 10, "total": 45 },
    "data": { ... }
  }
  ```
- **Global Error Handler (`globalErrorHandler.ts`)**:
  - Handles `ZodError` (maps to field-specific error messages with HTTP 400).
  - Handles `PrismaClientKnownRequestError` (`P2002` Unique constraint -> 409 Conflict, `P2025` Not found -> 404, `P2003` Foreign key failure -> 400).
  - Handles `PrismaClientValidationError` and custom `ApiError`.
  - Sensitive data sanitization (removes passwords, tokens before logging).

### 2.3 Database Management (Prisma 7 + PostgreSQL)
- **Prisma Connection Pooling**: Configured via `@prisma/adapter-pg` with `pg.Pool` (`max: 20`, connection timeouts).
- **Slow Query Monitoring**: Event listener on `prisma.$on('query')` warning if query duration exceeds 100ms.
- **Database Transactions**: Intensive use of `prisma.$transaction(async (tx) => { ... })` for multi-step atomic operations.

---

## 3. Authentication & Authorization (RBAC)

### 3.1 Backend Auth Pipeline
1. **Credentials Authentication**:
   - User signs in with Email + Password.
   - Passwords hashed using `bcryptjs` (salt rounds: 10).
2. **Token Generation & Delivery**:
   - **Access Token**: Short-lived (e.g. 7 days or 15 mins), signed with `JWT_SECRET`, containing `{ id, email, role }`.
   - **Refresh Token**: Long-lived (e.g. 90 days), signed with `REFRESH_TOKEN_SECRET`.
   - Tokens delivered via `httpOnly`, `secure`, `sameSite: lax` cookies and response body.
3. **Role-Based Access Control (`auth(...roles)`)**:
   - Express middleware `auth(UserRole.ADMIN, UserRole.STAFF, UserRole.CUSTOMER)`.
   - Checks `req.headers.authorization` or `req.cookies.accessToken`.
   - Verifies JWT and injects `req.user`.
   - Rejects unauthorized users with `401 Unauthorized` or `403 Forbidden`.

### 3.2 Frontend Route Protection & Proxy
1. **Next.js Middleware (`client/src/proxy.ts`)**:
   - Intercepts all client and server requests.
   - Extracts and verifies `accessToken` from cookies using `jsonwebtoken`.
   - Automatically attempts token refresh via `/auth/refresh-token` if expired.
   - Implements Role-based Route Guarding:
     - `/admin/*` $\rightarrow$ Allowed only for `ADMIN`.
     - `/staff/*` $\rightarrow$ Allowed only for `STAFF`.
     - `/customer/*` $\rightarrow$ Allowed only for `CUSTOMER`.
     - `(auth)` routes (`/login`, `/register`) $\rightarrow$ Redirects already authenticated users to their respective dashboard.

---

## 4. Frontend Architecture & Design Patterns

### 4.1 Technology Stack
- **Framework**: Next.js 16+ (App Router) with React 19.
- **Styling**: Tailwind CSS v4 + Radix UI / shadcn/ui components + Lucide React icons.
- **Form Handling & Validation**:
  - React 19 `useActionState` hook for seamless server action forms without client state bloat.
  - Zod v4 schemas shared between client validation and server actions.
  - `zodValidator` helper + `<InputFieldError field="fieldName" state={state} />` component for granular validation feedback.
  - `sonner` for toast notifications.

### 4.2 Data Fetching & Server Actions
- **Server-Side Fetch Client (`services/http.ts`)**:
  - Encapsulates native `fetch` with base URL, credentials, and automatic cookie attachment (`Cookie: accessToken=...`).
  - Supports Next.js cache tags and ISR revalidation options (`next: { tags: [...], revalidate: 30 }`).
- **Server Actions (`"use server"`)**:
  - Auth actions: `loginUser`, `registerCustomer`, `logoutUser`.
  - Mutation actions: `createBookingAction`, `cancelBookingAction`, `createServiceAction`, etc.
  - Automatic cache invalidation via `revalidatePath` and `revalidateTag`.

### 4.3 Reusable Component Ecosystem
- **ManagementTable (`components/table/ManagementTable.tsx`)**:
  - Generic TypeScript table supporting sorting (`sortBy`, `sortOrder`), pagination, custom cell rendering, action dropdowns (View/Edit/Delete), and loading skeletons.
- **TablePagination (`components/table/TablePagination.tsx`)**:
  - Server-synchronized URL pagination with query params (`?page=1&limit=10`).
- **StatCard (`components/cards/StatCard.tsx`)**:
  - Dynamic KPI cards with icon styling, trends, and value formatting.
- **DynamicCharts (`components/charts/DynamicCharts.tsx`)**:
  - Client-only dynamic imports for Recharts (BarChart, PieChart) preventing SSR hydration mismatches.
- **Quick Login Feature (`LoginForm.tsx`)**:
  - One-click testing buttons for Admin, Staff, and Customer credentials for rapid recruiter evaluation.
