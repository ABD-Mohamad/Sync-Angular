// src/app/features/auth/services/auth-api.service.ts
//
// Replaces auth.repository.ts entirely.
//
// Extends BaseRepository so all HTTP plumbing (HttpClient injection,
// baseUrl construction, collectionPost/collectionGet helpers) is inherited.
// This service only defines what is auth-specific:
//   • the API path segment
//   • the four auth operations (login, refresh, logout, changePassword)
//   • the auth-domain error handler
//
// ── URL resolution ────────────────────────────────────────────────────────────
//   BaseRepository.baseUrl  = `${environment.apiUrl}/${this.path}`
//                           = `${environment.apiUrl}/accounts/auth`
//
//   collectionPost('login',           ...) → POST …/accounts/auth/login/
//   collectionPost('refresh',         ...) → POST …/accounts/auth/refresh/
//   collectionPost('logout',          ...) → POST …/accounts/auth/logout/
//   collectionPost('change-password', ...) → POST …/accounts/auth/change-password/
//
// ── Interceptor responsibilities (unchanged) ──────────────────────────────────
//   credentialsInterceptor — withCredentials: true  (CSRF + refresh cookie)
//   caseInterceptor        — camelCase ↔ snake_case conversion
//   signingInterceptor     — HMAC signs login + change-password automatically
//   jwtInterceptor         — handles 401 / token refresh cycle
//
// ── Error note ───────────────────────────────────────────────────────────────
//   4xx/5xx responses arrive as HttpErrorResponse (error channel), which
//   bypasses caseInterceptor's map().  handleError therefore reads snake_case
//   keys (detail, non_field_errors) directly from error.error.

import { Injectable }                       from '@angular/core';
import { HttpErrorResponse }                from '@angular/common/http';
import { Observable, throwError }           from 'rxjs';
import { catchError }                       from 'rxjs/operators';

import { BaseRepository }                   from '@core/repositories/base.repository';
import { LoginResponse, ChangePasswordPayload } from '../models/auth-response.model';

@Injectable({ providedIn: 'root' })
export class AuthApiService extends BaseRepository<LoginResponse> {

  // BaseRepository uses this to build: `${environment.apiUrl}/accounts/auth`
  protected override path = 'accounts/auth';

  // ── Auth operations ───────────────────────────────────────────────────────

  /**
   * Login.
   * HMAC signature added automatically by signingInterceptor.
   * Credentials cookie sent automatically by credentialsInterceptor.
   */
  login(email: string, password: string): Observable<LoginResponse> {
    return this.collectionPost<LoginResponse>('login', { email, password })
      .pipe(catchError(err => this.handleError(err)));
  }

  /**
   * Silent token refresh.
   * The HttpOnly refresh cookie is forwarded by credentialsInterceptor.
   * Called exclusively by jwtInterceptor — do not call from components.
   */
  refresh(): Observable<void> {
    return this.collectionPost<void>('refresh', {})
      .pipe(catchError(err => this.handleError(err)));
  }

  /**
   * Server-side session termination.
   * Clears the HttpOnly access + refresh cookies on the Django side.
   */
  logout(): Observable<void> {
    return this.collectionPost<void>('logout', {})
      .pipe(catchError(err => this.handleError(err)));
  }

  /**
   * Change password.
   * HMAC signature added automatically by signingInterceptor.
   * caseInterceptor converts the camelCase payload → snake_case for Django.
   */
  changePassword(payload: ChangePasswordPayload): Observable<void> {
    return this.collectionPost<void>('change-password', payload as unknown as Record<string, unknown>)
      .pipe(catchError(err => this.handleError(err)));
  }

  // ── Error handling ────────────────────────────────────────────────────────
  // Error responses bypass caseInterceptor → body keys remain snake_case.

  private handleError(error: HttpErrorResponse): Observable<never> {
    let message = 'An authentication error occurred.';

    if (error.error?.detail) {
      message = error.error.detail;
    } else if (error.error?.non_field_errors?.length) {
      message = error.error.non_field_errors[0];
    } else if (error.status === 0) {
      message = 'Unable to connect to server. Please check your connection.';
    } else if (error.status === 401) {
      message = 'Invalid credentials. Please try again.';
    } else if (error.status === 403) {
      message = error.error?.detail ?? 'Access denied.';
    }

    return throwError(() => new Error(message));
  }
}