// src/app/core/interceptors/case.interceptor.ts
import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpEvent,
  HttpResponse,
} from '@angular/common/http';
import { map } from 'rxjs';

/**
 * Bidirectional case conversion between Angular (camelCase) and Django (snake_case).
 *
 * REQUEST  : camelCase body  → snake_case  (before hitting the API)
 * RESPONSE : snake_case body → camelCase   (before reaching Angular components)
 *
 * Skips FormData and Blob payloads (file uploads must not be transformed).
 *
 * NOTE: HTTP *error* responses (4xx / 5xx) arrive as HttpErrorResponse which
 * is an error emission, not a next emission. The map() below only handles
 * next events (HttpResponse), so error bodies remain snake_case.
 * GlobalErrorHandler reads them in snake_case accordingly.
 */

// ── Key-string caches — avoid re-running regex on repeated keys ──────────────
const toCamelCache = new Map<string, string>();
const toSnakeCache = new Map<string, string>();

function toCamelCase(str: string): string {
  const cached = toCamelCache.get(str);
  if (cached !== undefined) return cached;
  const result = str.replace(/_([a-z])/g, (_, ch) => ch.toUpperCase());
  toCamelCache.set(str, result);
  return result;
}

function toSnakeCase(str: string): string {
  const cached = toSnakeCache.get(str);
  if (cached !== undefined) return cached;
  const result = str.replace(/[A-Z]/g, ch => `_${ch.toLowerCase()}`);
  toSnakeCache.set(str, result);
  return result;
}

/**
 * Recursively transforms all object keys using the given transformer.
 *
 * FIX: `seen` WeakSet is populated BEFORE recursing into children so that
 * any duplicate object references encountered later are correctly short-
 * circuited (prevents infinite loops on circular structures and avoids
 * processing the same sub-object twice).
 *
 * Skips File, Blob, and Date instances — they carry no keys to transform.
 */
function transformKeys(
  obj    : unknown,
  fn     : (key: string) => string,
  seen   : WeakSet<object> = new WeakSet(),
): unknown {
  // Primitives, null, undefined — return as-is
  if (obj === null || obj === undefined || typeof obj !== 'object') return obj;

  // Skip non-plain objects that must not be mutated
  if (obj instanceof File || obj instanceof Blob || obj instanceof Date) {
    return obj;
  }

  // Circular-reference / duplicate-reference guard — register BEFORE recursing
  if (seen.has(obj)) return obj;
  seen.add(obj);

  // Arrays — recurse into elements (keys are numeric, no transformation)
  if (Array.isArray(obj)) {
    return obj.map(item => transformKeys(item, fn, seen));
  }

  // Plain objects — transform keys and recurse into values
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    result[fn(key)] = transformKeys(value, fn, seen);
  }
  return result;
}

// ── Interceptor ──────────────────────────────────────────────────────────────

export const caseInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
) => {
  // Skip file/binary uploads — FormData key names must not be transformed
  if (req.body instanceof FormData || req.body instanceof Blob) {
    return next(req);
  }

  // Transform outgoing body: camelCase → snake_case
  let outgoing = req;
  if (req.body && typeof req.body === 'object') {
    outgoing = req.clone({ body: transformKeys(req.body, toSnakeCase) });
  }

  return next(outgoing).pipe(
    map((event: HttpEvent<unknown>) => {
      // Only HttpResponse carries a body that belongs to us;
      // HttpErrorResponse is an error emission and never reaches this map.
      if (
        event instanceof HttpResponse &&
        event.body &&
        typeof event.body === 'object'
      ) {
        return event.clone({
          body: transformKeys(event.body, toCamelCase),
        });
      }
      return event;
    }),
  );
};