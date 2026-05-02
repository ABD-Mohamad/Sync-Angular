import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, from, switchMap, catchError, throwError, of } from 'rxjs';
import { RequestSigningService } from '@core/services/request-signing.service';

/**
 * Endpoints requiring HMAC-SHA256 request signatures.
 * Must match Django's RequestSigningMiddleware.SIGNED_PATHS exactly.
 */
const SIGNED_PATHS = [
  '/accounts/auth/login/',
  '/accounts/auth/change-password/',
];

/**
 * Determines if a request requires HMAC signing.
 */
function requiresSigning(req: HttpRequest<unknown>): boolean {
  if (req.method !== 'POST') return false;
  
  // Use URL constructor for proper pathname extraction
  try {
    const url = new URL(req.url, window.location.origin);
    return SIGNED_PATHS.some(path => url.pathname.endsWith(path));
  } catch {
    // Fallback for relative URLs
    return SIGNED_PATHS.some(path => req.url.includes(path));
  }
}

/**
 * HTTP interceptor that automatically adds HMAC signatures to sensitive requests.
 * 
 * This centralizes signing logic so individual repositories don't need to 
 * manually sign requests.
 * 
 * FIX: Properly handles null/undefined bodies and preserves request integrity.
 * The signature is computed on the exact payload that will be sent to the server.
 */
export const signingInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>, 
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
  
  if (!requiresSigning(req)) {
    return next(req);
  }

  const signingService = inject(RequestSigningService);
  
  // FIX: Handle body properly - preserve null/undefined, only convert object bodies
  // The signature must be computed on exactly what Django will receive
  let bodyToSign: Record<string, unknown> | undefined;
  
  if (req.body === null || req.body === undefined) {
    bodyToSign = undefined;
  } else if (typeof req.body === 'object' && !(req.body instanceof FormData) && !(req.body instanceof Blob)) {
    bodyToSign = req.body as Record<string, unknown>;
  } else {
    // For non-object bodies (strings, FormData, etc.), we can't sign them
    // This shouldn't happen for the signed endpoints which expect JSON
    console.warn('[SigningInterceptor] Cannot sign non-JSON body type:', typeof req.body);
    return next(req);
  }

  return from(signingService.signPayload(bodyToSign)).pipe(
    catchError((err: unknown) => {
      // FIX: Preserve original error for better debugging
      console.error('[SigningInterceptor] Failed to generate signature:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown signing error';
      return throwError(() => new Error(`Request signing failed: ${errorMessage}`));
    }),
    switchMap(({ signature, timestamp }) => {
      // FIX: Clone request with signature headers
      // Only set Content-Type if not already present and we have a body
      const headers: Record<string, string> = {
        'X-Signature': signature,
        'X-Timestamp': timestamp,
      };
      
      // Only add Content-Type if there's a body and it's not already set
      if (bodyToSign !== undefined && !req.headers.has('Content-Type')) {
        headers['Content-Type'] = 'application/json';
      }

      const signedReq = req.clone({
        setHeaders: headers,
        // FIX: Don't modify the body - use original body to avoid changing the request
        // The signing service already serialized bodyToSign for the signature,
        // but the actual HTTP request should send the original body
      });
      
      return next(signedReq);
    })
  );
};