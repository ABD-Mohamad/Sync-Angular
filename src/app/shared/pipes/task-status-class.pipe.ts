// src/app/shared/pipes/task-status-class.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';
import { TaskStatus } from '@features/main-tasks/models/main-task.model';

export type StatusVariant = 'dot' | 'text' | 'pill';

/**
 * Returns the CSS BEM modifier class for a TaskStatus, based on the variant.
 *
 * Usage:
 *   [ngClass]="task.status | taskStatusClass:'dot'"   → 'status-dot--in_progress'
 *   [ngClass]="task.status | taskStatusClass:'text'"  → 'status-text--in_progress'
 *   [ngClass]="task.status | taskStatusClass:'pill'"  → 'status-pill--in_progress'
 *
 * CSS classes are defined in dashboard.component.scss.
 */
@Pipe({ name: 'taskStatusClass', standalone: true, pure: true })
export class TaskStatusClassPipe implements PipeTransform {
  transform(
    status: TaskStatus | null | undefined,
    variant: StatusVariant = 'dot'
  ): string {
    if (!status) return '';

    const prefixes: Record<StatusVariant, string> = {
      dot:  'status-dot',
      text: 'status-text',
      pill: 'status-pill',
    };

    // Map status to BEM suffix
    const suffixMap: Record<TaskStatus, string> = {
      unassigned:  'unassigned',
      assigned:    'assigned',
      in_progress: 'progress',
      completed:   'completed',
    };

    const suffix = suffixMap[status];
    if (!suffix) return '';

    return `${prefixes[variant]}--${suffix}`;
  }
}