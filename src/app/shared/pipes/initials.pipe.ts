// src/app/shared/pipes/initials.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';

/**
 * Extracts up to 2 uppercase initials from a full name.
 *
 * Usage:
 *   {{ 'Omar Bin-Ziyad' | initials }}  →  'OB'
 *   {{ 'Layla Hassan'   | initials }}  →  'LH'
 *   {{ 'Faisal'         | initials }}  →  'F'
 */
@Pipe({ name: 'initials', standalone: true, pure: true })
export class InitialsPipe implements PipeTransform {
  transform(fullName: string | null | undefined): string {
    if (!fullName) return '?';
    return fullName
      .split(' ')
      .map(w => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }
}