// src/app/shared/pipes/request-type-label.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';
import { RequestType, REQUEST_TYPE_LABELS } from '@features/main-tasks/models/request.model';

@Pipe({ name: 'requestTypeLabel', standalone: true, pure: true })
export class RequestTypeLabelPipe implements PipeTransform {
  transform(type: RequestType | null | undefined): string {
    if (!type) return '';
    return REQUEST_TYPE_LABELS[type] ?? type;
  }
}