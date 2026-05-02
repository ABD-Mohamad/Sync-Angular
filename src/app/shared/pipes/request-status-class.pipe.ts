// src/app/shared/pipes/request-status-class.pipe.ts
import { Pipe, PipeTransform }  from '@angular/core';
import { RequestStatus }        from '@features/main-tasks/models/request.model';

export type RequestStatusVariant = 'pill' | 'text';

const PILL: Record<RequestStatus, string> = {
  pending:  'rq-pill--pending',
  approved: 'rq-pill--approved',
  rejected: 'rq-pill--rejected',
};

const TEXT: Record<RequestStatus, string> = {
  pending:  'rq-text--pending',
  approved: 'rq-text--approved',
  rejected: 'rq-text--rejected',
};

@Pipe({ name: 'requestStatusClass', standalone: true, pure: true })
export class RequestStatusClassPipe implements PipeTransform {
  transform(
    status: RequestStatus | null | undefined,
    variant: RequestStatusVariant = 'pill'
  ): string {
    if (!status) return '';
    return (variant === 'pill' ? PILL : TEXT)[status] ?? '';
  }
}