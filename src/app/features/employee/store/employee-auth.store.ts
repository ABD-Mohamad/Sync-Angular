// src/app/features/employee-auth/store/employee-auth.store.ts
//
// Separate signal store for the Employee account type.
//
// Architecture note:
//   Django EmployeeJWTAuthentication returns (None, token) — request.user is
//   AnonymousUser.  The JWT payload carries  { type: 'employee', employee_id, ... }.
//   The Angular EmployeeJWTInterceptor attaches the Bearer token from httpOnly
//   cookie (or localStorage for mobile) and the caseInterceptor converts the
//   profile response to camelCase before it reaches this store.
//
// This store is intentionally separate from AuthStore (which handles Users/DH/IT)
// so that guards, route logic and components never confuse the two auth contexts.
import { Injectable, computed, signal } from '@angular/core';

export interface EmployeeProfile {
  id:         number;
  fullName:   string;      // was full_name
  email:      string;
  phone:      string | null;
  department: string | null;
  departmentId: number | null;
  hiredAt:    string | null;  // was hired_at (YYYY-MM-DD)
  isActive:   boolean;         // was is_active
}

@Injectable({ providedIn: 'root' })
export class EmployeeAuthStore {

  private readonly _employee = signal<EmployeeProfile | null>(null);
  private readonly _loading  = signal(false);

  readonly employee    = this._employee.asReadonly();
  readonly loading     = this._loading.asReadonly();

  readonly isAuthenticated = computed(() => this._employee() !== null);
  readonly fullName        = computed(() => this._employee()?.fullName ?? '');
  readonly email           = computed(() => this._employee()?.email ?? '');
  readonly department      = computed(() => this._employee()?.department ?? null);
  readonly employeeId      = computed(() => this._employee()?.id ?? null);

  /** Used by guards and components to confirm this is an employee session */
  readonly isEmployee = computed(() => this._employee() !== null);

  setEmployee(emp: EmployeeProfile): void   { this._employee.set(emp); }
  patchEmployee(patch: Partial<EmployeeProfile>): void {
    const current = this._employee();
    if (current) this._employee.set({ ...current, ...patch });
  }
  setLoading(v: boolean): void { this._loading.set(v); }
  clear(): void { this._employee.set(null); }
}