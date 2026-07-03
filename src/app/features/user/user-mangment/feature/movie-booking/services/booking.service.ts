import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { ApiClientService } from '../../../../../../core/http/api-client.service';
import { CreateBookingRequest } from '../interfaces/seat.interface';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly apiClient = inject(ApiClientService);

  createBooking(request: CreateBookingRequest): Observable<unknown> {
    return this.apiClient.post<unknown, CreateBookingRequest>('/api/bookings', request);
  }
}
