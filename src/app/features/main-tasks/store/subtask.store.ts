// src/app/features/main-tasks/store/subtask.store.ts
//
// FIX: s.is_overdue → s.isOverdue
// overdueCount() was always 0 because is_overdue (snake_case) was
// undefined after caseInterceptor conversion.
import { Injectable, signal, computed } from '@angular/core';
import { SubTask, SubTaskStatus }        from '../models/subtask.model';

@Injectable({ providedIn: 'root' })
export class SubTaskStore {

  private _subtasks     = signal<SubTask[]>([]);
  private _loading      = signal(true);
  private _error        = signal<string | null>(null);
  private _activeTaskId = signal<number | null>(null);

  readonly subtasks     = this._subtasks.asReadonly();
  readonly loading      = this._loading.asReadonly();
  readonly error        = this._error.asReadonly();
  readonly activeTaskId = this._activeTaskId.asReadonly();

  readonly total         = computed(() => this._subtasks().length);
  readonly completedCount = computed(() =>
    this._subtasks().filter(s => s.status === 'completed').length
  );
  readonly pendingCount  = computed(() =>
    this._subtasks().filter(s => s.status !== 'completed').length
  );

  /**
   * FIX: s.isOverdue (was s.is_overdue — always undefined → always 0).
   */
  readonly overdueCount  = computed(() =>
    this._subtasks().filter(s => s.isOverdue).length   // FIX
  );

  readonly isEmpty = computed(
    () => !this._loading() && this._subtasks().length === 0
  );

  readonly progressPct = computed(() => {
    const total = this._subtasks().length;
    return total === 0
      ? 0
      : Math.round((this.completedCount() / total) * 100);
  });

  readonly byStatus = computed((): Record<SubTaskStatus, SubTask[]> => ({
    not_started:     this._subtasks().filter(s => s.status === 'not_started'),
    in_progress:     this._subtasks().filter(s => s.status === 'in_progress'),
    awaiting_review: this._subtasks().filter(s => s.status === 'awaiting_review'),
    completed:       this._subtasks().filter(s => s.status === 'completed'),
  }));

  setSubTasks(list: SubTask[]): void       { this._subtasks.set(list); }
  setLoading(v: boolean): void             { this._loading.set(v); }
  setError(msg: string | null): void       { this._error.set(msg); }
  setActiveTaskId(id: number | null): void { this._activeTaskId.set(id); }

  addSubTask(s: SubTask): void {
    this._subtasks.update(list => [s, ...list]);
  }

  updateSubTask(updated: SubTask): void {
    this._subtasks.update(list =>
      list.map(s => s.id === updated.id ? updated : s)
    );
  }

  removeSubTask(id: number): void {
    this._subtasks.update(list => list.filter(s => s.id !== id));
  }

  reset(): void {
    this._subtasks.set([]);
    this._loading.set(true);
    this._error.set(null);
    this._activeTaskId.set(null);
  }
}