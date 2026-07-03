# Booking Flow Architecture

## Overview
The booking flow has been refactored into three independent pages, each with a single responsibility.

## Flow

```
Movie Details (/movies/:id/overview)
    ↓
Seat Selection (/movies/:id/seats)
    ↓
Checkout Review (/movies/:id/checkout)
    ↓
Payment (/movies/:id/payment)
    ↓
Success (/movies/:id/payment/success)
```

## Pages

### 1. Seat Selection Page (`/movies/:id/seats`)
**File:** `src/app/features/movie-booking/pages/seat-selection/seat-selection-container.component.ts`

**Responsibilities:**
- Display seat grid with available/reserved seats
- Allow users to select/deselect seats
- Show booking summary (ticket count, subtotal)
- Create booking via POST /api/bookings
- Navigate to checkout page

**State Management:**
- Reads: `movieShowTimeId` from `BookingSelectionStateService`
- Writes: `selectedSeats`, `ticketPrice`, `bookingId`, `userId` to `BookingStateService`

**Navigation:**
- Continue → `/movies/:id/checkout`

---

### 2. Checkout Page (`/movies/:id/checkout`)
**File:** `src/app/features/movie-booking/pages/checkout/checkout-page.component.ts`

**Responsibilities:**
- Display movie information (poster, title, cinema, hall, date, time)
- Display selected seats
- Display order summary (ticket count, subtotal, total)
- Provide navigation back to seats and forward to payment

**State Management:**
- Reads: All booking data from `BookingStateService`
- No writes (read-only review page)

**Navigation:**
- Back to Seats → `/movies/:id/seats`
- Continue to Payment → `/movies/:id/payment`

---

### 3. Payment Page (`/movies/:id/payment`)
**File:** `src/app/features/movie-booking/pages/payment/payment-page.component.ts`

**Responsibilities:**
- Display payment form (card details)
- Create payment intent via POST /api/payments/user/{userId}/intent
- Confirm payment via POST /api/payments/user/{userId}/confirm
- Navigate to success page

**State Management:**
- Reads: `bookingId`, `userId`, `selectedSeats`, `ticketPrice` from `BookingStateService`
- Writes: `paymentIntentId`, `clientSecret` to `PaymentStateService`

**Navigation:**
- Success → `/movies/:id/payment/success`

---

## State Services

### BookingSelectionStateService
**File:** `src/app/features/movie-booking/services/booking-selection-state.service.ts`

**Purpose:** Manages UI selection state in the booking panel (before seat selection)

**State:**
- `selectedDate`: string | null
- `selectedFormat`: string | null
- `selectedBranchId`: number | null
- `selectedHallNumber`: string | null
- `selectedMovieShowTimeId`: number | null

**Used by:**
- `BookingPanelComponent` (movie details page)
- `SeatSelectionContainerComponent` (reads movieShowTimeId)

---

### BookingStateService
**File:** `src/app/features/movie-booking/services/booking-state.service.ts`

**Purpose:** Manages booking flow state across seats, checkout, and payment pages

**State:**
- `movieShowTimeId`: number | null
- `selectedSeats`: Seat[]
- `ticketPrice`: number
- `subtotal`: number
- `total`: number
- `branch`: { id, name, location } | null
- `hall`: { id, number, type } | null
- `showtime`: MovieShowtime | null
- `bookingId`: number | null
- `userId`: number | null

**Used by:**
- `SeatSelectionContainerComponent` (writes)
- `CheckoutPageComponent` (reads)
- `PaymentPageComponent` (reads)

---

### PaymentStateService
**File:** `src/app/features/movie-booking/services/payment-state.service.ts`

**Purpose:** Manages payment-specific state

**State:**
- `paymentIntentId`: string | null
- `clientSecret`: string | null
- `paymentStatus`: 'idle' | 'processing' | 'success' | 'error'
- `errorMessage`: string | null

**Used by:**
- `PaymentPageComponent` (reads/writes)

---

## Service Provision

All three services are provided at the `MovieBookingLayoutComponent` level:

```typescript
providers: [
  MovieBookingStateService,
  BookingSelectionStateService,
  BookingStateService,
  PaymentStateService
]
```

This ensures:
- Each movie page gets its own isolated state
- State persists across navigation between seats → checkout → payment
- State is reset when navigating to a different movie

---

## Key Changes from Previous Architecture

1. **Separated concerns:** Seat selection, checkout review, and payment are now independent pages
2. **Clear state boundaries:** 
   - `BookingSelectionStateService` for UI selections
   - `BookingStateService` for booking flow
   - `PaymentStateService` for payment processing
3. **No hidden divs or conditional rendering:** Each page is a standalone component
4. **Proper navigation flow:** Each page has clear entry/exit points
5. **Single responsibility:** Each page does one thing only

---

## Routes

```typescript
{
  path: 'movies/:id',
  component: MovieBookingLayoutComponent,
  children: [
    { path: 'overview', component: BookingOverviewComponent },
    { path: 'cast', component: BookingCastComponent },
    { path: 'gallery', component: BookingGalleryComponent },
    { path: 'reviews', component: BookingReviewsComponent },
    { path: 'seats', component: SeatSelectionContainerComponent },
    { path: 'checkout', component: CheckoutPageComponent },
    { path: 'payment', component: PaymentPageComponent },
    { path: 'payment/success', component: PaymentSuccessComponent }
  ]
}
```

---

## Build Status

✅ Build successful (48.5s)
✅ No TypeScript errors
✅ No Angular compilation errors
✅ All routes configured correctly
✅ State services properly provided and injected
