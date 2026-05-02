// src/app/app.config.ts
import { ApplicationConfig, ErrorHandler } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import {
  provideHttpClient,
  withInterceptors,
  withXsrfConfiguration,
} from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeng/themes/aura';

import { routes } from './app.routes';
import { credentialsInterceptor } from '@core/interceptors/credentials.interceptor';
import { caseInterceptor }        from '@core/interceptors/case.interceptor';
import { signingInterceptor }     from '@core/interceptors/signing.interceptor';
import { jwtInterceptor }         from '@core/interceptors/jwt.interceptor';
import { GlobalErrorHandler }     from '@core/error-handling/global-error-handler';

/**
 * Interceptor execution order for REQUESTS (top → bottom):
 *
 *  1. credentialsInterceptor — adds withCredentials: true (CSRF cookies flow)
 *  2. caseInterceptor        — converts camelCase body → snake_case
 *                              ↑ MUST run before signing so the HMAC is
 *                                computed over the snake_case body that
 *                                Django will actually receive and verify.
 *  3. signingInterceptor     — adds X-Signature / X-Timestamp on the
 *                              already-snake_case body (matches Django's
 *                              verify_signature exactly)
 *  4. jwtInterceptor         — catches 401s and triggers token refresh
 *
 * Response order is the reverse (4 → 1):
 *  jwtInterceptor → signingInterceptor (no-op) → caseInterceptor (snake→camel) → credentialsInterceptor (no-op)
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(
      withInterceptors([
        credentialsInterceptor,  // 1 — ensure cookies are always sent
        caseInterceptor,         // 2 — camelCase → snake_case (must precede signing)
        signingInterceptor,      // 3 — HMAC sign sensitive endpoints on snake_case body
        jwtInterceptor,          // 4 — handle 401 / token refresh
      ]),
      withXsrfConfiguration({
        cookieName: 'csrftoken',
        headerName: 'X-CSRFToken',
      }),
    ),
    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: Aura,
        options: {
          prefix         : 'p',
          darkModeSelector: '.dark',
          cssLayer       : false,
        },
      },
    }),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
  ],
};