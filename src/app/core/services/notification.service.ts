// src/app/core/services/notification.service.ts
import { Injectable, signal } from '@angular/core';

export interface Notification {
  id:      number;
  type:    'success' | 'error' | 'info' | 'warning';
  message: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private _counter = 0;
  readonly notifications = signal<Notification[]>([]);

  success(message: string): void { this.push('success', message); }
  error(message: string):   void { this.push('error',   message); }
  info(message: string):    void { this.push('info',    message); }
  warning(message: string): void { this.push('warning', message); }

  dismiss(id: number): void {
    this.notifications.update(list => list.filter(n => n.id !== id));
  }

  private push(type: Notification['type'], message: string): void {
    const id = ++this._counter;
    this.notifications.update(list => [...list, { id, type, message }]);
    setTimeout(() => this.dismiss(id), 4000);
  }
}