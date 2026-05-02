// src/app/shared/pipes/priority-label.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';
import { TaskPriority } from '@features/main-tasks/models/main-task.model';

/** Display labels aligned to Django's MainTask.Priority choices. */
const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low:    'Low',
  medium: 'Med',
  high:   'High',
  urgent: 'Urgent',
};

/**
 * Transforms a TaskPriority value into its display label.
 *
 * Usage:
 *   {{ task.priority | priorityLabel }}  →  'High'
 */
@Pipe({ name: 'priorityLabel', standalone: true, pure: true })
export class PriorityLabelPipe implements PipeTransform {
  transform(priority: TaskPriority | null | undefined): string {
    if (!priority) return '';
    return PRIORITY_LABELS[priority] ?? priority;
  }
}