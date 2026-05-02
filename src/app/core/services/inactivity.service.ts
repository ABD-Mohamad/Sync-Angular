// src/app/core/services/inactivity.service.ts
//
// Detects user inactivity and automatically logs out after a configurable
// idle timeout. Integrates with AuthService to perform a clean logout
// (server-side cookie clear + store clear + redirect).
//
// Usage in AppComponent:
//   inject(InactivityService).start();
//
// The service listens to mousemove, keydown, click, scroll, touchstart.
// Any activity resets the timer.

import { Injectable, inject, NgZone, OnDestroy } from '@angular/core';
import { AuthService } from './auth.service';

/** Idle timeout in milliseconds (default: 30 minutes) */
const IDLE_TIMEOUT_MS = 30 * 60 * 1000;

/** Warning shown before logout (2 minutes before) */
const WARNING_BEFORE_MS = 2 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class InactivityService implements OnDestroy {
  private authSvc  = inject(AuthService);
  private zone     = inject(NgZone);

  private idleTimer:    ReturnType<typeof setTimeout> | null = null;
  private warnTimer:    ReturnType<typeof setTimeout> | null = null;
  private onWarnFn:     (() => void) | null = null;
  private onExpiredFn:  (() => void) | null = null;

  private readonly EVENTS = [
    'mousemove', 'keydown', 'click', 'scroll', 'touchstart',
  ];

  private boundReset = (): void => this.reset();

  /**
   * Start watching for inactivity.
   * Call once from AppComponent.ngOnInit().
   *
   * @param onWarn    Optional callback shown 2 min before logout (e.g. toast)
   * @param onExpired Optional callback fired just before logout
   */
  start(
    onWarn?:    () => void,
    onExpired?: () => void
  ): void {
    this.onWarnFn    = onWarn    ?? null;
    this.onExpiredFn = onExpired ?? null;

    // Run outside Angular change detection — timers should not trigger CD
    this.zone.runOutsideAngular(() => {
      this.EVENTS.forEach(event =>
        document.addEventListener(event, this.boundReset, { passive: true })
      );
    });

    this.reset();
  }

  /** Stop all timers and detach event listeners (called on logout) */
  stop(): void {
    this.clearTimers();
    this.EVENTS.forEach(event =>
      document.removeEventListener(event, this.boundReset)
    );
  }

  /** Called on every user activity — resets both timers */
  private reset(): void {
    this.clearTimers();

    // Warning timer: fires `WARNING_BEFORE_MS` before the idle timeout
    this.warnTimer = setTimeout(() => {
      if (this.onWarnFn) {
        this.zone.run(() => this.onWarnFn!());
      }
    }, IDLE_TIMEOUT_MS - WARNING_BEFORE_MS);

    // Logout timer
    this.idleTimer = setTimeout(() => {
      this.zone.run(() => {
        this.onExpiredFn?.();
        this.authSvc.logout();
      });
    }, IDLE_TIMEOUT_MS);
  }

  private clearTimers(): void {
    if (this.idleTimer)  clearTimeout(this.idleTimer);
    if (this.warnTimer)  clearTimeout(this.warnTimer);
    this.idleTimer = null;
    this.warnTimer = null;
  }

  ngOnDestroy(): void {
    this.stop();
  }
}