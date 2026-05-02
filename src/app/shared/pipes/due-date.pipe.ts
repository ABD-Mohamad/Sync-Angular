// src/app/shared/pipes/due-date.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';

/**
 * Transforms a due_date ISO string into a human-readable label.
 *
 * Usage in template:
 *   {{ task.due_date | dueDate }}
 *   → "Due today" | "in 3 days" | "2d overdue"
 *
 * Moving this from a component method to a pipe lets Angular cache the
 * result via pure pipe memoisation — only recalculates when the input changes.
 */
@Pipe({ name: 'dueDate', standalone: true, pure: true })
export class DueDatePipe implements PipeTransform {
  transform(due: string | null | undefined): string {
    if (!due) return 'No deadline set';

    const diff = Math.round(
      (new Date(due).getTime() - Date.now()) / 86_400_000
    );

    if (diff < 0)   return `${Math.abs(diff)}d overdue`;
    if (diff === 0) return 'Due today';
    return `in ${diff} days`;
  }
}