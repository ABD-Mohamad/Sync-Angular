// src/app/features/auth/store/auth.store.ts
import { Injectable, computed, signal } from '@angular/core';
import { AuthUser, AccountType, UserRole } from '../models/user.model';

/**
 * Authentication state store using Angular signals.
 *
 * FIX: All field accesses updated to camelCase to match the updated
 * AuthUser interface.  Previously accessing ._user()?.full_name (snake_case)
 * always returned `undefined` because caseInterceptor converts the login
 * response → camelCase before the store receives it.
 *
 * Critical consequences of the old bug:
 *   - mustChangePass() always returned false → passwordChangeGuard never fired
 *   - isIT() always returned false for superusers → all IT routes blocked
 *   - fullName was always ''
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {

  // ── Private writable signals ────────────────────────────────────────────
  private readonly _user        = signal<AuthUser | null>(null);
  private readonly _accountType = signal<AccountType>(null);

  // ── Public readonly refs ────────────────────────────────────────────────
  readonly user        = this._user.asReadonly();
  readonly accountType = this._accountType.asReadonly();

  // ── Derived state ───────────────────────────────────────────────────────
  readonly isAuthenticated = computed(() => this._user() !== null);
  readonly role            = computed(() => this._user()?.role ?? null);
  readonly fullName        = computed(() => this._user()?.fullName ?? '');        // FIX: was full_name
  readonly mustChangePass  = computed(() => this._user()?.mustChangePassword ?? false); // FIX: was must_change_password
  readonly email           = computed(() => this._user()?.email ?? '');

  /** Raw is_superuser flag from Django JWT / profile response. */
  readonly isSuperuser = computed((): boolean => {
    return this._user()?.isSuperuser === true;   // FIX: was is_superuser
  });

  /**
   * IT/Manager access.
   * Mirrors Django's IsITOrAdmin permission class:
   *   - superusers always pass
   *   - explicit 'it' role also passes
   */
  readonly isIT = computed((): boolean => {
    const user = this._user();
    if (!user) return false;
    if (user.isSuperuser === true) return true;   // FIX: was is_superuser
    return user.role === 'it';
  });

  /**
   * Department Head check.
   * Superusers are treated as IT/Managers, never as Department Heads.
   */
  readonly isDeptHead = computed((): boolean => {
    return this._user()?.role === 'department_head';
  });

  /**
   * Employee check.
   */
  readonly isEmployee = computed((): boolean => {
    return this._accountType() === 'employee' || this._user()?.role === 'employee';
  });

  /** Utility for checking multiple allowed roles at once. */
  hasRole(roles: UserRole[]): boolean {
    const user = this._user();
    if (!user) return false;
    if (user.isSuperuser && !roles.includes('department_head')) return true;  // FIX
    return roles.includes(user.role as UserRole);
  }

  // ── Mutations ───────────────────────────────────────────────────────────

  setUser(user: AuthUser, type: AccountType): void {
    this._user.set(user);
    this._accountType.set(type);
  }

  patchUser(patch: Partial<AuthUser>): void {
    const current = this._user();
    if (current) this._user.set({ ...current, ...patch });
  }

  clear(): void {
    this._user.set(null);
    this._accountType.set(null);
  }
}