// src/app/features/admin/services/employee.service.ts
import { Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { BaseRepository }    from '@core/repositories/base.repository';
import {
  AdminEmployee,
  CreateEmployeePayload,
  EmployeePerformanceResponse,
  PaginatedResponse,
} from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class EmployeeService extends BaseRepository<AdminEmployee> {
  protected override path = 'accounts/employees';

  override list(): Observable<PaginatedResponse<AdminEmployee>> {
    return this.http.get<PaginatedResponse<AdminEmployee>>(`${this.baseUrl}/`).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * GET /api/accounts/employees/performance/
   * Returns EmployeeDirectorySerializer output (summary + employees array).
   * Serialized by EmployeeDirectorySerializer in accounts/serializers.py,
   * then converted to camelCase by caseInterceptor.
   */
  getPerformance(): Observable<EmployeePerformanceResponse> {
    return this.http
      .get<EmployeePerformanceResponse>(`${this.baseUrl}/performance/`)
      .pipe(catchError(this.handleError));
  }

  createEmployee(payload: CreateEmployeePayload): Observable<AdminEmployee> {
    return this.http.post<AdminEmployee>(`${this.baseUrl}/`, payload).pipe(
      catchError(this.handleError)
    );
  }

  updateEmployee(id: number, payload: Partial<CreateEmployeePayload>): Observable<AdminEmployee> {
    return this.http.patch<AdminEmployee>(`${this.baseUrl}/${id}/`, payload).pipe(
      catchError(this.handleError)
    );
  }

  deleteEmployee(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/`).pipe(
      catchError(this.handleError)
    );
  }

  // Error responses bypass caseInterceptor — body keys remain snake_case.
  private handleError(error: HttpErrorResponse): Observable<never> {
    const message =
      error.error?.detail     ||
      error.error?.email?.[0] ||
      'Employee operation failed.';
    return throwError(() => new Error(message));
  }
}