import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Bell, LUCIDE_ICONS, LucideIconProvider } from 'lucide-angular';
import { NotificationStore } from '@core/services/notification.store';
import { AppNotification } from '@core/services/notification.store';
import { Router } from '@angular/router';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  providers: [
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({ Bell }) }
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="notification-bell" (click)="toggleDropdown($event)">
      <button class="bell-btn" aria-label="Notifications">
        <lucide-icon name="bell" [size]="20" class="bell-icon"></lucide-icon>
        @if (store.hasUnread()) {
          <span class="badge">{{ store.unreadCount() > 99 ? '99+' : store.unreadCount() }}</span>
        }
      </button>

      @if (isOpen) {
        <div class="dropdown-menu">
          <div class="dropdown-header">
            <h4>Notifications</h4>
            @if (store.hasUnread()) {
              <button class="mark-all-btn" (click)="markAllRead($event)">Mark all read</button>
            }
          </div>
          <div class="dropdown-body">
            @for (notif of store.recentFive(); track notif.id) {
              <div class="notification-item" [class.unread]="!notif.isRead" (click)="handleNotificationClick(notif)">
                <div class="notif-content">
                  <p class="notif-title">{{ notif.title }}</p>
                  <p class="notif-body">{{ notif.body }}</p>
                  <p class="notif-time">{{ notif.createdAt | date:'short' }}</p>
                </div>
              </div>
            }
            @if (store.notifications().length === 0) {
              <div class="empty-state">
                <p>No new notifications</p>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .notification-bell {
      position: relative;
      display: inline-block;
    }
    .bell-btn {
      background: none;
      border: none;
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 8px;
    }
    .bell-icon {
      color: #64748b;
      transition: color 0.2s;
    }
    .bell-btn:hover .bell-icon {
      color: #0f172a;
    }
    .badge {
      position: absolute;
      top: 4px;
      right: 4px;
      background-color: #ef4444; /* red-500 */
      color: white;
      font-size: 10px;
      font-weight: bold;
      border-radius: 9999px;
      min-width: 16px;
      height: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 4px;
      line-height: 1;
      border: 1.5px solid white;
    }
    .dropdown-menu {
      position: absolute;
      top: 100%;
      right: 0;
      width: 320px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
      border: 1px solid #e2e8f0;
      z-index: 50;
      margin-top: 8px;
      display: flex;
      flex-direction: column;
    }
    .dropdown-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      border-bottom: 1px solid #e2e8f0;
    }
    .dropdown-header h4 {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      color: #0f172a;
    }
    .mark-all-btn {
      background: none;
      border: none;
      color: #2563eb;
      font-size: 12px;
      cursor: pointer;
    }
    .dropdown-body {
      max-height: 300px;
      overflow-y: auto;
    }
    .notification-item {
      padding: 12px 16px;
      border-bottom: 1px solid #f1f5f9;
      cursor: pointer;
      transition: background-color 0.2s;
    }
    .notification-item:hover {
      background-color: #f8fafc;
    }
    .notification-item.unread {
      background-color: #eff6ff; /* blue-50 */
    }
    .notif-content {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .notif-title {
      margin: 0;
      font-size: 13px;
      font-weight: 600;
      color: #1e293b;
    }
    .notif-body {
      margin: 0;
      font-size: 12px;
      color: #475569;
    }
    .notif-time {
      margin: 0;
      font-size: 11px;
      color: #94a3b8;
    }
    .empty-state {
      padding: 24px;
      text-align: center;
      color: #64748b;
      font-size: 13px;
    }
  `]
})
export class NotificationBellComponent {
  store = inject(NotificationStore);
  private router = inject(Router);

  isOpen = false;

  toggleDropdown(event: Event) {
    event.stopPropagation();
    this.isOpen = !this.isOpen;
  }

  // Optional: Close dropdown when clicking outside
  constructor() {
    document.addEventListener('click', () => {
      this.isOpen = false;
    });
  }

  markAllRead(event: Event) {
    event.stopPropagation();
    this.store.markAllRead();
  }

  handleNotificationClick(notif: AppNotification) {
    this.store.markRead(notif.id);
    if (notif.link) {
      this.router.navigateByUrl(notif.link);
      this.isOpen = false;
    }
  }
}
