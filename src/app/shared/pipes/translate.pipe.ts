// src/app/shared/pipes/translate.pipe.ts
//
// Impure pipe wrapper around I18nService.t().
//
// WHY IMPURE:
//   A pure pipe only re-runs when its input reference changes.
//   Language changes happen via I18nService.lang signal — the pipe's
//   string key input doesn't change, so a pure pipe would cache the
//   first language's result forever.
//   Making it impure forces Angular to re-evaluate on every CD cycle,
//   which is the correct behaviour for a language switch.
//   Performance impact is negligible — t() is a simple Map lookup.
//
// Usage in any standalone template:
//   imports: [..., TranslatePipe]
//
//   {{ 'dashboard' | translate }}
//   → 'Dashboard'  (en)  |  'لوحة التحكم'  (ar)
//
//   {{ 'showingOf' | translate:{ showing: 5, total: 20 } }}
//   → 'Showing 5 of 20 Tasks'  (en)
//
// For TypeScript code (services, component class methods):
//   inject(I18nService).t('key', vars?)

import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from '@core/services/i18n.service';

@Pipe({
  name: 'translate',
  standalone: true,
  pure: false,   // must be impure — see comment above
})
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(
    key: string,
    vars?: Record<string, string | number>,
  ): string {
    return this.i18n.t(key, vars);
  }
}