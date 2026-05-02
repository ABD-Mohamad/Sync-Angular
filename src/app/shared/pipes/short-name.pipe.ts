// src/app/shared/pipes/short-name.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';

/**
 * Abbreviates a full name to "First L." format.
 *
 * Usage:
 *   {{ 'Sara Johnson'   | shortName }}  →  'Sara J.'
 *   {{ 'Mike Reynolds'  | shortName }}  →  'Mike R.'
 *   {{ 'Faisal'         | shortName }}  →  'Faisal'
 */
@Pipe({ name: 'shortName', standalone: true, pure: true })
export class ShortNamePipe implements PipeTransform {
  transform(fullName: string | null | undefined): string {
    if (!fullName) return '';
    const parts = fullName.trim().split(' ');
    return parts.length > 1
      ? `${parts[0]} ${parts[1][0]}.`
      : parts[0];
  }
}