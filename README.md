# 🚀 ServiSync — Enterprise Subscription & Service Booking System

> A production-ready, full-stack Subscription and On-Demand Service Scheduling platform engineered with **Next.js 16 App Router**, **Express 5**, **Prisma 7 (Multi-File Schema)**, **PostgreSQL 16**, and **Docker Compose**. Built with **ACID Concurrency Protection (Row-Level Locking)** to ensure **Zero Overbooking** under heavy concurrent traffic.

---

## 🌐 Live Deployment Links

- 🖥️ **Live Web Application (Vercel):** [https://subscription-and-service-booking-sy.vercel.app/](https://subscription-and-service-booking-sy.vercel.app/)
- ⚙️ **Backend API Engine (Render):** [https://servisync-backend-api.onrender.com/](https://servisync-backend-api.onrender.com/)
- 🩺 **API Health Check:** [https://servisync-backend-api.onrender.com/health](https://servisync-backend-api.onrender.com/health)

---

## 🌟 Key Highlights & Engineering Features

- 🛡️ **Zero Overbooking Concurrency Defense:** Implements PostgreSQL Row-Level Locking (`SELECT ... FOR UPDATE`) inside atomic database transactions (`$transaction`), completely preventing race conditions when multiple users simultaneously book the last remaining capacity of a time slot.
- 🔁 **Atomic Multi-Entity Rollback on Cancellation:** When a booking is cancelled, the system automatically decrements the slot's `bookedCount`, restores service credits to active subscribers, issues an idempotent mock refund for one-time payments, and writes an audit log in a single transaction.
- 👥 **Multi-Role RBAC (Admin, Staff, Customer):**
  - **Admin:** Real-time KPI telemetry (Customers, Subscriptions, Bookings, Revenue), interactive Recharts (Bar/Pie charts), full CRUD for Categories, Services, Plans, Slots, Bookings management, and Audit Trail logs.
  - **Staff:** Daily scheduled assignments queue with 1-click job completion status updater.
  - **Customer:** Plan subscription credit management, on-demand slot reservation with instant availability checks, booking history, and 1-click atomic cancellation with credit restoration.
- 🔒 **Enterprise Authentication & Authorization:** JWT authentication using `httpOnly` secure cookies, token verification middleware, and role-based route guards.
- 🐳 **One-Command Dockerization:** Run PostgreSQL and the entire Express backend stack with auto-migration and database seeding via `docker compose up -d`.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Lucide Icons, Recharts, Sonner Toasts |
| **Backend** | Express 5, Node.js 22, TypeScript, Prisma ORM 7 (Modular Multi-File Schema), Zod Validation, Morgan, CORS |
| **Database** | PostgreSQL 16 (Alpine), ACID Transactions with Row-Level Locking (`SELECT FOR UPDATE`) |
| **DevOps & Containerization** | Docker, Docker Compose, Multi-stage Dockerfile |

---

## 🏗️ Architecture & Database Design

### Modular Multi-File Prisma Schema (`server/prisma/schema/`):
- `enums.prisma`: UserRole (`ADMIN`, `STAFF`, `CUSTOMER`), BookingStatus (`PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`), PaymentStatus (`PAID`, `REFUNDED`, `FAILED`), BookingType (`SUBSCRIPTION`, `ONE_TIME`), ActionType.
- `user.prisma`: Users & Staff Profiles.
- `service.prisma`: Categories & Service Catalog items.
- `subscription.prisma`: Subscription Plans & User Active Subscriptions with remaining credit counters.
- `slot.prisma`: Time Windows with date, start/end time, capacity, and `bookedCount`.
- `booking.prisma`: Reservations with booking codes, pricing, and relations.
- `payment.prisma`: Mock payment and refund records.
- `activity.prisma`: Immutable system audit trail logs.

---

## ⚡ Concurrency Defense & Race Condition Proof

In a high-concurrency booking system, multiple customers might attempt to book the final available seat simultaneously. Standard queries without locking cause overbooking.

### Our Solution: Row-Level Locking (`SELECT ... FOR UPDATE`)
```typescript
// server/src/app/modules/booking/booking.service.ts
const result = await prisma.$transaction(async (tx) => {
  // 1. Lock slot row exclusively
  const [lockedSlot] = await tx.$queryRaw<ISlotRaw[]>`
    SELECT id, capacity, "bookedCount", "isActive"
    FROM "Slot"
    WHERE id = ${slotId}
    FOR UPDATE
  `;

  // 2. Strict capacity check
  if (lockedSlot.bookedCount >= lockedSlot.capacity) {
    throw new AppError(httpStatus.CONFLICT, "This time slot is fully booked.");
  }

  // 3. Atomically increment slot count & create booking
  await tx.slot.update({
    where: { id: slotId },
    data: { bookedCount: { increment: 1 } },
  });

  // 4. Deduct credit if subscription booking
  ...
});
```

### 🧪 Automated Concurrency Stress-Test
We verified this mechanism by firing **10 simultaneous parallel booking requests** against a single time slot with `capacity: 1`:
- **Result:** Exactly **1 booking succeeded (HTTP 201)**, and **9 requests were rejected (HTTP 409 Conflict)**.
- **Final Database State:** `bookedCount = 1`, `capacity = 1`, **0 Overbooking**.

To run the automated test yourself:
```bash
cd server
npm run test:concurrency
```

---

## 🚀 Quick Start Guide

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Node.js](https://nodejs.org/) (v20+ or v22+)

---

### Step 1: Start Backend & Database (Docker)
In the project root directory, run:
```bash
docker compose up -d
```
*This starts PostgreSQL 16 on port `5433` and the Express 5 server on port `5000`, automatically running `prisma db push` and seeding the demo data.*

---

### Step 2: Start Frontend Web Client (Locally)
In a new terminal window:
```bash
cd client
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔑 Test Accounts & Demo Credentials

Each role has a **1-Click Quick Login** button on the `/login` page:

| Role | Email | Password | Access / Permissions |
|---|---|---|---|
| **Super Admin** | `admin@system.com` | `admin1234` | Full Command Center, KPIs, Categories, Services, Plans, Slots, Bookings, Audit Logs |
| **Staff Technician** | `staff@system.com` | `staff1234` | Field Schedule, Assigned Bookings Queue, 1-Click Job Completion |
| **Customer** | `customer@system.com` | `customer1234` | Remaining Credits Tracker, Slot Booking, Instant Cancel & Credit Restoration |

---

## 🌐 API Reference (Base: `http://localhost:5000/api/v1`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/health` | Server Health Status | Public |
| `POST` | `/auth/login` | Credentials Login & Set JWT Cookie | Public |
| `POST` | `/auth/register` | Customer Registration | Public |
| `GET` | `/auth/me` | Current Authenticated User | User |
| `GET` | `/categories` | List Service Categories | Public |
| `POST` | `/categories` | Create Category | Admin |
| `GET` | `/services` | List Services with Filter/Search | Public |
| `POST` | `/services` | Create Service | Admin |
| `GET` | `/plans` | List Subscription Plans | Public |
| `POST` | `/subscriptions/purchase` | Subscribe to Plan (Adds Credits) | Customer |
| `GET` | `/subscriptions/my-active-subscription` | Active Plan & Remaining Credits | Customer |
| `GET` | `/slots` | List Available Slots | Public |
| `POST` | `/slots` | Create Slot with Capacity | Admin |
| `POST` | `/bookings` | **Create Booking (Concurrency Safe)** | Customer / Admin |
| `POST` | `/bookings/:id/cancel` | **Atomic Cancellation & Credit Restore** | Customer / Admin |
| `GET` | `/meta` | Analytics KPIs & Chart Telemetry | Admin / Staff |
| `GET` | `/activities` | System Audit Logs | Admin |

---

## 📦 Production Deployment Guide

### 1. Frontend (Vercel / Netlify):
- Root directory: `client`
- Build command: `npm run build`
- Output directory: `.next`
- Environment Variables:
  - `NEXT_PUBLIC_BASE_API_URL`: `https://your-backend-domain.com/api/v1`

### 2. Backend (Render / Railway / VPS):
- Set `DATABASE_URL` pointing to hosted PostgreSQL.
- Build command: `npm install && npx prisma generate --schema=./prisma/schema && npm run build`
- Start command: `node dist/server.js`

---

## 📄 License
This project is licensed under the MIT License.
