import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

import { BookingStateService } from '../../state/booking-state.service';
import { PaymentService } from '../../services/payment.service';
import { MovieInfo, ShowtimeInfo, Seat } from '../../interfaces/seat.interface';

type PaymentStatus = 'idle' | 'creating' | 'ready' | 'confirming' | 'success' | 'error';

@Component({
  selector: 'app-payment-page',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="payment-page">
      @if (isValidating()) {
        <div class="payment-page__loading">
          <div class="spinner"></div>
          <p>Validating booking...</p>
        </div>
      } @else if (!isBookingValid()) {
        <div class="payment-page__error">
          <div class="error-card">
            <span class="material-symbols-outlined">error</span>
            <h2>Invalid Booking</h2>
            <p>Missing booking information. Please complete the checkout process first.</p>
            <button class="btn btn-primary" (click)="redirectToCheckout()">
              Return to Checkout
            </button>
          </div>
        </div>
      } @else {
        <div class="payment-page__content">
          <div class="payment-summary">
            <h1>Payment</h1>

            <div class="summary-card">
              <div class="summary-section">
                <h3>Movie</h3>
                <div class="summary-item">
                  <span class="label">Title</span>
                  <span class="value">{{ movie()?.movieName }}</span>
                </div>
                @if (movie()?.movieDuration) {
                  <div class="summary-item">
                    <span class="label">Duration</span>
                    <span class="value">{{ movie()?.movieDuration }}</span>
                  </div>
                }
              </div>

              <div class="summary-section">
                <h3>Showtime</h3>
                <div class="summary-item">
                  <span class="label">Cinema</span>
                  <span class="value">{{ showtime()?.branchName }}</span>
                </div>
                <div class="summary-item">
                  <span class="label">Hall</span>
                  <span class="value">{{ showtime()?.hallNumber }} ({{ showtime()?.hallType }})</span>
                </div>
                <div class="summary-item">
                  <span class="label">Date & Time</span>
                  <span class="value">{{ formatShowtime(showtime()?.showStartTime) }}</span>
                </div>
              </div>

              <div class="summary-section">
                <h3>Seats</h3>
                <div class="summary-item">
                  <span class="label">Selected</span>
                  <span class="value">{{ seatLabels() }}</span>
                </div>
                <div class="summary-item">
                  <span class="label">Quantity</span>
                  <span class="value">{{ seats().length }}</span>
                </div>
              </div>

              <div class="summary-section summary-total">
                <div class="summary-item">
                  <span class="label">Total Amount</span>
                  <span class="value">{{ total() | currency:'EGP':'symbol':'1.2-2' }}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="payment-actions">
            @if (status() === 'creating') {
              <div class="status-message">
                <div class="spinner"></div>
                <p>Creating payment intent...</p>
              </div>
            }

            @if (status() === 'confirming') {
              <div class="status-message">
                <div class="spinner"></div>
                <p>Processing payment...</p>
              </div>
            }

            @if (status() === 'error' && errorMessage()) {
              <div class="error-banner">
                <span class="material-symbols-outlined">error</span>
                <p>{{ errorMessage() }}</p>
              </div>
            }

            @if (status() === 'ready' || status() === 'error') {
              <button
                class="btn btn-primary btn-lg"
                [disabled]="status() === 'confirming' || isForbidden()"
                (click)="confirmPayment()">
                @if (status() === 'confirming') {
                  <span class="spinner-small"></span>
                }
                Confirm Payment
              </button>
            }

            @if (status() === 'error' && !isForbidden()) {
              <button
                class="btn btn-secondary"
                (click)="retryCreateIntent()">
                Retry
              </button>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .payment-page {
        min-height: 100vh;
        padding: var(--spacing-2xl) var(--spacing-lg);
        background: var(--color-background);
      }

      .payment-page__loading,
      .payment-page__error {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 60vh;
      }

      .payment-page__content {
        max-width: 800px;
        margin: 0 auto;
      }

      .payment-summary h1 {
        font-size: var(--text-3xl);
        font-weight: 700;
        margin-bottom: var(--spacing-xl);
        color: var(--color-text-primary);
      }

      .summary-card {
        background: var(--color-surface);
        border-radius: var(--radius-lg);
        padding: var(--spacing-xl);
        box-shadow: var(--shadow-md);
        margin-bottom: var(--spacing-xl);
      }

      .summary-section {
        padding: var(--spacing-lg) 0;
        border-bottom: 1px solid var(--color-border);
      }

      .summary-section:first-child {
        padding-top: 0;
      }

      .summary-section:last-child {
        border-bottom: none;
        padding-bottom: 0;
      }

      .summary-section h3 {
        font-size: var(--text-lg);
        font-weight: 600;
        margin-bottom: var(--spacing-md);
        color: var(--color-text-primary);
      }

      .summary-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: var(--spacing-sm) 0;
      }

      .summary-item .label {
        font-size: var(--text-base);
        color: var(--color-text-secondary);
      }

      .summary-item .value {
        font-size: var(--text-base);
        font-weight: 500;
        color: var(--color-text-primary);
        text-align: right;
      }

      .summary-total {
        background: var(--color-surface-variant);
        margin: var(--spacing-lg) calc(-1 * var(--spacing-xl)) calc(-1 * var(--spacing-xl));
        padding: var(--spacing-xl);
        border-radius: 0 0 var(--radius-lg) var(--radius-lg);
      }

      .summary-total .label {
        font-size: var(--text-lg);
        font-weight: 600;
      }

      .summary-total .value {
        font-size: var(--text-xl);
        font-weight: 700;
        color: var(--color-primary);
      }

      .payment-actions {
        display: flex;
        flex-direction: column;
        gap: var(--spacing-md);
      }

      .status-message {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--spacing-md);
        padding: var(--spacing-lg);
        background: var(--color-surface);
        border-radius: var(--radius-md);
      }

      .status-message p {
        margin: 0;
        color: var(--color-text-secondary);
      }

      .error-banner {
        display: flex;
        align-items: center;
        gap: var(--spacing-md);
        padding: var(--spacing-lg);
        background: var(--color-error-bg);
        border: 1px solid var(--color-error);
        border-radius: var(--radius-md);
        color: var(--color-error);
      }

      .error-banner p {
        margin: 0;
        flex: 1;
      }

      .error-card {
        text-align: center;
        padding: var(--spacing-2xl);
        background: var(--color-surface);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-lg);
        max-width: 500px;
      }

      .error-card .material-symbols-outlined {
        font-size: 64px;
        color: var(--color-error);
        margin-bottom: var(--spacing-lg);
      }

      .error-card h2 {
        font-size: var(--text-2xl);
        margin-bottom: var(--spacing-md);
        color: var(--color-text-primary);
      }

      .error-card p {
        color: var(--color-text-secondary);
        margin-bottom: var(--spacing-xl);
      }

      .spinner {
        width: 40px;
        height: 40px;
        border: 3px solid var(--color-border);
        border-top-color: var(--color-primary);
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }

      .spinner-small {
        display: inline-block;
        width: 16px;
        height: 16px;
        border: 2px solid var(--color-border);
        border-top-color: var(--color-primary);
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
        margin-right: var(--spacing-sm);
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      .btn {
        padding: var(--spacing-md) var(--spacing-xl);
        border-radius: var(--radius-md);
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
        border: none;
        font-size: var(--text-base);
      }

      .btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .btn-primary {
        background: var(--color-primary);
        color: white;
      }

      .btn-primary:hover:not(:disabled) {
        background: var(--color-primary-dark);
      }

      .btn-secondary {
        background: transparent;
        color: var(--color-primary);
        border: 2px solid var(--color-primary);
      }

      .btn-secondary:hover:not(:disabled) {
        background: var(--color-primary);
        color: white;
      }

      .btn-lg {
        padding: var(--spacing-lg) var(--spacing-2xl);
        font-size: var(--text-lg);
      }

      @media (max-width: 768px) {
        .payment-page {
          padding: var(--spacing-lg) var(--spacing-md);
        }

        .summary-card {
          padding: var(--spacing-lg);
        }

        .summary-total {
          margin: var(--spacing-lg) calc(-1 * var(--spacing-lg)) calc(-1 * var(--spacing-lg));
          padding: var(--spacing-lg);
        }
      }
    `,
  ],
})
export class PaymentPage implements OnInit {
  private readonly router = inject(Router);
  private readonly bookingState = inject(BookingStateService);
  private readonly paymentService = inject(PaymentService);

  private readonly _status = signal<PaymentStatus>('idle');
  private readonly _errorMessage = signal<string | null>(null);
  private readonly _paymentIntentId = signal<string | null>(null);
  private readonly _isForbidden = signal(false);
  private readonly _isValidating = signal(true);

  readonly status = this._status.asReadonly();
  readonly errorMessage = this._errorMessage.asReadonly();
  readonly isForbidden = this._isForbidden.asReadonly();
  readonly isValidating = this._isValidating.asReadonly();

  readonly movie = this.bookingState.movie;
  readonly showtime = this.bookingState.selectedShowtime;
  readonly seats = this.bookingState.selectedSeats;
  readonly total = this.bookingState.total;
  readonly bookingId = this.bookingState.bookingId;
  readonly userId = this.bookingState.userId;

  readonly isBookingValid = computed(() => {
    return this.bookingId() !== null && this.userId() !== null;
  });

  readonly seatLabels = computed(() => {
    return this.seats()
      .map((seat) => seat.seatLabel)
      .join(', ');
  });

  ngOnInit(): void {
    if (!this.isBookingValid()) {
      this._isValidating.set(false);
      return;
    }

    this._isValidating.set(false);
    this.createPaymentIntent();
  }

  private createPaymentIntent(): void {
    const bookingId = this.bookingId();
    const userId = this.userId();
    const total = this.total();

    if (bookingId === null || userId === null) {
      return;
    }

    const requestBody = {
      bookingId,
      amount: total,
      currency: 'EGP',
      paymentMethodType: 'Card',
    };

    console.log('[PaymentPage] Creating payment intent...');
    console.log('[PaymentPage] userId:', userId);
    console.log('[PaymentPage] Request body:', requestBody);

    this._status.set('creating');
    this._errorMessage.set(null);
    this._isForbidden.set(false);

    this.paymentService
      .createIntent(userId, requestBody)
      .subscribe({
        next: (response) => {
          console.log('[PaymentPage] Payment intent created:', response);
          this._paymentIntentId.set(response.paymentIntentId);
          this._status.set('ready');
        },
        error: (error: HttpErrorResponse) => {
          console.error('[PaymentPage] Payment intent failed:', error);
          console.error('[PaymentPage] Status:', error.status);
          console.error('[PaymentPage] Error body:', error.error);
          if (error.status === 403) {
            this._isForbidden.set(true);
            this._errorMessage.set(
              'Payment authorization failed. Please contact support or try a different payment method.'
            );
          } else {
            this._errorMessage.set(
              'Failed to create payment intent. Please try again.'
            );
          }
          this._status.set('error');
        },
      });
  }

  confirmPayment(): void {
    const bookingId = this.bookingId();
    const userId = this.userId();
    const paymentIntentId = this._paymentIntentId();

    if (bookingId === null || userId === null || paymentIntentId === null) {
      return;
    }

    const requestBody = {
      bookingId,
      paymentIntentId,
    };

    console.log('[PaymentPage] Confirming payment...');
    console.log('[PaymentPage] userId:', userId);
    console.log('[PaymentPage] Request body:', requestBody);

    this._status.set('confirming');
    this._errorMessage.set(null);

    this.paymentService
      .confirm(userId, requestBody)
      .subscribe({
        next: (response) => {
          console.log('[PaymentPage] Payment confirmed:', response);
          this._status.set('success');
          const movieId = this.movie()?.movieId;
          if (movieId) {
            this.router.navigate(['/movie-booking', movieId, 'success']);
          }
        },
        error: (error: HttpErrorResponse) => {
          console.error('[PaymentPage] Payment confirmation failed:', error);
          console.error('[PaymentPage] Status:', error.status);
          console.error('[PaymentPage] Error body:', error.error);
          this._errorMessage.set(
            'Payment confirmation failed. Please try again or contact support.'
          );
          this._status.set('error');
        },
      });
  }

  retryCreateIntent(): void {
    this.createPaymentIntent();
  }

  redirectToCheckout(): void {
    const movieId = this.movie()?.movieId;
    if (movieId) {
      this.router.navigate(['/movie-booking', movieId, 'seat-selection']);
    } else {
      this.router.navigate(['/']);
    }
  }

  formatShowtime(showtime: string | undefined): string {
    if (!showtime) return '';
    const date = new Date(showtime);
    return date.toLocaleString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
