// src/app/features/dashboard/store/dashboard.store.ts
//
// FIX: Multiple snake_case field accesses corrected.
//   t.is_overdue    → t.isOverdue
//   b.updated_at    → b.updatedAt
//
// ARCHITECTURE FIX: The IT manager dashboard now uses pre-aggregated data
// from the backend (GET /api/tasks/main-tasks/dashboard/) rather than
// computing everything client-side from a raw task list.
// Added dedicated state slots for manager dashboard response data.
//
// The DH view still uses a raw MainTask[] list (from getMyTasks()) so the
// computed stats are kept for that path.
import { Injectable, signal, computed } from '@angular/core';
import { MainTask, TaskStatus } from '../../main-tasks/models/main-task.model';
import {
  ManagerDashboardKpi,
  DashboardLatestTask,
  PerformanceScorecard,
  WarningEntry,
  TopPerformerEntry,
} from '../models/dh-dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardStore {

  // ── Manager dashboard — pre-aggregated from backend ──────────────────────
  // Populated by DashboardStatsService.getManagerDashboard() for IT users.
  private _managerKpi         = signal<ManagerDashboardKpi | null>(null);
  private _managerLatestTasks = signal<DashboardLatestTask[]>([]);
  private _performanceScorecard = signal<PerformanceScorecard | null>(null);
  private _warningList        = signal<WarningEntry[]>([]);
  private _topPerformers      = signal<TopPerformerEntry[]>([]);

  readonly managerKpi          = this._managerKpi.asReadonly();
  readonly managerLatestTasks  = this._managerLatestTasks.asReadonly();
  readonly performanceScorecard = this._performanceScorecard.asReadonly();
  readonly warningList         = this._warningList.asReadonly();
  readonly topPerformers       = this._topPerformers.asReadonly();

  // ── DH / raw task list — used by Department Head dashboard ───────────────
  // Populated by MainTaskService.getMyTasks() for DH users.
  private _tasks   = signal<MainTask[]>([]);
  private _loading = signal<boolean>(true);
  private _error   = signal<string | null>(null);

  readonly tasks   = this._tasks.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error   = this._error.asReadonly();

  // ── IT manager computed KPIs (from pre-aggregated manager dashboard) ──────

  /**
   * Total active tasks from the manager dashboard KPI block.
   * Falls back to raw task list count for DH compatibility.
   */
  readonly totalActive = computed(() => {
    const kpi = this._managerKpi();
    if (kpi) return kpi.totalActiveTasks;
    return this._tasks().filter(t => t.status !== 'completed').length;
  });

  readonly overallProgress = computed(() =>
    this._managerKpi()?.overallProgress ?? 0
  );

  readonly deptEfficiency = computed(() =>
    this._managerKpi()?.deptEfficiency ?? Math.max(0, 100 - this.delayRate())
  );

  readonly criticalDelays = computed(() =>
    this._managerKpi()?.criticalDelays ?? 0
  );

  // ── DH computed stats (from raw task list) ───────────────────────────────

  readonly completedCount = computed(() =>
    this._tasks().filter(t => t.status === 'completed').length
  );

  readonly inProgressCount = computed(() =>
    this._tasks().filter(t => t.status === 'in_progress').length
  );

  readonly unassignedCount = computed(() =>
    this._tasks().filter(t => t.status === 'unassigned').length
  );

  /**
   * FIX: was t.is_overdue (snake_case → always undefined).
   * MainTask.isOverdue is the camelCase field after caseInterceptor.
   */
  readonly overdueCount = computed(() =>
    this._tasks().filter(t => t.isOverdue).length   // FIX: was t.is_overdue
  );

  readonly completionRate = computed(() => {
    // Prefer manager dashboard scorecard if available
    const scorecard = this._performanceScorecard();
    if (scorecard) return Math.round(scorecard.avgCompletionRate);
    const total = this._tasks().length;
    return total === 0 ? 0 : Math.round((this.completedCount() / total) * 100);
  });

  readonly delayRate = computed(() => {
    const scorecard = this._performanceScorecard();
    if (scorecard) return Math.round(scorecard.avgDelayRate);
    const total = this._tasks().length;
    return total === 0 ? 0 : Math.round((this.overdueCount() / total) * 100);
  });

  readonly qualityScore = computed(() =>
    this._performanceScorecard()?.qualityScore ?? Math.max(0, 100 - this.delayRate())
  );

  /**
   * FIX: was sorted by b.updated_at (snake_case → undefined date → NaN → wrong sort).
   * Now uses the pre-aggregated latestTasks from the manager dashboard, or
   * falls back to sorting raw tasks by updatedAt for the DH path.
   */
  readonly latestTasks = computed((): DashboardLatestTask[] => {
    const managerTasks = this._managerLatestTasks();
    if (managerTasks.length > 0) return managerTasks;

    // DH fallback — map raw MainTask to DashboardLatestTask shape
    return [...this._tasks()]
      .sort((a, b) =>
        new Date(b.updatedAt ?? 0).getTime() -   // FIX: was b.updated_at
        new Date(a.updatedAt ?? 0).getTime()      // FIX: was a.updated_at
      )
      .slice(0, 6)
      .map(t => ({
        id:       t.id,
        title:    t.title,
        priority: t.priority,
        status:   t.status,
        dueDate:  t.dueDate ?? null,             
        deptName: t.assignedTo?.department ?? null,
        headName: t.assignedTo?.fullName ?? null,
      }));
  });

  readonly statusBreakdown = computed(() => {
    const all   = this._tasks();
    const count = (s: TaskStatus) => all.filter(t => t.status === s).length;
    return {
      unassigned:  count('unassigned'),
      assigned:    count('assigned'),
      in_progress: count('in_progress'),
      completed:   count('completed'),
    };
  });

  readonly isEmpty = computed(
    () => !this._loading() && this._tasks().length === 0
  );

  // ── Manager dashboard mutations ──────────────────────────────────────────

  setManagerDashboard(data: {
    kpi:                  ManagerDashboardKpi;
    latestTasks:          DashboardLatestTask[];
    performanceScorecard: PerformanceScorecard;
    warningList:          WarningEntry[];
    topPerformers:        TopPerformerEntry[];
  }): void {
    this._managerKpi.set(data.kpi);
    this._managerLatestTasks.set(data.latestTasks);
    this._performanceScorecard.set(data.performanceScorecard);
    this._warningList.set(data.warningList);
    this._topPerformers.set(data.topPerformers);
  }

  // ── Raw task list mutations (DH path) ────────────────────────────────────

  setTasks(tasks: MainTask[]): void  { this._tasks.set(tasks); }
  setLoading(v: boolean): void       { this._loading.set(v); }
  setError(msg: string | null): void { this._error.set(msg); }

  addTask(task: MainTask): void {
    this._tasks.update(list => [task, ...list]);
  }

  updateTask(updated: MainTask): void {
    this._tasks.update(list =>
      list.map(t => (t.id === updated.id ? updated : t))
    );
  }

  removeTask(id: number): void {
    this._tasks.update(list => list.filter(t => t.id !== id));
  }

  patchTask(id: number, patch: Partial<MainTask>): void {
    this._tasks.update(list =>
      list.map(t => (t.id === id ? { ...t, ...patch } : t))
    );
  }

  /** Clears all manager-dashboard-specific state (call on logout). */
  clearManagerData(): void {
    this._managerKpi.set(null);
    this._managerLatestTasks.set([]);
    this._performanceScorecard.set(null);
    this._warningList.set([]);
    this._topPerformers.set([]);
    this._tasks.set([]);
  }
}