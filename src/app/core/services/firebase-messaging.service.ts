// src/app/core/services/firebase-messaging.service.ts
//
// Manages the complete Firebase Web Push lifecycle in Angular:
//
//  1. Requests browser notification permission
//  2. Initialises the Firebase app with the project's web config
//  3. Gets the FCM registration token from the browser
//  4. Registers the token with the backend (WebSocket preferred, REST fallback)
//  5. Listens for foreground messages and routes them to the in-app store
//  6. Clears the token on logout
//
// Setup:
//   a) npm install firebase
//   b) Create src/environments/firebase.config.ts  (see template below)
//   c) Serve firebase-messaging-sw.js at /firebase-messaging-sw.js
//      (contents shown at the bottom of this file)
//   d) Call firebaseSvc.init() in AppComponent.ngOnInit() after auth resolves
//
// Angular standalone — inject anywhere with:
//   private fcm = inject(FirebaseMessagingService);

import { Injectable, inject, NgZone } from '@angular/core';
import { HttpClient }                  from '@angular/common/http';
import { environment }                 from '@env/environment';
import { NotificationStore }           from './notification.store';

// ── Firebase config type ──────────────────────────────────────────────────────
// Create this file yourself — DO NOT commit real credentials to git.
// Template for src/environments/firebase.config.ts:
//
//   export const FIREBASE_CONFIG = {
//     apiKey:            "AIzaS...",
//     authDomain:        "your-project.firebaseapp.com",
//     projectId:         "your-project",
//     storageBucket:     "your-project.appspot.com",
//     messagingSenderId: "123456789",
//     appId:             "1:123...:web:abc...",
//   };
//   export const FIREBASE_VAPID_KEY = "BJ...your...VAPID...key...";
//
import { FIREBASE_CONFIG, FIREBASE_VAPID_KEY } from '@env/firebase.config';

@Injectable({ providedIn: 'root' })
export class FirebaseMessagingService {
  private http      = inject(HttpClient);
  private zone      = inject(NgZone);
  private notifStore = inject(NotificationStore);

  private messaging: any = null;
  private _token: string | null = null;

  // ── Public API ────────────────────────────────────────────────────────────

  /**
   * Call once after the user is authenticated.
   * Requests permission, gets the FCM token, registers it, and starts
   * listening for foreground messages.
   */
  async init(): Promise<void> {
    if (!this.isSupported()) {
      console.info('[FCM] Push notifications not supported in this browser.');
      return;
    }

    try {
      const { initializeApp, getApps } = await import('firebase/app');
      const { getMessaging, getToken, onMessage } = await import('firebase/messaging');

      // Initialise Firebase app (singleton — safe to call multiple times)
      const app = getApps().length
        ? getApps()[0]
        : initializeApp(FIREBASE_CONFIG);

      this.messaging = getMessaging(app);

      // Request notification permission + get token
      const token = await getToken(this.messaging, {
        vapidKey          : FIREBASE_VAPID_KEY,
        serviceWorkerRegistration: await this._registerServiceWorker(),
      });

      if (token) {
        this._token = token;
        await this._registerTokenWithBackend(token);
        console.info('[FCM] Token registered:', token.slice(-8));
      } else {
        console.warn('[FCM] No token received — user may have denied permission.');
      }

      // Listen for foreground messages (app is in foreground / tab is open)
      onMessage(this.messaging, (payload) => {
        this.zone.run(() => {
          this.notifStore.addFcmMessage({
            title : payload.notification?.title ?? 'Notification',
            body  : payload.notification?.body  ?? '',
            data  : (payload.data ?? {}) as Record<string, string>,
          });
        });
      });

    } catch (err) {
      console.error('[FCM] Initialisation error:', err);
    }
  }

  /**
   * Returns the current FCM token (null if not yet registered or permission denied).
   */
  get token(): string | null { return this._token; }

  /**
   * Clears the token from the backend and from this service.
   * Call on logout.
   */
  async clearToken(): Promise<void> {
    if (!this._token) return;
    try {
      await this.http.delete(`${environment.apiUrl}/notifications/fcm-token/`).toPromise();
    } catch { /* ignore — token will expire naturally */ }
    this._token = null;
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  /** Checks if FCM is supported in this browser. */
  private isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      'serviceWorker' in navigator &&
      'PushManager' in window
    );
  }

  /**
   * Registers the Firebase Service Worker.
   * The SW file must be served at /firebase-messaging-sw.js — see template below.
   */
  private async _registerServiceWorker(): Promise<ServiceWorkerRegistration> {
    return navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/',
    });
  }

  /**
   * Saves the FCM token to the backend.
   * Preferred path: send via the open WebSocket connection.
   * Fallback path:  HTTP PATCH to /api/notifications/fcm-token/
   */
  private async _registerTokenWithBackend(token: string): Promise<void> {
    // Try WebSocket first (handled by the WebSocket notification service)
    const sent = this._sendTokenViaWebSocket(token);

    if (!sent) {
      // HTTP fallback
      try {
        await this.http
          .patch(`${environment.apiUrl}/notifications/fcm-token/`, { token })
          .toPromise();
      } catch (err) {
        console.error('[FCM] Failed to register token via HTTP:', err);
      }
    }
  }

  /**
   * Sends the FCM token over the already-open WebSocket (if available).
   * Returns true if the message was sent, false otherwise.
   */
  private _sendTokenViaWebSocket(token: string): boolean {
    try {
      const wsService = (window as any).__syncNotificationWS;
      if (wsService && typeof wsService.sendFcmToken === 'function') {
        wsService.sendFcmToken(token);
        return true;
      }
    } catch { /* ignore */ }
    return false;
  }
}

// ── Firebase Service Worker template ─────────────────────────────────────────
//
// Create the file:  src/firebase-messaging-sw.js
// (Angular CLI will copy it to dist/ because it's in src/)
//
// Contents of  firebase-messaging-sw.js:
// ─────────────────────────────────────────────────────────────────────────────
// importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
// importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');
//
// firebase.initializeApp({
//   apiKey:            "YOUR_API_KEY",
//   authDomain:        "YOUR_AUTH_DOMAIN",
//   projectId:         "YOUR_PROJECT_ID",
//   storageBucket:     "YOUR_STORAGE_BUCKET",
//   messagingSenderId: "YOUR_SENDER_ID",
//   appId:             "YOUR_APP_ID",
// });
//
// const messaging = firebase.messaging();
//
// // Handle background messages (tab not focused)
// messaging.onBackgroundMessage(function(payload) {
//   console.log('[SW] Background message:', payload);
//   const { title = 'Sync Notification', body = '' } = payload.notification || {};
//   self.registration.showNotification(title, {
//     body,
//     icon : '/icons/icon-192x192.png',
//     badge: '/icons/badge-72x72.png',
//     data : payload.data,
//   });
// });
// ─────────────────────────────────────────────────────────────────────────────