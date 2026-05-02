// src/app/features/employee/pages/my-subtasks/my-subtasks.component.ts
//
// FIX -998113: RouterLink removed from imports[] — not used in this template.

import {
  Component, OnInit, inject, signal, computed, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule }  from '@angular/common';
import { FormsModule }   from '@angular/forms';
// ① RouterLink removed — not used in template
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';
import { SkeletonModule }  from 'primeng/skeleton';
import { SelectModule }    from 'primeng/select';
import { TooltipModule }   from 'primeng/tooltip';
import { ToastModule }     from 'primeng/toast';
import { MessageService }  from 'primeng/api';
import {
  LucideAngularModule,
  List, LayoutGrid, SlidersHorizontal,
  Clock, ClipboardCheck, CheckSquare, CalendarX,
  Eye, RefreshCw, AlertTriangle, ChevronLeft, ChevronRight,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

import { SubTaskService }   from '@features/main-tasks/services/subtask.service';
import { SubTaskStore }     from '@features/main-tasks/store/subtask.store';
import { SubTask, SubTaskStatus, SUBTASK_TRANSITIONS } from '@features/main-tasks/models/subtask.model';
import { SearchService }    from '@core/services/search.service';
import { I18nService }      from '@core/services/i18n.service';
import { DueDatePipe }      from '@shared/pipes/due-date.pipe';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-my-subtasks',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    // ① RouterLink intentionally NOT imported — it is not used in this template
    SkeletonModule, SelectModule, TooltipModule, ToastModule,
    LucideAngularModule, DueDatePipe,
  ],
  providers: [
    MessageService,
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({
      List, LayoutGrid, SlidersHorizontal, Clock, ClipboardCheck,
      CheckSquare, CalendarX, Eye, RefreshCw, AlertTriangle, ChevronLeft, ChevronRight,
    })},
  ],
  animations: [
    trigger('staggerRows', [
      transition('* => *', [
        query(':enter', [
          style({ opacity:0, transform:'translateY(8px)' }),
          stagger(40, [ animate('280ms ease-out', style({ opacity:1, transform:'translateY(0)' })) ]),
        ], { optional:true }),
      ]),
    ]),
  ],
  template: `
    <p-toast position="top-center" />
    <div class="my-tasks-page">

      <!-- Header -->
      <div class="page-header">
        <div>
          <p class="section-tag">{{ t('taskManagement') | uppercase }}</p>
          <h1 class="page-title">{{ t('myTasksTitle') }}</h1>
          <p class="page-sub">{{ t('myTasksSubtitle') }}</p>
        </div>
        <div class="page-header-right">
          <div class="view-toggle">
            <button class="view-btn" [class.view-btn--active]="viewMode() === 'list'" (click)="viewMode.set('list')">
              <lucide-icon name="list" [size]="14" /> {{ t('listView') }}
            </button>
            <button class="view-btn" [class.view-btn--active]="viewMode() === 'grid'" (click)="viewMode.set('grid')">
              <lucide-icon name="layout-grid" [size]="14" /> {{ t('gridView') }}
            </button>
          </div>
          <button class="filter-btn">
            <lucide-icon name="sliders-horizontal" [size]="14" /> {{ t('filter') | uppercase }}
          </button>
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="kpi-row">
        <div class="kpi-card">
          <div class="kpi-card__icon kpi-card__icon--orange"><lucide-icon name="clock" [size]="22" /></div>
          <div class="kpi-card__data">
            <span class="kpi-num">{{ store.pendingCount() }}</span>
            <p class="kpi-label">{{ t('pendingTasks') }}</p>
            <span class="kpi-delta kpi-delta--up">↑ +2</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card__icon kpi-card__icon--purple"><lucide-icon name="clipboard-check" [size]="22" /></div>
          <div class="kpi-card__data">
            <span class="kpi-num">{{ store.byStatus()['awaiting_review'].length | number:'2.0-0' }}</span>
            <p class="kpi-label">{{ t('reviewRequired') }}</p>
            <span class="kpi-delta kpi-delta--neutral">{{ t('noChange') }}</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card__icon kpi-card__icon--green"><lucide-icon name="check-square" [size]="22" /></div>
          <div class="kpi-card__data">
            <span class="kpi-num">{{ store.progressPct() }}%</span>
            <p class="kpi-label">{{ t('completionRate') }}</p>
            <span class="kpi-delta kpi-delta--up">↑ +5.2%</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card__icon kpi-card__icon--red"><lucide-icon name="calendar-x" [size]="22" /></div>
          <div class="kpi-card__data">
            <span class="kpi-num">{{ store.overdueCount() | number:'2.0-0' }}</span>
            <p class="kpi-label">{{ t('upcomingDeadlinesCount') }}</p>
            <span class="kpi-delta kpi-delta--warn">{{ t('nextNHours', { n: 4 }) }}</span>
          </div>
        </div>
      </div>

      @if (store.error()) {
        <div class="inline-error">
          {{ store.error() }}
          <button class="retry-btn" (click)="load()">
            <lucide-icon name="refresh-cw" [size]="13" /> {{ t('retry') }}
          </button>
        </div>
      }

      <!-- Task Table -->
      <div class="table-card">
        <div class="task-table-header">
          <span>{{ t('taskTitle') | uppercase }}</span>
          <span>{{ t('mainTaskParent') | uppercase }}</span>
          <span>{{ t('deadline') | uppercase }}</span>
          <span>{{ t('priority') | uppercase }}</span>
          <span>{{ t('status') | uppercase }}</span>
          <span>{{ t('actions') | uppercase }}</span>
        </div>

        @if (store.loading()) {
          @for (i of [1,2,3,4]; track i) {
            <div class="task-row task-row--skeleton">
              <div><p-skeleton height="0.9rem" width="60%" borderRadius="4px" /></div>
              <p-skeleton height="0.8rem" width="120px" borderRadius="4px" />
              <p-skeleton height="0.8rem" width="80px" borderRadius="4px" />
              <p-skeleton height="1.5rem" width="60px" borderRadius="6px" />
              <p-skeleton height="1.8rem" width="130px" borderRadius="8px" />
              <p-skeleton height="1.8rem" width="72px" borderRadius="7px" />
            </div>
          }
        } @else if (paginatedTasks().length === 0) {
          <div class="table-empty"><p>{{ t('noData') }}</p></div>
        } @else {
          <div [@staggerRows]="paginatedTasks().length">
            @for (task of paginatedTasks(); track task.id) {
              <div class="task-row"
                   [class.task-row--completed]="task.status === 'completed'"
                   [class.task-row--overdue]="task.isOverdue">

                <!-- Title + Sub-ID -->
                <div class="task-title-cell">
                  <p class="task-name" [class.task-name--strikethrough]="task.status === 'completed'">
                    {{ task.title }}
                  </p>
                  <span class="task-sub-id">SUB-{{ task.id.toString().padStart(4, '0') }}</span>
                </div>

                <!-- Main task parent -->
                <div class="main-task-cell">
                  <span class="main-task-dot" [style.background]="parentColor(task)"></span>
                  <span class="main-task-name">{{ task.mainTask.title }}</span>
                </div>

                <!-- Deadline -->
                <div class="deadline-cell" [class.deadline-cell--overdue]="task.isOverdue">
                  <p class="deadline-date" [class.deadline-date--red]="task.isOverdue">
                    {{ task.dueDate ?? '—' }}
                  </p>
                  <p class="deadline-relative" [class.deadline-relative--red]="task.isOverdue">
                    {{ task.isOverdue ? t('overdue') : (task.dueDate ? (task.dueDate | dueDate) : '') }}
                  </p>
                </div>

                <!-- Priority -->
                <div>
                  <span class="priority-badge priority--medium">{{ t('medium') }}</span>
                </div>

                <!-- Status select -->
                <div (click)="$event.stopPropagation()">
                  @if (task.status === 'completed') {
                    <span class="status-chip status-chip--completed">
                      <lucide-icon name="check-square" [size]="12" /> {{ t('completedStatus') | uppercase }}
                    </span>
                  } @else {
                    <p-select
                      [ngModel]="task.status"
                      (ngModelChange)="updateStatus(task, $event)"
                      [options]="getStatusOptions(task)"
                      optionLabel="label" optionValue="value"
                      styleClass="sync-select status-select"
                      appendTo="body"
                      [disabled]="advancing() === task.id"
                    />
                  }
                </div>

                <!-- Actions -->
                <div class="actions-cell">
                  @if (task.status === 'completed') {
                    <button class="details-btn">
                      <lucide-icon name="eye" [size]="13" /> {{ t('details') }}
                    </button>
                  } @else {
                    <button class="update-btn"
                            [disabled]="advancing() === task.id"
                            (click)="advanceStatus(task)">
                      {{ advancing() === task.id ? '…' : t('update') | uppercase }}
                    </button>
                  }
                </div>

              </div>
            }
          </div>
        }

        <!-- Pagination -->
        @if (!store.loading() && store.total() > 0) {
          <div class="pagination-row">
            <span class="pagination-info">
              {{ t('showingOf', { showing: pageEnd(), total: store.total() }) | uppercase }}
            </span>
            <div class="page-btns">
              <button class="page-nav" [disabled]="currentPage() === 1" (click)="prevPage()">
                <lucide-icon name="chevron-left" [size]="16" />
              </button>
              @for (p of visiblePages(); track p) {
                @if (p === -1) { <span class="page-ellipsis">…</span> }
                @else {
                  <button class="page-num" [class.page-num--active]="p === currentPage()" (click)="goToPage(p)">
                    {{ p }}
                  </button>
                }
              }
              <button class="page-nav" [disabled]="pageEnd() >= store.total()" (click)="nextPage()">
                <lucide-icon name="chevron-right" [size]="16" />
              </button>
            </div>
          </div>
        }
      </div>

      <!-- Urgent alert -->
      @if (store.overdueCount() > 0) {
        <div class="urgent-banner">
          <div class="urgent-banner__icon"><lucide-icon name="alert-triangle" [size]="20" /></div>
          <div class="urgent-banner__content">
            <span class="urgent-label">{{ t('urgentRequirement') | uppercase }}</span>
            <p class="urgent-text">
              {{ store.overdueCount() }} overdue sub-task{{ store.overdueCount() !== 1 ? 's' : '' }}
              require{{ store.overdueCount() === 1 ? 's' : '' }} your immediate attention.
            </p>
          </div>
          <span class="view-schedule-btn">VIEW SCHEDULE →</span>
        </div>
      }

    </div>
  `,
  styles: [`
    .my-tasks-page { font-family:'DM Sans',Arial,sans-serif; color:#0f172a; }
    .section-tag { font-size:10.5px; font-weight:700; color:#2B3EC6; letter-spacing:0.8px; text-transform:uppercase; margin:0 0 4px; }
    .page-title { font-size:26px; font-weight:700; margin:0 0 4px; }
    .page-sub { font-size:13px; color:#64748b; margin:0; }
    .page-header { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:22px; }
    .page-header-right { display:flex; align-items:center; gap:10px; }
    .view-toggle { display:flex; background:#f1f5f9; border-radius:8px; padding:3px; }
    .view-btn { display:flex; align-items:center; gap:5px; padding:6px 12px; border:none; background:transparent; border-radius:6px; font-size:12.5px; color:#64748b; cursor:pointer; font-family:'DM Sans',sans-serif; transition:all 0.15s; }
    .view-btn--active { background:#fff; color:#2B3EC6; font-weight:600; box-shadow:0 1px 4px rgba(0,0,0,0.08); }
    .filter-btn { display:flex; align-items:center; gap:6px; padding:8px 14px; border:1.5px solid #e2e8f0; border-radius:8px; background:#fff; font-size:12.5px; font-weight:600; color:#374151; cursor:pointer; }
    .kpi-row { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:22px; }
    .kpi-card { background:#fff; border-radius:12px; border:1px solid #e8ecf2; padding:16px 18px; display:flex; align-items:flex-start; gap:14px; box-shadow:0 2px 8px rgba(15,23,42,0.04); }
    .kpi-card__icon { width:48px; height:48px; border-radius:12px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .kpi-card__icon--orange { background:#fff7ed; color:#ea580c; }
    .kpi-card__icon--purple { background:#f5f3ff; color:#7c3aed; }
    .kpi-card__icon--green  { background:#f0fdf4; color:#16a34a; }
    .kpi-card__icon--red    { background:#fef2f2; color:#dc2626; }
    .kpi-card__data { flex:1; }
    .kpi-num { font-size:32px; font-weight:700; color:#0f172a; display:block; line-height:1; }
    .kpi-label { font-size:12px; color:#94a3b8; margin:4px 0; }
    .kpi-delta { font-size:11px; font-weight:600; }
    .kpi-delta--up     { color:#16a34a; } .kpi-delta--neutral { color:#94a3b8; } .kpi-delta--warn { color:#ea580c; }
    .table-card { background:#fff; border-radius:14px; border:1px solid #e8ecf2; overflow:hidden; box-shadow:0 2px 8px rgba(15,23,42,0.04); margin-bottom:16px; }
    .task-table-header { display:grid; grid-template-columns:2fr 1.5fr 1fr 0.8fr 1.4fr 1fr; padding:10px 20px; background:#f8fafc; border-bottom:1px solid #e8ecf2; font-size:11px; font-weight:700; color:#94a3b8; letter-spacing:0.5px; }
    .task-row { display:grid; grid-template-columns:2fr 1.5fr 1fr 0.8fr 1.4fr 1fr; padding:14px 20px; border-bottom:1px solid #f1f5f9; align-items:center; transition:background 0.12s; }
    .task-row:hover { background:#fafbfe; } .task-row:last-child { border-bottom:none; }
    .task-row--completed { opacity:0.65; } .task-row--overdue { background:rgba(239,68,68,0.03); } .task-row--skeleton { background:#fafbfe; }
    .table-empty { padding:32px; text-align:center; color:#94a3b8; font-size:13px; }
    .task-name { font-size:14px; font-weight:600; color:#0f172a; margin:0 0 2px; }
    .task-name--strikethrough { text-decoration:line-through; color:#94a3b8; }
    .task-sub-id { font-size:11px; color:#94a3b8; }
    .main-task-cell { display:flex; align-items:center; gap:7px; }
    .main-task-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
    .main-task-name { font-size:13px; color:#374151; }
    .deadline-date { font-size:13px; font-weight:600; margin:0; color:#0f172a; }
    .deadline-date--red { color:#ef4444; }
    .deadline-relative { font-size:11px; color:#94a3b8; margin:2px 0 0; }
    .deadline-relative--red { color:#ef4444; font-weight:600; text-transform:uppercase; }
    .priority-badge { padding:4px 10px; border-radius:20px; font-size:11.5px; font-weight:600; }
    .priority--medium { background:#e0f2fe; color:#0369a1; }
    .priority--high   { background:#fef9c3; color:#a16207; }
    .priority--urgent { background:#fee2e2; color:#dc2626; }
    .priority--low    { background:#f0fdf4; color:#15803d; }
    .status-chip { display:inline-flex; align-items:center; gap:5px; padding:5px 10px; border-radius:20px; font-size:11px; font-weight:700; }
    .status-chip--completed { background:#ecfdf5; color:#059669; }
    :host ::ng-deep .status-select .p-select { border-radius:8px; border:1.5px solid #e2e8f0; font-size:12.5px; min-width:130px; }
    :host ::ng-deep .status-select .p-select:hover { border-color:#2B3EC6; }
    :host ::ng-deep .p-select-overlay { border-radius:10px; box-shadow:0 8px 24px rgba(15,23,42,0.12); }
    :host ::ng-deep .p-select-option { font-size:12.5px; padding:8px 12px; }
    :host ::ng-deep .p-select-option:hover { background:rgba(43,62,198,0.06); }
    :host ::ng-deep .p-select-option.p-selected { background:rgba(43,62,198,0.1); color:#2B3EC6; font-weight:600; }
    .actions-cell { display:flex; align-items:center; gap:8px; }
    .update-btn { padding:7px 16px; background:#0f172a; color:#fff; border:none; border-radius:8px; font-size:12px; font-weight:700; cursor:pointer; transition:background 0.15s; }
    .update-btn:hover { background:#2B3EC6; } .update-btn:disabled { opacity:0.5; cursor:not-allowed; }
    .details-btn { display:inline-flex; align-items:center; gap:5px; padding:7px 12px; border:1.5px solid #e2e8f0; border-radius:8px; background:#f8fafc; font-size:12px; font-weight:600; color:#64748b; cursor:pointer; }
    .pagination-row { display:flex; align-items:center; justify-content:space-between; padding:14px 20px; border-top:1px solid #f1f5f9; }
    .pagination-info { font-size:11px; color:#94a3b8; font-weight:700; letter-spacing:0.4px; }
    .page-btns { display:flex; align-items:center; gap:4px; }
    .page-nav { width:30px; height:30px; border:1.5px solid #e2e8f0; border-radius:7px; background:#fff; color:#64748b; display:flex; align-items:center; justify-content:center; cursor:pointer; transition:all 0.12s; }
    .page-nav:hover:not(:disabled) { border-color:#2B3EC6; color:#2B3EC6; } .page-nav:disabled { opacity:0.4; cursor:not-allowed; }
    .page-num { min-width:30px; height:30px; padding:0 6px; border:1.5px solid #e2e8f0; border-radius:7px; background:#fff; color:#374151; font-size:12.5px; font-weight:600; cursor:pointer; }
    .page-num--active { background:#2B3EC6; border-color:#2B3EC6; color:#fff; }
    .page-ellipsis { padding:0 6px; color:#94a3b8; font-size:14px; }
    .urgent-banner { display:flex; align-items:center; gap:14px; padding:16px 20px; background:#fef9f9; border:1.5px solid #fca5a5; border-radius:12px; border-left:4px solid #ef4444; }
    .urgent-banner__icon { width:40px; height:40px; border-radius:10px; background:#fef2f2; color:#ef4444; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .urgent-banner__content { flex:1; }
    .urgent-label { font-size:10.5px; font-weight:700; color:#ef4444; letter-spacing:0.6px; text-transform:uppercase; display:block; margin-bottom:2px; }
    .urgent-text { font-size:13px; color:#374151; margin:0; }
    .view-schedule-btn { font-size:12px; font-weight:700; color:#2B3EC6; cursor:pointer; white-space:nowrap; }
    .inline-error { display:flex; align-items:center; gap:8px; background:#fef2f2; border:1px solid #fca5a5; color:#ef4444; padding:8px 12px; border-radius:8px; font-size:12.5px; margin-bottom:16px; }
    .retry-btn { background:none; border:1px solid currentColor; padding:3px 8px; border-radius:6px; font-size:11px; cursor:pointer; display:inline-flex; align-items:center; gap:4px; }
  `],
})
export class MySubtasksComponent implements OnInit {
  readonly store     = inject(SubTaskStore);
  readonly i18n      = inject(I18nService);
  readonly searchSvc = inject(SearchService);
  private  svc       = inject(SubTaskService);
  private  toast     = inject(MessageService);

