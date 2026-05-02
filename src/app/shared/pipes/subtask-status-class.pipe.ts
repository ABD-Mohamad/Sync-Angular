// src/app/shared/pipes/subtask-status-class.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';
import { SubTaskStatus }       from '@features/main-tasks/models/subtask.model';

export type SubtaskVariant = 'dot' | 'pill' | 'text';

const DOT: Record<SubTaskStatus, string> = {
  not_started:     'st-dot--idle',
  in_progress:     'st-dot--progress',
  awaiting_review: 'st-dot--review',
  completed:       'st-dot--done',
};

const PILL: Record<SubTaskStatus, string> = {
  not_started:     'st-pill--idle',
  in_progress:     'st-pill--progress',
  awaiting_review: 'st-pill--review',
  completed:       'st-pill--done',
};

const TEXT: Record<SubTaskStatus, string> = {
  not_started:     'st-text--idle',
  in_progress:     'st-text--progress',
  awaiting_review: 'st-text--review',
  completed:       'st-text--done',
};

@Pipe({ name: 'subtaskStatusClass', standalone: true, pure: true })
export class SubtaskStatusClassPipe implements PipeTransform {
  transform(
    status: SubTaskStatus | null | undefined,
    variant: SubtaskVariant = 'dot'
  ): string {
    if (!status) return '';
    const map = variant === 'dot' ? DOT : variant === 'pill' ? PILL : TEXT;
    return map[status] ?? '';
  }
}