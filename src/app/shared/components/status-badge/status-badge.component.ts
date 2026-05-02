// src/app/shared/components/status-badge/status-badge.component.ts
import { Component, Input } from '@angular/core';
import { NgClass } from '@angular/common';
import { TaskStatus } from '@features/main-tasks/models/main-task.model';

/**
 * Shared badge for both task statuses and employee statuses.
 *
 * BUG FIX: Previous version used 'active' | 'inactive' | 'pending' | 'completed' | 'overdue'
 * which didn't match TaskStatus from the model at all.
 * Updated to cover all real Django statuses from both models.
 *
 * Usage:
 *   <app-status-badge [status]="task.status" />
 *   <app-status-badge [status]="employee.status" />
 */
export type BadgeStatus = TaskStatus | 'active' | 'inactive';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [NgClass],
  template: `
    <span [ngClass]="classes" class="status-badge">
      {{ labelMap[status] ?? status }}
    </span>
  `,
  styles: [`
    .status-badge {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.3px;
    }
    .badge--unassigned  { background: #f1f5f9; color: #64748b; }
    .badge--assigned    { background: #eff6ff; color: #3b82f6; }
    .badge--in_progress { background: #fffbeb; color: #d97706; }
    .badge--completed   { background: #ecfdf5; color: #059669; }
    .badge--active      { background: #ecfdf5; color: #059669; }
    .badge--inactive    { background: #f1f5f9; color: #64748b; }
    .badge--overdue     { background: #fef2f2; color: #ef4444; }
  `],
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: BadgeStatus;

  readonly labelMap: Record<string, string | undefined> = {
    unassigned:  'Unassigned',
    assigned:    'Assigned',
    in_progress: 'In Progress',
    completed:   'Completed',
    active:      'Active',
    inactive:    'Inactive',
  };

  get classes(): Record<string, boolean> {
    return {
      [`badge--${this.status}`]: true,
    };
  }
}