// src/app/core/services/search.service.ts
//
// Global search service that connects the shell header search bar to
// individual page components. Each page component injects this service
// and uses query() in a computed() filter expression.
//
// Usage in header (shell.component.ts):
//   <input [ngModel]="searchSvc.query()" (ngModelChange)="searchSvc.set($event)" />
//
// Usage in a page component:
//   private search = inject(SearchService);
//   readonly filtered = computed(() => {
//     const q = this.search.query().toLowerCase();
//     return q ? this.items().filter(x => x.name.toLowerCase().includes(q)) : this.items();
//   });
import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SearchService {
  private _query = signal('');

  /** The current search query (read-only for consumers). */
  readonly query = this._query.asReadonly();

  /** Set from the header input. */
  set(q: string): void { this._query.set(q ?? ''); }

  /** Clear — called on route change or explicit clear button. */
  clear(): void { this._query.set(''); }
}