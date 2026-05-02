// src/app/core/services/ws-notification.service.ts
//
// WebSocket notification service that:
//   1. Connects to  ws://{host}/ws/notifications/?token=<jwt>
//   2. Routes incoming events to NotificationStore
//   3. Auto-reconnects on disconnect (exponential back-off, max 30 s)
//   4. Exposes sendFcmToken() so FirebaseMessagingService can use the open
//      socket to save the FCM token without a separate HTTP call
//   5. Registers itself on window.__syncNotificationWS for the cross-service
//      FCM token handoff
//
// Usage:
//   Inject in AppComponent and call connect() after authentication resolves.
//   The service handles reconnection automatically.

import { Injectable, inject, NgZone, OnDestroy } from '@angular/core';
import { environment }       from '@env/environment';
import { NotificationStore } from './notification.store';

const WS_BASE = environment.apiUrl
  .replace('http://', 'ws://')
  .replace('https://', 'wss://')
  .replace('/api', '');   // strip the /api prefix — ws is at root

const WS_URL = `${WS_BASE}/ws/notifications/`;

const RECONNECT_BASE_MS = 1_000;
const RECONNECT_MAX_MS  = 30_000;

@Injectable({ providedIn: 'root' })
export class WsNotificationService implements OnDestroy {

  private notifStore = inject(NotificationStore);
  private zone       = inject(NgZone);

  private ws:              WebSocket | null = null;
  private token:           string | null    = null;
  private reconnectTimer:  ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private destroyed        = false;

  // ── Public API ────────────────────────────────────────────────────────────

  /**
   * Opens the WebSocket connection.
   * @param jwtToken  The user's or employee's JWT access token.
   */
  connect(jwtToken: string): void {
    this.token       = jwtToken;
    this.destroyed   = false;
    // Register on window so FirebaseMessagingService can find this instance
    (window as any).__syncNotificationWS = this;
    this._openSocket();
  }

  /** Cleanly closes the connection (call on logout). */
  disconnect(): void {
    this.destroyed = true;
    this._clearReconnectTimer();
    if (this.ws) {
      this.ws.close(1000, 'Logout');
      this.ws = null;
    }
    (window as any).__syncNotificationWS = null;
  }

  /**
   * Sends the FCM token over the open WebSocket so consumers.py can save it.
   * Called by FirebaseMessagingService when it receives a new token.
   */
  sendFcmToken(token: string): boolean {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'register_fcm_token', token }));
      return true;
    }
    return false;
  }

  /** Send a ping to keep the connection alive. */
  ping(): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'ping' }));
    }
  }

  ngOnDestroy(): void { this.disconnect(); }

  // ── Private ───────────────────────────────────────────────────────────────

  private _openSocket(): void {
    if (!this.token || this.destroyed) return;

    const url = `${WS_URL}?token=${encodeURIComponent(this.token)}`;

    this.zone.runOutsideAngular(() => {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        this.reconnectAttempt = 0;
        console.info('[WS] Notification socket connected.');
      };

      this.ws.onmessage = (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data as string);
          this.zone.run(() => this._handleMessage(data));
        } catch (e) {
          console.error('[WS] Parse error:', e);
        }
      };

      this.ws.onerror = (event) => {
        console.warn('[WS] Socket error:', event);
      };

      this.ws.onclose = (event) => {
        console.info('[WS] Socket closed — code:', event.code, 'reason:', event.reason);
        if (!this.destroyed && event.code !== 1000 && event.code !== 4001) {
          // 4001 = authentication failed — don't retry
          this._scheduleReconnect();
        }
      };
    });
  }

  private _handleMessage(data: Record<string, unknown>): void {
    const type = data['type'] as string;

    switch (type) {
      case 'connection_established':
        // Socket is live — send the FCM token if we have one
        const fcm = (window as any).__syncFCMToken as string | undefined;
        if (fcm) { this.sendFcmToken(fcm); }
        break;

      case 'pong':
        break;  // keepalive response — ignore

      case 'fcm_token_registered':
        console.info('[WS] FCM token acknowledged by server.');
        break;

      case 'send_notification':
      default:
        // All other messages are notification payloads
        this.notifStore.addWsNotification(data as any);
        break;
    }
  }

  private _scheduleReconnect(): void {
    this._clearReconnectTimer();
    const delay = Math.min(
      RECONNECT_BASE_MS * 2 ** this.reconnectAttempt,
      RECONNECT_MAX_MS,
    );
    this.reconnectAttempt++;
    console.info(`[WS] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempt})…`);

    this.reconnectTimer = setTimeout(() => {
      if (!this.destroyed) this._openSocket();
    }, delay);
  }

  private _clearReconnectTimer(): void {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}