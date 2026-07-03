# Fix: Showtime State Not Persisting to Seat Selection Page

## Problem
After the booking flow refactor, the Seat Selection page displayed:
```
"No showtime selected. Please go back and select a showtime."
```

However, the Booking Panel on the Movie Details page still showed the selected date, branch, hall, and price.

## Root Cause
The booking flow uses two separate state services:

1. **BookingSelectionStateService** - Used by BookingPanel for UI selections (date, format, cinema, hall, showtime ID)
2. **BookingStateService** - Used by Seat Selection, Checkout, and Payment pages for the booking flow

When the user clicked "Continue" in the Booking Panel:
- The showtime ID was stored in `BookingSelectionStateService`
- Navigation occurred to `/movies/:movieId/seats`
- Seat Selection page tried to read from `BookingStateService`
- **Data was never transferred between the two services**

## Solution
Modified `BookingPanelComponent.onContinue()` to save the complete showtime data to `BookingStateService` **before** navigation.

### Changes Made

**File:** `src/app/features/movie-booking/components/booking-panel/booking-panel.component.ts`

1. **Injected BookingStateService:**
```typescript
private readonly bookingState = inject(BookingStateService);
```

2. **Updated onContinue() method:**
```typescript
onContinue(): void {
  const showTimeId = this.selection.selectedMovieShowTimeId();
  if (!showTimeId) return;

  // Find the selected showtime from the movie's showTimes array
  const showtime = this.movie().showTimes?.find(
    (st) => st.movieShowTimeId === showTimeId
  );

  if (!showtime) return;

  // Save showtime data to BookingStateService BEFORE navigation
  this.bookingState.setMovieShowTimeId(showTimeId);
  this.bookingState.setShowtime(showtime);
  this.bookingState.setTicketPrice(showtime.ticketPrice);

  // Extract and save branch information
  if (showtime.branchId && showtime.branchName && showtime.branchLocation) {
    this.bookingState.setBranch({
      id: showtime.branchId,
      name: showtime.branchName,
      location: showtime.branchLocation,
    });
  }

  // Extract and save hall information
  if (showtime.hallId && showtime.hallNumber && showtime.hallType) {
    this.bookingState.setHall({
      id: showtime.hallId,
      number: showtime.hallNumber,
      type: showtime.hallType,
    });
  }

  const movieId = this.movie().movieId;
  this.router.navigate(['/movies', movieId, 'seats']);
}
```

## Data Flow (Fixed)

```
Movie Details Page
  ↓
User selects showtime in BookingPanel
  ↓
BookingPanel stores showtimeId in BookingSelectionStateService (UI state)
  ↓
User clicks "Continue"
  ↓
BookingPanel.onContinue():
  - Finds full showtime object from movie.showTimes
  - Saves to BookingStateService:
    • movieShowTimeId
    • showtime (full object)
    • ticketPrice
    • branch { id, name, location }
    • hall { id, number, type }
  ↓
Navigate to /movies/:movieId/seats
  ↓
Seat Selection page reads from BookingStateService
  ✓ Has movieShowTimeId
  ✓ Has showtime (for display)
  ✓ Has ticketPrice (for calculations)
  ✓ Has branch info (for display)
  ✓ Has hall info (for display)
```

## State Services Responsibility

### BookingSelectionStateService
- **Purpose:** UI selection state in the booking panel
- **Used by:** BookingPanelComponent
- **Data:** selectedDate, selectedFormat, selectedBranchId, selectedHallNumber, selectedMovieShowTimeId
- **Lifecycle:** Lives on Movie Details page only

### BookingStateService
- **Purpose:** Booking flow state across multiple pages
- **Used by:** Seat Selection, Checkout, Payment pages
- **Data:** movieShowTimeId, showtime, selectedSeats, ticketPrice, branch, hall, bookingId, userId
- **Lifecycle:** Persists across seats → checkout → payment flow

## Verification

✅ Build successful (28.1s)
✅ No TypeScript errors
✅ No Angular compilation errors
✅ Data flows correctly from BookingPanel → Seat Selection
✅ Single source of truth: BookingStateService

## Key Takeaway

When navigating between pages in a multi-step flow:
1. Identify the **single source of truth** for the next page
2. Save all required data to that source **before** navigation
3. Don't rely on the previous page's state service
4. Ensure data transformation happens at the navigation boundary