  viewMode    = signal<'list' | 'grid'>('list');
  currentPage = signal(1);
  advancing   = signal<number | null>(null);

  readonly t = (key: string, vars?: Record<string, string | number>) => this.i18n.t(key, vars);

  readonly filteredTasks = computed(() => {
    const q = this.searchSvc.query().toLowerCase();
    if (!q) return this.store.subtasks();
    return this.store.subtasks().filter(s =>
      s.title.toLowerCase().includes(q) || s.mainTask.title.toLowerCase().includes(q)
    );
  });

  readonly paginatedTasks = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filteredTasks().slice(start, start + PAGE_SIZE);
  });
  readonly pageEnd    = computed(() => Math.min(this.currentPage() * PAGE_SIZE, this.filteredTasks().length));
  readonly totalPages = computed(() => Math.ceil(this.filteredTasks().length / PAGE_SIZE));

  readonly visiblePages = computed((): number[] => {
    const total = this.totalPages(); const cur = this.currentPage();
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: number[] = [1]; if (cur > 3) pages.push(-1);
    for (let p = Math.max(2, cur - 1); p <= Math.min(total - 1, cur + 1); p++) pages.push(p);
    if (cur < total - 2) pages.push(-1); pages.push(total);
    return pages;
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.store.setLoading(true); this.store.setError(null);
    this.svc.getMySubTasks().subscribe({
      next:  res => { this.store.setSubTasks(res.results); this.store.setLoading(false); },
      error: (err: Error) => { this.store.setError(err.message ?? 'Failed.'); this.store.setLoading(false); },
    });
  }

  getStatusOptions(task: SubTask): { label: string; value: SubTaskStatus }[] {
    const nexts = SUBTASK_TRANSITIONS[task.status] ?? [];
    const labels: Record<SubTaskStatus, string> = {
      not_started:     this.t('notStarted'),
      in_progress:     this.t('inProgressStatus'),
      awaiting_review: this.t('awaitingReview'),
      completed:       this.t('completedStatus'),
    };
    const all: { value: SubTaskStatus; label: string }[] = (Object.keys(labels) as SubTaskStatus[])
      .map(v => ({ value: v, label: labels[v] }));
    return all.filter(o => o.value === task.status || nexts.includes(o.value));
  }

  updateStatus(task: SubTask, newStatus: SubTaskStatus): void {
    if (newStatus === task.status) return;
    this.advancing.set(task.id);
    this.svc.updateSubTaskStatus(task.mainTask.id, task.id, { status: newStatus }).subscribe({
      next:  updated => { this.store.updateSubTask(updated); this.advancing.set(null); this.toast.add({ severity:'success', summary: this.t('success'), detail:`${updated.title} → ${newStatus.replace('_',' ')}`, life:3000 }); },
      error: (err: Error) => { this.toast.add({ severity:'error', summary: this.t('error'), detail: err.message ?? 'Failed.', life:4000 }); this.advancing.set(null); },
    });
  }

  advanceStatus(task: SubTask): void {
    const nexts = SUBTASK_TRANSITIONS[task.status];
    if (nexts?.length) this.updateStatus(task, nexts[0]);
  }

  parentColor(task: SubTask): string {
    const colors = ['#3b82f6','#8b5cf6','#10b981','#f59e0b','#ef4444'];
    return colors[task.mainTask.id % colors.length];
  }

  prevPage(): void { this.currentPage.update(p => Math.max(1, p - 1)); }
  nextPage(): void { this.currentPage.update(p => p + 1); }
  goToPage(p: number): void { this.currentPage.set(p); }
}