// ============================================================
// FILE: src/app/features/admin/services/user.service.ts
// FIX: resetPassword() called this.signedRequest() which was removed from
//      BaseRepository in the previous session's fix.  Changed to http.post().
//      Also updated error handler to propagate Error objects (consistent with
//      how components now consume errors: err: Error).
// ============================================================
import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { BaseRepository } from '@core/repositories/base.repository';
import { AdminUser, CreateUserPayload, PaginatedResponse } from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class UserService extends BaseRepository<AdminUser> {
  protected override path = 'accounts/users';

  override list(): Observable<PaginatedResponse<AdminUser>> {
    return this.http.get<PaginatedResponse<AdminUser>>(`${this.baseUrl}/`).pipe(
      catchError(this.handleError)
    );
  }

  createUser(payload: CreateUserPayload): Observable<AdminUser> {
    return this.http.post<AdminUser>(`${this.baseUrl}/`, payload).pipe(
      catchError(this.handleError)
    );
  }

  updateUser(id: number, payload: Partial<CreateUserPayload>): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`${this.baseUrl}/${id}/`, payload).pipe(
      catchError(this.handleError)
    );
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/`).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * FIX: was this.signedRequest('POST', ...) — signedRequest was removed from
   * BaseRepository.  The signing interceptor handles auth-adjacent endpoints
   * automatically when needed.  Plain http.post is used here.
   */
  resetPassword(id: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/${id}/reset_password/`, {}).pipe(
      catchError(this.handleError)
    );
  }

  // Error responses bypass caseInterceptor — body keys remain snake_case.
  private handleError(error: HttpErrorResponse): Observable<never> {
    const message =
      error.error?.detail      ||
      error.error?.email?.[0]  ||
      'User operation failed.';
    return throwError(() => new Error(message));
  }
}