// src/app/features/departments/store/department.store.ts
import { Injectable, signal, computed } from '@angular/core';
import { Department } from '../models/department.model';

@Injectable({ providedIn: 'root' })
export class DepartmentStore {
  private _departments = signal<Department[]>([]);
  private _loading     = signal(true);
  private _error       = signal<string | null>(null);

  readonly departments = this._departments.asReadonly();
  readonly loading     = this._loading.asReadonly();
  readonly error       = this._error.asReadonly();

  readonly total    = computed(() => this._departments().length);
  readonly isEmpty  = computed(() => !this._loading() && this._departments().length === 0);

  setDepartments(d: Department[]): void  { this._departments.set(d); }
  setLoading(v: boolean): void           { this._loading.set(v); }
  setError(msg: string | null): void     { this._error.set(msg); }

  add(d: Department): void {
    this._departments.update(list => [d, ...list]);
  }

  update(d: Department): void {
    this._departments.update(list => list.map(x => x.id === d.id ? d : x));
  }

  remove(id: number): void {
    this._departments.update(list => list.filter(x => x.id !== id));
  }
}