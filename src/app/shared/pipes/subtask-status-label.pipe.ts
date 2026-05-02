// src/app/shared/pipes/subtask-status-label.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';
import { SubTaskStatus }       from '@features/main-tasks/models/subtask.model';

const LABELS: Record<SubTaskStatus, string> = {
  not_started:     'Not Started',
  in_progress:     'In Progress',
  awaiting_review: 'Awaiting Review',
  completed:       'Completed',
};

@Pipe({ name: 'subtaskStatusLabel', standalone: true, pure: true })
export class SubtaskStatusLabelPipe implements PipeTransform {
  transform(status: SubTaskStatus | null | undefined): string {
    if (!status) return '';
    return LABELS[status] ?? status;
  }
}