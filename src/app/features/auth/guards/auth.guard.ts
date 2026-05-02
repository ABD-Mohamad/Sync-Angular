// src/app/features/auth/guards/auth.guard.ts
import { inject } from '@angular/core';
import {
  CanActivateFn,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
} from '@angular/router';
import { AuthStore } from '../store/auth.store';

export const authGuard: CanActivateFn = (
  _route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot,
) => {
  const store  = inject(AuthStore);
  const router = inject(Router);

  if (store.isAuthenticated()) return true;

  // Capture the URL the user was trying to reach.
  // The login component reads this and redirects there after a successful login
  // instead of always falling back to /dashboard.
  return router.createUrlTree(
    ['/auth/login'],
    { queryParams: { returnUrl: state.url } },
  );
};