// src/app/features/auth/models/auth-response.model.ts
//
// Owns ALL auth-related HTTP response / payload shapes.
//
// LoginResponse and ChangePasswordPayload were previously defined inside
// auth.repository.ts. They live here now so that:
//   - auth-api.service.ts (the repository replacement) can import them
//   - any future feature code can import shapes without pulling in service deps
//
// TokenResponse is kept for completeness (used by jwt.interceptor internals
// if ever needed explicitly, though tokens arrive as HttpOnly cookies).

import { AuthUser, AccountType } from './user.model';

// ── Token shape (cookies in practice, kept for documentation) ────────────────

export interface TokenResponse {
  access:  string;
  refresh: string;
}

// ── Login ────────────────────────────────────────────────────────────────────

/**
 * Shape of the JSON body returned by POST /api/accounts/auth/login/.
 *
 * Django sends snake_case; caseInterceptor converts to camelCase before
 * reaching this interface:
 *   account_type          → accountType
 *   must_change_password  → mustChangePassword
 *   profile.full_name     → profile.fullName  (see AuthUser)
 *
 * Tokens are set as HttpOnly cookies by Django — NOT in this body.
 */
export interface LoginResponse {
  accountType:        AccountType;
  mustChangePassword: boolean;
  profile:            AuthUser;
}

// ── Change password ───────────────────────────────────────────────────────────

/**
 * Payload for POST /api/accounts/auth/change-password/.
 *
 * camelCase here — caseInterceptor converts outgoing bodies to snake_case:
 *   oldPassword     → old_password
 *   newPassword     → new_password
 *   confirmPassword → confirm_password
 */
export interface ChangePasswordPayload {
  oldPassword:     string;
  newPassword:     string;
  confirmPassword: string;
}