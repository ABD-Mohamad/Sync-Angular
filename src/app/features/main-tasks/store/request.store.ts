// src/app/features/main-tasks/store/request.store.ts
//
// FIX: All snake_case field accesses replaced with camelCase:
//   r.request_type        → r.requestType
//   r.reviewed_at         → r.reviewedAt
//   r.employee.full_name  → r.employee.fullName
//
// filteredRequests() was silently returning [] for type filters
// because r.request_type was always undefined (snake_case field).
import { Injectable, signal, computed } from '@angular/core';
import { TaskRequest, RequestStatus, RequestType } from '../models/request.model';

@Injectable({ providedIn: 'root' })
export class RequestStore {

  private _requests       = signal<TaskRequest[]>([]);
  private _loading        = signal(true);
  private _error          = signal<string | null>(null);
  private _filterType     = signal<RequestType | 'all'>('all');
  private _filterEmployee = signal('');

  readonly requests       = this._requests.asReadonly();
  readonly loading        = this._loading.asReadonly();
  readonly error          = this._error.asReadonly();
  readonly filterType     = this._filterType.asReadonly();
  readonly filterEmployee = this._filterEmployee.asReadonly();

  readonly pendingCount = computed(() =>
    this._requests().filter(r => r.status === 'pending').length
  );

  readonly processedToday = computed(() => {
    const today = new Date().toDateString();
    return this._requests().filter(r =>
      r.reviewedAt !== null &&              // FIX: was r.reviewed_at
      new Date(r.reviewedAt).toDateString() === today
    ).length;
  });

  readonly isEmpty = computed(
    () => !this._loading() && this._requests().length === 0
  );

  readonly filteredRequests = computed(() => {
    let result = this._requests();

    const type = this._filterType();
    if (type !== 'all') {
      // FIX: r.requestType (was r.request_type — always undefined → filter always passed everything)
      result = result.filter(r => r.requestType === type);
    }

    const emp = this._filterEmployee().trim().toLowerCase();
    if (emp) {
      // FIX: r.employee.fullName (was r.employee.full_name)
      result = result.filter(r =>
        r.employee.fullName.toLowerCase().includes(emp)
      );
    }

    return result;
  });

  readonly showingCount = computed(() => this.filteredRequests().length);
  readonly totalCount   = computed(() => this._requests().length);

  setRequests(list: TaskRequest[]): void      { this._requests.set(list); }
  setLoading(v: boolean): void                { this._loading.set(v); }
  setError(msg: string | null): void          { this._error.set(msg); }
  setFilterType(t: RequestType | 'all'): void { this._filterType.set(t); }
  setFilterEmployee(name: string): void       { this._filterEmployee.set(name); }

  updateRequest(updated: TaskRequest): void {
    this._requests.update(list =>
      list.map(r => r.id === updated.id ? updated : r)
    );
  }

  reset(): void {
    this._requests.set([]);
    this._loading.set(true);
    this._error.set(null);
  }
}