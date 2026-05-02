// src/app/core/models/error.model.ts
/**
 * Error response shapes returned by Django REST Framework.
 *
 * IMPORTANT — these use snake_case because HTTP error responses (4xx/5xx)
 * are thrown as HttpErrorResponse, which bypasses the caseInterceptor's
 * map() operator (map only runs on next/success events, not errors).
 * GlobalErrorHandler reads these fields directly from the error body.
 *
 * DRF validation error format (HTTP 400):
 * {
 *   "email":    ["This email is already registered."],
 *   "password": ["This field may not be blank."],
 *   "non_field_errors": ["Unable to log in with provided credentials."]
 * }
 *
 * DRF/custom detail error format:
 * {
 *   "detail": "Authentication credentials were not provided.",
 *   "code":   "not_authenticated"
 * }
 */

/** Field-level validation errors — keys are field names, values are message arrays. */
export type DjangoFieldErrors = Record<string, string[]>;

/**
 * All possible shapes of a Django/DRF error response body.
 * The index signature handles arbitrary field-level errors at the top level.
 */
export interface DjangoErrorResponse {
  /** Human-readable message for non-field errors (DRF standard). */
  detail?: string;

  /** Machine-readable error code from custom middleware or DRF. */
  code?: string;

  /** DRF cross-field / non-field validation errors. */
  non_field_errors?: string[];

  /**
   * Arbitrary field-level errors at the top level.
   * e.g. { email: ["Already in use."], password: ["Too short."] }
   * Index signature lets us iterate without casting.
   */
  [fieldName: string]: string | string[] | undefined;
}

/** Structured error used internally after parsing DjangoErrorResponse. */
export interface ApiError extends Error {
  statusCode      : number;
  detail          : string;
  code?           : string;
  fieldErrors?    : DjangoFieldErrors;
}

export class ApiErrorImpl extends Error implements ApiError {
  statusCode  : number;
  detail      : string;
  code?       : string;
  fieldErrors?: DjangoFieldErrors;

  constructor(
    message    : string,
    statusCode : number,
    detail     : string,
    code?      : string,
    fieldErrors?: DjangoFieldErrors,
  ) {
    super(message);
    this.name       = 'ApiError';
    this.statusCode  = statusCode;
    this.detail      = detail;
    this.code        = code;
    this.fieldErrors = fieldErrors;
  }
}

/** Type guard. */
export function isApiError(error: unknown): error is ApiError {
  return (
    error instanceof ApiErrorImpl ||
    (typeof error === 'object' && error !== null && 'statusCode' in error)
  );
}

/**
 * Extracts the first human-readable error message from a DRF error body.
 *
 * Priority:
 *  1. non_field_errors[0]
 *  2. First field-level error from any field
 *  3. detail
 *  4. Fallback string
 */
export function extractFirstError(
  body: DjangoErrorResponse | null | undefined,
  fallback = 'An unexpected error occurred.',
): string {
  if (!body) return fallback;

  if (body.non_field_errors?.length) {
    return body.non_field_errors[0];
  }

  // Scan top-level field errors (DRF standard format)
  for (const key of Object.keys(body)) {
    if (key === 'detail' || key === 'code') continue;
    const val = body[key];
    if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'string') {
      return `${key}: ${val[0]}`;
    }
  }

  return body.detail ?? fallback;
}

/**
 * Collects ALL field-level errors from a DRF response body.
 * Returns null when there are no field errors.
 */
export function extractFieldErrors(
  body: DjangoErrorResponse | null | undefined,
): DjangoFieldErrors | null {
  if (!body) return null;

  const errors: DjangoFieldErrors = {};

  for (const key of Object.keys(body)) {
    if (key === 'detail' || key === 'code') continue;
    const val = body[key];
    if (Array.isArray(val) && val.every(v => typeof v === 'string')) {
      errors[key] = val as string[];
    }
  }

  return Object.keys(errors).length > 0 ? errors : null;
}