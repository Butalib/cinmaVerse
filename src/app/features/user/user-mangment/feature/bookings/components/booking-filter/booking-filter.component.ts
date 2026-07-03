import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IBookingFilters } from '../../interfaces/booking-filter.interface';
import { BookingStatus } from '../../interfaces/booking.interface';

@Component({
  selector: 'app-booking-filter',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="filter">
      <div class="filter__row">
        <div class="filter__field filter__field--search">
          <label for="booking-search" class="filter__label">Search</label>
          <div class="search-bar">
            <span class="material-symbols-outlined search-icon">search</span>
            <input
              id="booking-search"
              type="text"
              class="form-control"
              placeholder="Search by movie name..."
              [ngModel]="currentFilters().searchTerm"
              (ngModelChange)="onSearchChange($event)"
              aria-label="Search bookings by movie name"
            />
          </div>
        </div>

        <div class="filter__field">
          <label for="booking-status" class="filter__label">Status</label>
          <select
            id="booking-status"
            class="form-control"
            [ngModel]="currentFilters().status"
            (ngModelChange)="onStatusChange($event)"
            aria-label="Filter bookings by status"
          >
            <option [ngValue]="null">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Cancelled">Cancelled</option>
            <option value="Expired">Expired</option>
          </select>
        </div>

        <div class="filter__field">
          <label for="booking-date-from" class="filter__label">From</label>
          <input
            id="booking-date-from"
            type="date"
            class="form-control"
            [ngModel]="currentFilters().createdFrom"
            (ngModelChange)="onDateFromChange($event)"
            aria-label="Filter bookings from date"
          />
        </div>

        <div class="filter__field">
          <label for="booking-date-to" class="filter__label">To</label>
          <input
            id="booking-date-to"
            type="date"
            class="form-control"
            [ngModel]="currentFilters().createdTo"
            (ngModelChange)="onDateToChange($event)"
            aria-label="Filter bookings to date"
          />
        </div>

        <div class="filter__field filter__field--action">
          <button
            type="button"
            class="btn btn-ghost btn-sm"
            (click)="clearFilters.emit()"
            aria-label="Clear all filters"
          >
            <span class="material-symbols-outlined">filter_list_off</span>
            Clear
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .filter {
      padding: 1.25rem;
      background: var(--surface-container-low);
      border: 1px solid var(--ghost-border);
      border-radius: var(--radius-lg);
    }

    .filter__row {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      align-items: flex-end;
    }

    .filter__field {
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
      min-width: 0;
      flex: 1 1 10rem;
    }

    .filter__field--search {
      flex: 2 1 14rem;
    }

    .filter__field--action {
      flex: 0 0 auto;
      align-self: flex-end;
    }

    .filter__label {
      font-size: var(--text-label);
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--on-surface-variant);
    }

    @media (max-width: 768px) {
      .filter__row {
        flex-direction: column;
        gap: 0.75rem;
      }

      .filter__field,
      .filter__field--search {
        flex: 1 1 100%;
      }

      .filter__field--action {
        align-self: stretch;
      }

      .filter__field--action .btn {
        width: 100%;
        justify-content: center;
      }
    }
  `],
})
export class BookingFilterComponent {
  readonly currentFilters = input.required<IBookingFilters>();
  readonly searchChanged = output<string>();
  readonly filterChanged = output<Partial<IBookingFilters>>();
  readonly clearFilters = output<void>();

  onSearchChange(term: string): void {
    this.searchChanged.emit(term);
  }

  onStatusChange(status: BookingStatus | null): void {
    this.filterChanged.emit({ status });
  }

  onDateFromChange(date: string): void {
    this.filterChanged.emit({ createdFrom: date || null });
  }

  onDateToChange(date: string): void {
    this.filterChanged.emit({ createdTo: date || null });
  }
}
