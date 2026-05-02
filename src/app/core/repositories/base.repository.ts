// src/app/core/repositories/base.repository.ts
import { inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';

/**
 * Base repository providing typed CRUD operations.
 *
 * Signing is handled ENTIRELY by the global `signingInterceptor`.
 * It covers the two Django-validated paths:
 *   - /accounts/auth/login/
 *   - /accounts/auth/change-password/
 *
 * All other endpoints do NOT require signatures and should use plain HTTP.
 * The previous pattern of signing ALL create/update/delete calls was wrong:
 *   - Django's RequestSigningMiddleware ignores signature headers on non-
 *     listed paths (no error, but wasteful and misleading).
 *   - It caused double-signing on login/change-password endpoints (both the
 *     interceptor AND the repository added headers, with the outer interceptor
 *     overwriting the inner one).
 *
 * Case conversion (camelCase ↔ snake_case) is handled by `caseInterceptor`.
 * Do NOT manually convert field names in repositories.
 */
export abstract class BaseRepository<T> {
  protected http = inject(HttpClient);
  protected abstract path: string;

  protected get baseUrl(): string {
    return `${environment.apiUrl}/${this.path}`;
  }

  // ── Standard CRUD ──────────────────────────────────────────────────────────

  list(
    params?: Record<string, string | number | boolean>,
  ): Observable<{ results: T[]; count?: number }> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          httpParams = httpParams.set(key, String(value));
        }
      });
    }
    return this.http.get<{ results: T[]; count?: number }>(
      this.baseUrl,
      { params: httpParams },
    );
  }

  get(id: number | string): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}/${id}/`);
  }

  /**
   * Plain POST — no manual signing.
   * Auth endpoints (login, change-password) are signed automatically
   * by `signingInterceptor` in the global HTTP pipeline.
   */
  create(payload: Partial<T>): Observable<T> {
    return this.http.post<T>(`${this.baseUrl}/`, payload);
  }

  update(id: number | string, payload: Partial<T>): Observable<T> {
    return this.http.patch<T>(`${this.baseUrl}/${id}/`, payload);
  }

  delete(id: number | string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/`);
  }

  // ── Convenience helpers ────────────────────────────────────────────────────

  /** PATCH a nested action, e.g. /main-tasks/5/assign/ */
  action<R = T>(
    id: number | string,
    actionPath: string,
    payload: Record<string, unknown> = {},
  ): Observable<R> {
    return this.http.patch<R>(
      `${this.baseUrl}/${id}/${actionPath}/`,
      payload,
    );
  }

  /** POST to a collection-level action, e.g. /main-tasks/dashboard/ */
  collectionPost<R>(
    actionPath: string,
    payload: Record<string, unknown> = {},
  ): Observable<R> {
    return this.http.post<R>(`${this.baseUrl}/${actionPath}/`, payload);
  }

  /** GET from a collection-level action, e.g. /main-tasks/stats/ */
  collectionGet<R>(
    actionPath: string,
    params?: Record<string, string | number | boolean>,
  ): Observable<R> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) {
          httpParams = httpParams.set(k, String(v));
        }
      });
    }
    return this.http.get<R>(
      `${this.baseUrl}/${actionPath}/`,
      { params: httpParams },
    );
  }
}