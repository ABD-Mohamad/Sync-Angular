import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '../store/auth.store';
 
export const passwordChangeGuard: CanActivateFn = () => {
  const store  = inject(AuthStore);
  const router = inject(Router);
  if (!store.mustChangePass()) return true;
  return router.createUrlTree(['/auth/change-password']);
};
