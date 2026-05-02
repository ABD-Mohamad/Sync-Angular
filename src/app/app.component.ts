// src/app/app.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet }              from '@angular/router';
import { InactivityService }         from '@core/services/inactivity.service';
import { NotificationService }       from '@core/services/notification.service';
import { FirebaseMessagingService }  from '@core/services/firebase-messaging.service';
import { I18nService }               from '@core/services/i18n.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class AppComponent implements OnInit {
  private inactivity = inject(InactivityService);
  private notify     = inject(NotificationService);
  private fcmSvc     = inject(FirebaseMessagingService);
  private i18n       = inject(I18nService);   // ← added

  ngOnInit(): void {
    // Inactivity callbacks now call i18n.t() at call-time (not at setup-time)
    // so they always use the language that is active when the timer fires.
    this.inactivity.start(
      () => this.notify.warning(this.i18n.t('sessionExpiring')),
      () => this.notify.error(this.i18n.t('sessionExpired')),
    );

    const token = this._readAccessToken();
    if (token) {
      setTimeout(() => this.fcmSvc.init(), 600);
    }
  }

  private _readAccessToken(): string | null {
    if (typeof document === 'undefined') return null;
    const match = document.cookie.match(/(?:^|;\s*)access_token=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }
}