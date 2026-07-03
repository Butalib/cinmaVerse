import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map, of, tap } from 'rxjs';
import { API_BASE_URL } from '../../config/api.config';
import { CurrentUser } from '../auth.models';
import { AuthResponse, AuthUser } from '../models/auth-response';
import { LoginRequest } from '../models/login-request';
import { RegisterRequest } from '../models/register-request';
import { decodeJwtPayload, extractRoleFromPayload, readStringClaim } from '../utils/jwt.util';
import { AuthStateService } from './auth-state.service';
import { TokenService } from './token.service';

const ADMIN_ROLES = ['admin', 'administrator', 'superadmin'];
const USER_ROLES = ['user', 'regularuser'];

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenService = inject(TokenService);
  private readonly authState = inject(AuthStateService);

  readonly currentUser$ = this.authState.currentUser$.pipe(
    map((user) => this.toCurrentUser(user)),
  );

  constructor() {
    console.log('[AuthService] Constructor - checking for existing token');
    const token = this.tokenService.getToken();
    console.log('[AuthService] Token exists:', !!token);
    if (token) {
      console.log('[AuthService] Restoring user from token');
      const userFromToken = this.userFromToken(token);
      console.log('[AuthService] User from token:', userFromToken);
      this.authState.setAuthenticated(true);
      this.authState.setCurrentUser(userFromToken);
      console.log('[AuthService] Restored currentUserValue:', this.authState.currentUserValue);
    }
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_BASE_URL}/api/auth/login`, request).pipe(
      tap((response) => {
        console.log('[AuthService] Login Response:', response);
        const token = this.getResponseToken(response);

        if (token) {
          console.log('[AuthService] Saving Token');
          this.tokenService.saveToken(token);
          this.authState.setAuthenticated(true);
          
          const user = response.user ?? this.userFromToken(token) ?? this.userFromResponse(response);
          console.log('[AuthService] Setting Current User:', user);
          this.authState.setCurrentUser(user);
          
          console.log('[AuthService] Current User Subject Value:', this.authState.currentUserValue);
        }
      }),
    );
  }

  register(request: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_BASE_URL}/api/auth/register`, request);
  }

  logout(): void {
    this.tokenService.removeToken();
    this.authState.clear();
  }

  isAuthenticated(): boolean {
    return this.authState.isAuthenticatedValue || this.tokenService.isLoggedIn();
  }

  isAuthenticated$(): Observable<boolean> {
    return this.authState.isAuthenticated$;
  }

  loadMe(): Observable<CurrentUser | null> {
    return of(this.toCurrentUser(this.authState.currentUserValue));
  }

  getCurrentRole(): string | null {
    const stateRole = this.authState.currentUserValue?.role;
    if (stateRole) {
      return stateRole;
    }

    const token = this.tokenService.getToken();
    const payload = decodeJwtPayload(token);
    if (!payload) {
      return null;
    }

    return extractRoleFromPayload(payload);
  }

  isAdmin(): boolean {
    return ADMIN_ROLES.includes(this.getCurrentRole()?.toLowerCase() ?? '');
  }

  isUser(): boolean {
    return USER_ROLES.includes(this.getCurrentRole()?.toLowerCase() ?? '');
  }

  private getResponseToken(response: AuthResponse): string | null {
    return response.token ?? response.accessToken ?? null;
  }

  private userFromResponse(response: AuthResponse): AuthUser | null {
    if (!response.userId && !response.email && !response.role) {
      return null;
    }

    return {
      id: response.userId,
      email: response.email,
      role: response.role,
    };
  }

  private toCurrentUser(user: AuthUser | null): CurrentUser | null {
    if (!user?.email && !user?.role && !user?.id) {
      return null;
    }

    return {
      id: user.id ?? '',
      email: user.email ?? '',
      role: user.role ?? '',
    };
  }

  private userFromToken(token: string): AuthUser | null {
    const payload = decodeJwtPayload(token);
    if (!payload) {
      return null;
    }

    return {
      id: readStringClaim(payload, 'sub') ?? 
          readStringClaim(payload, 'nameid') ??
          readStringClaim(payload, 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier') ?? 
          undefined,
      email: readStringClaim(payload, 'email') ?? 
             readStringClaim(payload, 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress') ?? 
             undefined,
      firstName:
        readStringClaim(payload, 'firstName') ??
        readStringClaim(payload, 'given_name') ??
        readStringClaim(payload, 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname') ??
        undefined,
      lastName:
        readStringClaim(payload, 'lastName') ??
        readStringClaim(payload, 'family_name') ??
        readStringClaim(payload, 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname') ??
        undefined,
      role: extractRoleFromPayload(payload) ?? undefined,
    };
  }
}
