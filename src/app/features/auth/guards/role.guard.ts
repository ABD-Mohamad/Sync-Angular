// src/app/features/auth/guards/role.guard.ts
import { inject } from '@angular/core';
import { CanActivateFn, ActivatedRouteSnapshot, Router } from '@angular/router';
import { AuthStore } from '../store/auth.store';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const store        = inject(AuthStore);
  const router       = inject(Router);
  const allowedRoles = route.data['roles'] as string[];

  if (!store.isAuthenticated()) {
    return router.createUrlTree(['/unauthorized']);
  }

  // Use computed signals instead of raw role() string.
  // store.isIT()      → true for role='it' AND is_superuser=true
  // store.isDeptHead() → true for role='department_head'
  // store.isEmployee() → true for accountType='employee'
  // This correctly handles superusers whose role field may be null.
  const hasAccess =
    (allowedRoles.includes('it')              && store.isIT())      ||
    (allowedRoles.includes('department_head') && store.isDeptHead())||
    (allowedRoles.includes('employee')        && store.isEmployee());

  return hasAccess ? true : router.createUrlTree(['/unauthorized']);
};