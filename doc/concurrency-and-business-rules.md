# Concurrency Handling & Core Business Rules

This document details the engineering solutions for the high-concurrency race condition challenge, atomic multi-entity transactions, and the complete business logic matrix required by the system.

---

## 1. Concurrency Challenge: Preventing Overbooking & Race Conditions

### 1.1 The Problem Statement
- A slot has **`capacity = 1`** and **`bookedCount = 0`**.
- Two customers, **Customer A** and **Customer B**, submit a booking request for this exact slot at the exact same millisecond.
- In a naive system ("Read-then-Write" without locking):
  1. Request A reads `bookedCount = 0` (valid, $< 1$).
  2. Request B reads `bookedCount = 0` (valid, $< 1$).
  3. Request A updates `bookedCount = 1` and creates Booking A.
  4. Request B updates `bookedCount = 2` (or overwrites $1$) and creates Booking B.
  - **Result**: Slot is overbooked (2 bookings for capacity 1) or capacity calculation becomes corrupt/negative.

---

### 1.2 Engineered Solution: PostgreSQL Row-Level Locking (`SELECT FOR UPDATE`) + Atomic Conditional Mutation

We implement a two-layer concurrency defense inside an interactive Prisma Transaction:

#### Layer 1: PostgreSQL Row Locking (`FOR UPDATE`)
Inside `prisma.$transaction(async (tx) => { ... }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })`:
We lock the target slot row so that concurrent transactions attempting to read/book the same slot must wait until the first transaction commits or rolls back:

```typescript
// Acquire exclusive row-level lock on the specific Slot record
const [lockedSlot]: Slot[] = await tx.$queryRaw`
  SELECT * FROM "slots"
  WHERE "id" = ${slotId}
  FOR UPDATE
`;

if (!lockedSlot || !lockedSlot.isActive) {
  throw new ApiError(httpStatus.BAD_REQUEST, "Slot is not available for booking.");
}

if (lockedSlot.bookedCount >= lockedSlot.capacity) {
  throw new ApiError(httpStatus.CONFLICT, "Slot is already fully booked!");
}
```

#### Layer 2: Atomic Increment with Database Invariant
```typescript
// Atomically increment bookedCount and verify invariant
const updatedSlot = await tx.slot.update({
  where: {
    id: slotId,
    bookedCount: { lt: lockedSlot.capacity }, // Invariant condition
  },
  data: {
    bookedCount: { increment: 1 },
  },
});
```

#### Layer 3: Database Unique Constraint
A composite unique index `@@unique([customerId, slotId])` on the `Booking` table prevents a single customer from accidentally booking the same slot multiple times via rapid double-clicks.

---

## 2. Comprehensive Business Rules Matrix

| Rule Category | Business Rule | Verification Point | System Action / Error Code |
| :--- | :--- | :--- | :--- |
| **Subscription** | Expired subscription cannot be used | `Subscription.endDate < now()` OR `status !== 'ACTIVE'` | Throws `400 Bad Request`: *"Subscription is expired or inactive."* |
| **Subscription** | Service outside customer plan | `PlanService` does not map `planId` to `serviceId` | Throws `400 Bad Request`: *"This service is not included in your subscription plan."* |
| **Subscription** | Credits exhausted | `Subscription.remainingCredits <= 0` | Throws `400 Bad Request`: *"No remaining service credits in your subscription."* |
| **Booking** | Inactive service cannot be booked | `Service.status !== 'ACTIVE'` | Throws `400 Bad Request`: *"Service is currently inactive."* |
| **Booking** | Unavailable / Full slot | `Slot.bookedCount >= Slot.capacity` OR `!Slot.isActive` | Throws `409 Conflict`: *"Slot is fully booked."* |
| **Booking** | Duplicate booking for same slot | `Booking` exists with `[customerId, slotId]` | Throws `409 Conflict`: *"You already have a booking for this slot."* |
| **Booking** | Completed booking cannot be cancelled | `Booking.status === 'COMPLETED'` | Throws `400 Bad Request`: *"Completed bookings cannot be cancelled."* |
| **Booking** | Already cancelled booking | `Booking.status === 'CANCELLED'` | Throws `400 Bad Request`: *"Booking is already cancelled."* |

---

## 3. Atomic Cancellation Workflow

When an eligible booking is cancelled (either by customer or admin/staff), the backend must execute an **Atomic Multi-Entity Rollback** inside `prisma.$transaction`:

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant API as Booking Controller
    participant Tx as Prisma $transaction
    participant DB as PostgreSQL

    Customer->>API: POST /bookings/:id/cancel
    API->>Tx: Start Interactive Transaction
    Tx->>DB: Lock Booking & Slot Rows (FOR UPDATE)
    
    alt If Booking is COMPLETED or CANCELLED
        Tx-->>API: Rollback & throw ApiError(400)
    end

    Tx->>DB: UPDATE Booking SET status = 'CANCELLED'
    Tx->>DB: UPDATE Slot SET bookedCount = bookedCount - 1

    opt If BookingType === 'SUBSCRIPTION'
        Tx->>DB: UPDATE Subscription SET remainingCredits = remainingCredits + 1
    end

    opt If Payment exists AND status === 'PAID'
        Tx->>DB: UPDATE Payment SET status = 'REFUNDED', refundedAt = now()
    end

    Tx->>DB: INSERT INTO ActivityLog (action: BOOKING_CANCELLED)
    Tx->>DB: INSERT INTO ActivityLog (action: REFUND_PROCESSED / CREDIT_RESTORED)
    
    Tx-->>API: Commit Transaction
    API-->>Customer: 200 OK (Booking cancelled, refund/credit restored)
```

---

## 4. Mock Payment & Refund Lifecycle

### 4.1 Payment Lifecycle
```mermaid
stateDiagram-v2
    [*] --> PENDING: One-Time Booking Created
    PENDING --> PAID: Mock Payment Completed (Instant/Confirm)
    PENDING --> FAILED: Card Declined / Timeout
    PAID --> REFUNDED: Booking Cancelled
    FAILED --> [*]
    REFUNDED --> [*]
```

### 4.2 Idempotency & Duplicate Prevention
- Each payment generation creates a unique `transactionId` (`TXN-${Date.now()}-${uuid()}`).
- The `Payment` table enforces a `@@unique([bookingId])` constraint to prevent double payments.
- If a client retries a payment for an already `PAID` booking, the service returns the existing successful transaction rather than double-charging.
- Refund operations verify `payment.status === 'PAID'` and idempotently transition to `REFUNDED` with timestamp `refundedAt`.
