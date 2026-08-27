# Database Schema & Relational Design (ERD)

This document specifies the PostgreSQL relational database schema for the **Subscription & Service Booking System** designed with Prisma ORM 7.

---

## 1. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o| Profile : has
    User ||--o{ StaffSlot : "assigned as staff"
    User ||--o{ Subscription : "purchased by customer"
    User ||--o{ Booking : "booked by customer"
    User ||--o{ ActivityLog : "performed by user"

    Category ||--o{ Service : contains
    Service ||--o{ PlanService : "included in plans"
    Service ||--o{ Slot : "has availability"
    Service ||--o{ Booking : "booked for"

    SubscriptionPlan ||--o{ PlanService : "includes services"
    SubscriptionPlan ||--o{ Subscription : "instantiated as"

    Subscription ||--o{ Booking : "applied to"

    Slot ||--o{ Booking : "reserved in"
    Slot ||--o{ StaffSlot : "staff assigned"

    Booking ||--o| Payment : "has payment record"
```

---

## 2. Enums Definition

```prisma
enum UserRole {
  ADMIN
  STAFF
  CUSTOMER
}

enum UserStatus {
  ACTIVE
  INACTIVE
  BLOCKED
}

enum ServiceStatus {
  ACTIVE
  INACTIVE
}

enum SubscriptionStatus {
  ACTIVE
  EXPIRED
  CANCELLED
}

enum BookingType {
  SUBSCRIPTION
  ONE_TIME
}

enum BookingStatus {
  PENDING
  CONFIRMED
  COMPLETED
  CANCELLED
}

enum PaymentStatus {
  PENDING
  PAID
  FAILED
  REFUNDED
}

enum ActivityType {
  USER_REGISTERED
  USER_LOGGED_IN
  SUBSCRIPTION_PURCHASED
  SUBSCRIPTION_CANCELLED
  BOOKING_CREATED
  BOOKING_CONFIRMED
  BOOKING_COMPLETED
  BOOKING_CANCELLED
  PAYMENT_COMPLETED
  REFUND_PROCESSED
  SERVICE_CREATED
  SLOT_CREATED
}
```

---

## 3. Detailed Data Models

### 3.1 User & Profile Models
```prisma
model User {
  id               String         @id @default(uuid())
  email            String         @unique
  password         String
  role             UserRole       @default(CUSTOMER)
  status           UserStatus     @default(ACTIVE)
  createdAt        DateTime       @default(now())
  updatedAt        DateTime       @updatedAt

  profile          Profile?
  subscriptions    Subscription[]
  bookings         Booking[]      @relation("CustomerBookings")
  assignedSlots    StaffSlot[]    @relation("StaffAssignedSlots")
  activityLogs     ActivityLog[]

  @@index([email])
  @@index([role])
  @@map("users")
}

model Profile {
  id          String   @id @default(uuid())
  userId      String   @unique
  fullName    String
  phone       String?
  avatar      String?
  address     String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("profiles")
}
```

### 3.2 Category & Service Models
```prisma
model Category {
  id          String        @id @default(uuid())
  name        String        @unique
  slug        String        @unique
  description String?
  icon        String?
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt

  services    Service[]

  @@map("categories")
}

model Service {
  id          String        @id @default(uuid())
  categoryId  String
  name        String
  slug        String        @unique
  description String
  price       Decimal       @db.Decimal(10, 2)
  durationMin Int           // Service duration in minutes
  status      ServiceStatus @default(ACTIVE)
  image       String?
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt

  category    Category      @relation(fields: [categoryId], references: [id], onDelete: Restrict)
  planServices PlanService[]
  slots       Slot[]
  bookings    Booking[]

  @@index([categoryId])
  @@index([status])
  @@map("services")
}
```

### 3.3 Subscription Plan & Subscription Models
```prisma
model SubscriptionPlan {
  id             String         @id @default(uuid())
  name           String         @unique
  description    String
  price          Decimal        @db.Decimal(10, 2)
  durationDays   Int            // e.g. 30 days
  serviceCredits Int            // e.g. 10 credits
  isActive       Boolean        @default(true)
  createdAt      DateTime       @default(now())
  updatedAt      DateTime       @updatedAt

  planServices   PlanService[]
  subscriptions  Subscription[]

  @@map("subscription_plans")
}

model PlanService {
  id                 String           @id @default(uuid())
  subscriptionPlanId String
  serviceId          String
  createdAt          DateTime         @default(now())

  subscriptionPlan   SubscriptionPlan @relation(fields: [subscriptionPlanId], references: [id], onDelete: Cascade)
  service            Service          @relation(fields: [serviceId], references: [id], onDelete: Cascade)

  @@unique([subscriptionPlanId, serviceId])
  @@map("plan_services")
}

model Subscription {
  id                 String             @id @default(uuid())
  customerId         String
  subscriptionPlanId String
  startDate          DateTime           @default(now())
  endDate            DateTime
  totalCredits       Int
  remainingCredits   Int
  status             SubscriptionStatus @default(ACTIVE)
  createdAt          DateTime           @default(now())
  updatedAt          DateTime           @updatedAt

  customer           User               @relation(fields: [customerId], references: [id], onDelete: Restrict)
  plan               SubscriptionPlan   @relation(fields: [subscriptionPlanId], references: [id], onDelete: Restrict)
  bookings           Booking[]

  @@index([customerId])
  @@index([status])
  @@index([endDate])
  @@map("subscriptions")
}
```

### 3.4 Availability & Slot Models
```prisma
model Slot {
  id          String      @id @default(uuid())
  serviceId   String
  date        DateTime    @db.Date
  startTime   String      // e.g. "10:00 AM"
  endTime     String      // e.g. "12:00 PM"
  capacity    Int         @default(1)
  bookedCount Int         @default(0) // Concurrency invariant: 0 <= bookedCount <= capacity
  isActive    Boolean     @default(true)
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  service     Service     @relation(fields: [serviceId], references: [id], onDelete: Restrict)
  staffSlots  StaffSlot[]
  bookings    Booking[]

  @@index([serviceId, date])
  @@index([isActive])
  @@map("slots")
}

model StaffSlot {
  id        String   @id @default(uuid())
  slotId    String
  staffId   String
  createdAt DateTime @default(now())

  slot      Slot     @relation(fields: [slotId], references: [id], onDelete: Cascade)
  staff     User     @relation("StaffAssignedSlots", fields: [staffId], references: [id], onDelete: Cascade)

  @@unique([slotId, staffId])
  @@map("staff_slots")
}
```

### 3.5 Booking & Payment Models
```prisma
model Booking {
  id             String        @id @default(uuid())
  bookingCode    String        @unique // e.g. "BK-20260826-0001"
  customerId     String
  serviceId      String
  slotId         String
  subscriptionId String?
  bookingType    BookingType
  price          Decimal       @db.Decimal(10, 2)
  status         BookingStatus @default(PENDING)
  createdAt      DateTime      @default(now())
  updatedAt      DateTime      @updatedAt

  customer       User          @relation("CustomerBookings", fields: [customerId], references: [id], onDelete: Restrict)
  service        Service       @relation(fields: [serviceId], references: [id], onDelete: Restrict)
  slot           Slot          @relation(fields: [slotId], references: [id], onDelete: Restrict)
  subscription   Subscription? @relation(fields: [subscriptionId], references: [id], onDelete: SetNull)
  payment        Payment?

  @@unique([customerId, slotId]) // Rule: Cannot create duplicate bookings for the same slot
  @@index([customerId])
  @@index([serviceId])
  @@index([slotId])
  @@index([status])
  @@index([bookingType])
  @@map("bookings")
}

model Payment {
  id            String        @id @default(uuid())
  bookingId     String        @unique
  transactionId String        @unique
  amount        Decimal       @db.Decimal(10, 2)
  status        PaymentStatus @default(PENDING)
  paymentMethod String        @default("MOCK_GATEWAY")
  paidAt        DateTime?
  refundedAt    DateTime?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt

  booking       Booking       @relation(fields: [bookingId], references: [id], onDelete: Restrict)

  @@index([status])
  @@map("payments")
}
```

### 3.6 Activity Log / Audit Trail Model
```prisma
model ActivityLog {
  id          String       @id @default(uuid())
  userId      String?
  action      ActivityType
  description String
  metadata    Json?        // Stores IDs, snapshots, IP, role
  createdAt   DateTime     @default(now())

  user        User?        @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@index([userId])
  @@index([action])
  @@index([createdAt])
  @@map("activity_logs")
}
```
