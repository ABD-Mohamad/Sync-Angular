// src/app/shared/pipes/task-status-label.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';
import { TaskStatus } from '@features/main-tasks/models/main-task.model';

/** Display labels aligned to Django's MainTask.Status choices. */
const STATUS_LABELS: Record<TaskStatus, string> = {
  unassigned:  'Unassigned',
  assigned:    'Assigned',
  in_progress: 'In Progress',
  completed:   'Completed',
};

/**
 * Transforms a TaskStatus value into its display label.
 *
 * Usage:
 *   {{ task.status | taskStatusLabel }}  →  'In Progress'
 */
@Pipe({ name: 'taskStatusLabel', standalone: true, pure: true })
export class TaskStatusLabelPipe implements PipeTransform {
  transform(status: TaskStatus | null | undefined): string {
    if (!status) return '';
    return STATUS_LABELS[status] ?? status;
  }
}