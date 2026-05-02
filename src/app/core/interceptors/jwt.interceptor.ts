// src/app/core/interceptors/jwt.interceptor.ts
import {
  HttpInterceptorFn,
  HttpErrorResponse,
  HttpEvent,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { AuthService }    from '@core/services/auth.service';
import { AuthApiService } from '@features/auth/services/auth-api.service';

/**
 * Auth endpoints that must never trigger the refresh cycle.
 * Matching against the auth endpoint means we'd get an infinite 401 loop.
 */
const AUTH_ENDPOINT_PATTERNS = [
  '/accounts/auth/login/',
  '/accounts/auth/logout/',
  '/accounts/auth/refresh/',
  '/accounts/auth/change-password/',
];

function isAuthEndpoint(url: string): boolean {
  try {
    const pathname = new URL(url, window.location.origin).pathname;
    return AUTH_ENDPOINT_PATTERNS.some(p => pathname.endsWith(p));
  } catch {
    return AUTH_ENDPOINT_PATTERNS.some(p => url.includes(p));
  }
}

// ── Module-level refresh state ────────────────────────────────────────────────
// Using module-level state is intentional for functional interceptors:
// it survives across requests and prevents multiple simultaneous refreshes.
//
// callback type is () => void — the callback only needs to retry the request,
// it never receives or uses the token value.
let isRefreshing = false;
let refreshQueue: Array<() => void> = [];

/**
 * JWT interceptor — catches 401 responses and coordinates a single token
 * refresh, then retries all queued requests.
 *
 * The interceptor runs LAST in the pipeline (position 4) so the `req` it
 * receives has already been through credentialsInterceptor (withCredentials),
 * caseInterceptor (snake_case body), and signingInterceptor (HMAC headers).
 * Retrying `next(req)` correctly re-sends that fully-prepared request.
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const authApi     = inject(AuthApiService);   // ← was AuthRepository

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      // Only act on 401; let everything else propagate normally
      if (err.status !== 401) {
        return throwError(() => err);
      }

      // Auth endpoints handle their own 401s — do not intercept
      if (isAuthEndpoint(req.url)) {
        return throwError(() => err);
      }

      // ── Start a refresh if none is in flight ────────────────────────────────
      if (!isRefreshing) {
        isRefreshing = true;

        return authApi.refresh().pipe(   // ← was authRepo.refresh()
          switchMap(() => {
            // Refresh succeeded — drain the queue, then retry this request
            isRefreshing = false;
            drainQueue();
            return next(req);
          }),
          catchError(refreshErr => {
            // Refresh failed — drain queue (queued requests will error out
            // on their own retry attempts), then force logout
            isRefreshing = false;
            drainQueue();
            authService.logout();
            return throwError(() => refreshErr);
          }),
        );
      }

      // ── Another refresh is already in flight — queue this request ───────────
      return new Observable<HttpEvent<unknown>>(observer => {
        const retryCallback = (): void => {
          next(req).subscribe({
            next:     event => observer.next(event),
            error:    error => observer.error(error),
            complete: ()    => observer.complete(),
          });
        };
        refreshQueue.push(retryCallback);
      });
    }),
  );
};

/** Executes all queued retry callbacks and empties the queue. */
function drainQueue(): void {
  refreshQueue.forEach(cb => cb());
  refreshQueue = [];
}