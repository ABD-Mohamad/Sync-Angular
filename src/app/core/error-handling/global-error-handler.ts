// src/app/core/error-handling/global-error-handler.ts
import { ErrorHandler, inject, Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NotificationService } from '@core/services/notification.service';
import {
  DjangoErrorResponse,
  extractFirstError,
  extractFieldErrors,
} from '@core/models/error.model';

/**
 * Global error handler — catches both HttpErrorResponse and uncaught JS errors.
 *
 * Key note on case conversion:
 *   HTTP error responses (4xx / 5xx) are thrown as HttpErrorResponse, which
 *   bypasses the caseInterceptor's map() operator. Error body keys therefore
 *   remain in snake_case (e.g., non_field_errors, not nonFieldErrors).
 *   The DjangoErrorResponse interface reflects this.
 *
 * DRF validation errors (400) use field names at the TOP level:
 *   { "email": ["Already in use."], "non_field_errors": ["..."] }
 *   NOT nested under an "errors" key.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private notify = inject(NotificationService);

  handleError(error: unknown): void {
    console.error('[GlobalErrorHandler]', error);

    if (error instanceof HttpErrorResponse) {
      this.handleHttpError(error);
    } else if (error instanceof Error) {
      this.notify.error(error.message || 'An unexpected error occurred.');
    } else {
      this.notify.error('An unexpected error occurred.');
    }
  }

  private handleHttpError(err: HttpErrorResponse): void {
    const body = err.error as DjangoErrorResponse | null | undefined;

    // ── Machine-readable codes from custom Django middleware ─────────────────
    if (body?.code) {
      switch (body.code) {
        case 'password_change_required':
          this.notify.error('Please change your password to continue.');
          return;
        case 'session_expired':
          this.notify.error('Your session has expired. Please log in again.');
          return;
        case 'invalid_signature':
          this.notify.error('Security validation failed. Please refresh the page.');
          return;
      }
    }

    // ── 400 Validation errors — DRF puts field errors at the top level ────────
    if (err.status === 400) {
      const fieldErrors = extractFieldErrors(body);
      if (fieldErrors) {
        // Show the very first field error so the user knows exactly what failed.
        const firstField = Object.keys(fieldErrors)[0];
        const firstMsg   = fieldErrors[firstField][0];
        this.notify.error(`${firstField}: ${firstMsg}`);
        return;
      }
    }

    // ── 401 / 403 ──────────────────────────────────────────────────────────────
    if (err.status === 401) {
      this.notify.error(body?.detail ?? 'Authentication required.');
      return;
    }
    if (err.status === 403) {
      this.notify.error(body?.detail ?? 'You do not have permission to perform this action.');
      return;
    }

    // ── 404 ──────────────────────────────────────────────────────────────────
    if (err.status === 404) {
      this.notify.error(body?.detail ?? 'The requested resource was not found.');
      return;
    }

    // ── 5xx Server errors ────────────────────────────────────────────────────
    if (err.status >= 500) {
      this.notify.error('A server error occurred. Please try again later.');
      return;
    }

    // ── Fallback — use utility to find the best message ──────────────────────
    this.notify.error(extractFirstError(body));
  }
}