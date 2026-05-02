// src/app/core/services/notification.store.ts
//
// Central signal store for all notifications (WebSocket + FCM foreground).
//
// Architecture:
//   WebSocket events  → push via ws-notification.service.ts → addWsNotification()
//   FCM foreground    → push via firebase-messaging.service.ts → addFcmMessage()
//
// The notification bell component and the in-app toast overlay consume this store.

import { Injectable, signal, computed } from '@angular/core';

export type NotificationChannel = 'websocket' | 'fcm';
export type NotificationTargetType = 'MainTask' | 'SubTask' | 'Request' | 'System';

export interface AppNotification {
  id:          string;           // uuid or timestamp-based
  channel:     NotificationChannel;
  title:       string;
  body:        string;
  targetType?: NotificationTargetType;
  targetId?:   number;
  link?:       string;
  isRead:      boolean;
  createdAt:   Date;
  actor?:      string;
}

@Injectable({ providedIn: 'root' })
export class NotificationStore {

  private _notifications = signal<AppNotification[]>([]);

  readonly notifications  = this._notifications.asReadonly();
  readonly unreadCount    = computed(() => this._notifications().filter(n => !n.isRead).length);
  readonly hasUnread      = computed(() => this.unreadCount() > 0);
  readonly recentFive     = computed(() =>
    [...this._notifications()]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 5)
  );

  // ── Mutations ─────────────────────────────────────────────────────────────

  /**
   * Add a notification coming from the WebSocket (Django Channels).
   * Payload shape matches what signals.py sends to the channel layer.
   */
  addWsNotification(payload: {
    id?:          number;
    verb:         string;
    target_id?:   number;
    target_type?: string;
    actor?:       string;
    is_read?:     boolean;
    created_at?:  string;
  }): void {
    const notif: AppNotification = {
      id:         `ws-${payload.id ?? Date.now()}-${Math.random()}`,
      channel:    'websocket',
      title:      'Sync Notification',
      body:       payload.verb,
      targetType: payload.target_type as NotificationTargetType,
      targetId:   payload.target_id,
      link:       this._buildLink(payload.target_type, payload.target_id),
      isRead:     payload.is_read ?? false,
      createdAt:  payload.created_at ? new Date(payload.created_at) : new Date(),
      actor:      payload.actor,
    };

    this._notifications.update(list => [notif, ...list].slice(0, 50));
  }

  /**
   * Add a foreground FCM message (tab is open and focused).
   * Called from FirebaseMessagingService.init() onMessage handler.
   */
  addFcmMessage(payload: {
    title: string;
    body:  string;
    data?: Record<string, string>;
  }): void {
    const data = payload.data ?? {};
    const notif: AppNotification = {
      id:         `fcm-${Date.now()}-${Math.random()}`,
      channel:    'fcm',
      title:      payload.title,
      body:       payload.body,
      targetType: data['target_type'] as NotificationTargetType,
      targetId:   data['target_id'] ? Number(data['target_id']) : undefined,
      link:       data['link'] || this._buildLink(data['target_type'], Number(data['target_id'])),
      isRead:     false,
      createdAt:  new Date(),
    };

    this._notifications.update(list => [notif, ...list].slice(0, 50));
  }

  markRead(id: string): void {
    this._notifications.update(list =>
      list.map(n => n.id === id ? { ...n, isRead: true } : n)
    );
  }

  markAllRead(): void {
    this._notifications.update(list => list.map(n => ({ ...n, isRead: true })));
  }

  clear(): void { this._notifications.set([]); }

  // ── Private ───────────────────────────────────────────────────────────────

  private _buildLink(targetType?: string, targetId?: number): string | undefined {
    if (!targetType || !targetId) return undefined;
    const map: Record<string, string> = {
      MainTask : `/main-tasks/${targetId}`,
      SubTask  : `/sub-tasks`,
      Request  : `/requests/${targetId}`,
    };
    return map[targetType];
  }
}