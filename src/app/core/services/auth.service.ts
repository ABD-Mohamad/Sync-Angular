// src/app/core/services/auth.service.ts
import { Injectable, inject } from '@angular/core';
import { Router }             from '@angular/router';
import { AuthStore }          from '@features/auth/store/auth.store';
import { AuthApiService }     from '@features/auth/services/auth-api.service';  // ← was AuthRepository

@Injectable({ providedIn: 'root' })
export class AuthService {
  private router  = inject(Router);
  private store   = inject(AuthStore);
  private authApi = inject(AuthApiService);   // ← was AuthRepository

  /**
   * Derived from store state — no localStorage token check needed.
   * The browser manages the HttpOnly cookie; the store tracks the user object.
   */
  isAuthenticated(): boolean {
    return this.store.isAuthenticated();
  }

  /**
   * Calls the backend logout endpoint (which clears the HttpOnly cookie
   * server-side), then clears the client-side store and redirects.
   */
  logout(): void {
    this.authApi.logout().subscribe({   // ← was this.repo.logout()
      next:  () => this._clearAndRedirect(),
      error: () => this._clearAndRedirect(), // always clear locally on 401
    });
  }

  private _clearAndRedirect(): void {
    this.store.clear();
    this.router.navigate(['/auth/login']);
  }
}