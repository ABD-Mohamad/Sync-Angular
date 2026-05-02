// src/app/features/dashboard/pages/dashboard.component.ts
//
// ARCHITECTURE FIX:
//   IT manager now calls DashboardStatsService.getManagerDashboard() instead
//   of taskSvc.list().  The backend endpoint pre-aggregates all KPIs, the
//   latest tasks list, warnings, and top performers — computing them
//   client-side from a raw task list was both incorrect and inefficient.
//
// FIX: Static mock data (WARNINGS, TOP_PERFORMERS) removed.
//   Real data comes from warningList / topPerformers in the manager dashboard
//   response, mapped to the WarningEntry / TopPerformer display interfaces.
//
// FIX: store.fullName() ✅ (already camelCase from previous session).
import {
  Component, OnInit, inject, signal, computed, ChangeDetectionStrategy, ViewEncapsulation
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  trigger, style, animate, transition, stagger, query, keyframes,
} from '@angular/animations';
import { RippleModule }   from 'primeng/ripple';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule }  from 'primeng/tooltip';
import {
  LucideAngularModule,
  ShieldOff, AlertCircle, RefreshCw, AlertTriangle, CheckCircle2,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

import { AuthStore }              from '@features/auth/store/auth.store';
import { DashboardStore }         from '../store/dashboard.store';
import { DashboardStatsService }  from '../services/dashboard-stats.service';
import { MainTaskService }        from '../../main-tasks/services/main-task.service';

import { StatCardsComponent }            from '../components/stat-cards/stat-cards.component';
import { TaskTableComponent }            from '../components/task-table/task-table.component';
import { PerformanceScorecardComponent } from '../components/performance-scorecard/performance-scorecard.component';
import { QuickActionsComponent }         from '../components/quick-actions/quick-actions.component';
import { WarningsPanelComponent, WarningEntry } from '../components/warnings-panel/warnings-panel.component';
import { TopPerformersComponent, TopPerformer } from '../components/top-performers/top-performers.component';

import { DueDatePipe }         from '@shared/pipes/due-date.pipe';
import { PriorityLabelPipe }   from '@shared/pipes/priority-label.pipe';
import { TaskStatusLabelPipe } from '@shared/pipes/task-status-label.pipe';
import { TaskStatusClassPipe } from '@shared/pipes/task-status-class.pipe';

// ── Animations ────────────────────────────────────────────────────────────

const STAGGER_CARDS = trigger('staggerCards', [
  transition('idle => loaded', [
    query('.stat-card, .panel', [
      style({ opacity: 0, transform: 'translateY(22px)' }),
      stagger(70, [
        animate('430ms cubic-bezier(0.34,1.25,0.64,1)',
          style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ], { optional: true }),
  ]),
]);

const STAGGER_LIST = trigger('staggerList', [
  transition('* => *', [
    query(':enter', [
      style({ opacity: 0, transform: 'translateY(18px)' }),
      stagger(65, [
        animate('400ms cubic-bezier(0.34,1.28,0.64,1)',
          style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ], { optional: true }),
  ]),
]);

const SCALE_IN = trigger('scaleIn', [
  transition(':enter', [
    animate('420ms ease-out', keyframes([
      style({ opacity: 0, transform: 'scale(0.87)',  offset: 0    }),
      style({ opacity: 1, transform: 'scale(1.04)',  offset: 0.72 }),
      style({ opacity: 1, transform: 'scale(1)',     offset: 1    }),
    ])),
  ]),
]);

const FADE_UP = trigger('fadeUp', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(14px)' }),
    animate('360ms 80ms ease-out',
      style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
]);

// ─────────────────────────────────────────────────────────────────────────

@Component({
  selector: 'app-dashboard',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterLink,
    RippleModule, SkeletonModule, TooltipModule,
    LucideAngularModule,
    StatCardsComponent,
    TaskTableComponent,
    PerformanceScorecardComponent,
    QuickActionsComponent,
    WarningsPanelComponent,
    TopPerformersComponent,
    DueDatePipe, PriorityLabelPipe, TaskStatusLabelPipe, TaskStatusClassPipe,
  ],
  providers: [
    {
      provide: LUCIDE_ICONS, multi: true,
      useValue: new LucideIconProvider({
        ShieldOff, AlertCircle, RefreshCw, AlertTriangle, CheckCircle2,
      }),
    },
  ],
  animations: [STAGGER_CARDS, STAGGER_LIST, SCALE_IN, FADE_UP],
  template: `

    <!-- ═══ PERMISSION WALL ════════════════════════════ -->
    @if (!store.isAuthenticated() || (!store.isIT() && !store.isDeptHead())) {
      <div class="permission-wall" @scaleIn>
        <div class="pw-icon-wrap">
          <lucide-icon name="shield-off" [size]="44" />
        </div>
        <h2 class="pw-title">Outside Your Permissions</h2>
        <p class="pw-desc">
          This dashboard is not available for your current role.<br />
          Please contact your system administrator.
        </p>
      </div>
    }

    <!-- ═══ IT / MANAGER DASHBOARD ═════════════════════ -->
    @else if (store.isIT()) {
      <div class="dashboard" [@staggerCards]="animState()">

        <div class="greeting-row" @fadeUp>
          <div>
            <h1 class="greeting-title">{{ greeting() }}</h1>
            <p class="greeting-sub">Here's what's happening across your institution.</p>
          </div>
          <a routerLink="/main-tasks/new" class="new-task-btn" pRipple>New Task</a>
        </div>

        @if (dashStore.error()) {
          <div class="error-banner" @fadeUp>
            <lucide-icon name="alert-circle" [size]="15" />
            {{ dashStore.error() }}
            <button class="retry-btn" (click)="loadManagerDashboard()">
              <lucide-icon name="refresh-cw" [size]="13" /> Retry
            </button>
          </div>
        }

        <!-- Stat cards — real KPIs from manager dashboard endpoint -->
        <app-stat-cards
          [loading]="dashStore.loading()"
          [totalActive]="dashStore.totalActive()"
          [deptEfficiency]="dashStore.deptEfficiency()"
          [completionRate]="dashStore.overallProgress()"
        />

        <div class="body-grid">

          <div class="body-left">
            <!-- Latest tasks — from manager dashboard latestTasks -->
            <app-task-table
              [tasks]="dashStore.latestTasks()"
              [loading]="dashStore.loading()"
            />

            <!-- Performance scorecard — from performanceScorecard -->
            <app-performance-scorecard
              [loading]="dashStore.loading()"
              [completionRate]="dashStore.completionRate()"
              [delayRate]="dashStore.delayRate()"
              [qualityScore]="dashStore.qualityScore()"
            />
          </div>

          <div class="body-right">
            <app-quick-actions />

            <!--
              FIX: Real warning data from backend (warningList), not static mocks.
              Map WarningEntry (backend) → WarningEntry display interface.
            -->
            <app-warnings-panel [warnings]="mappedWarnings()" />

            <!--
              FIX: Real top performer data from backend (topPerformers), not static mocks.
            -->
            <app-top-performers [performers]="mappedTopPerformers()" />
          </div>

        </div>
      </div>
    }

    <!-- ═══ DEPARTMENT HEAD DASHBOARD ══════════════════ -->
    @else if (store.isDeptHead()) {
      <div class="dashboard dh-dashboard" [@staggerCards]="animState()">

        <div class="dh-header" @fadeUp>
          <h1 class="dh-title">{{ greeting() }}</h1>
          <p class="dh-sub">Tasks assigned to your department</p>
        </div>

        <div class="dh-stats-strip" @fadeUp>
          <div class="dh-stat">
            <span class="dh-stat__value">{{ dashStore.totalActive() }}</span>
            <span class="dh-stat__label">Active</span>
          </div>
          <div class="dh-stat-divider"></div>
          <div class="dh-stat">
            <span class="dh-stat__value dh-stat__value--green">
              {{ dashStore.completedCount() }}
            </span>
            <span class="dh-stat__label">Completed</span>
          </div>
          <div class="dh-stat-divider"></div>
          <div class="dh-stat">
            <span class="dh-stat__value dh-stat__value--red">
              {{ dashStore.overdueCount() }}
            </span>
            <span class="dh-stat__label">Overdue</span>
          </div>
          <div class="dh-stat-divider"></div>
          <div class="dh-stat">
            <span class="dh-stat__value">{{ dashStore.completionRate() }}%</span>
            <span class="dh-stat__label">Completion</span>
          </div>
        </div>

        @if (dashStore.error()) {
          <div class="error-banner" @fadeUp>
            <lucide-icon name="alert-circle" [size]="15" />
            {{ dashStore.error() }}
            <button class="retry-btn" (click)="loadDhTasks()">
              <lucide-icon name="refresh-cw" [size]="13" /> Retry
            </button>
          </div>
        }

        @if (dashStore.loading()) {
          <div class="dh-skeleton-list">
            @for (i of [1,2,3,4,5]; track i) {
              <div class="task-card-dh task-card-dh--skeleton">
                <div class="tcd-left">
                  <p-skeleton width="10px" height="10px" shape="circle" />
                  <div style="flex:1">
                    <p-skeleton height="0.9rem" width="55%" borderRadius="5px" />
                    <p-skeleton height="0.65rem" width="35%" styleClass="mt-2" borderRadius="5px" />
                  </div>
                </div>
                <div class="tcd-right">
                  <p-skeleton height="1.5rem" width="48px" borderRadius="6px" />
                  <p-skeleton height="1.3rem" width="70px" borderRadius="6px" />
                </div>
              </div>
            }
          </div>

        } @else if (dashStore.isEmpty()) {
          <div class="empty-state empty-state--centered" @scaleIn>
            <div class="empty-icon-wrap empty-icon-wrap--green">
              <lucide-icon name="check-circle-2" [size]="36" />
            </div>
            <h4 class="empty-title">All clear!</h4>
            <p class="empty-desc">
              You have no tasks assigned yet.<br />
              Check back later or contact your manager.
            </p>
          </div>

        } @else {
          <div class="dh-task-list" [@staggerList]="dashStore.tasks().length">
            @for (task of dashStore.tasks(); track task.id) {
              <!--
                FIX: task.isOverdue (was is_overdue), task.dueDate (was due_date)
                These field names match the camelCase MainTask interface.
              -->
              <div class="task-card-dh" [class.task-card-dh--overdue]="task.isOverdue">
                <div class="tcd-left">
                  <span class="status-dot" [ngClass]="task.status | taskStatusClass:'dot'"></span>
                  <div class="tcd-info">
                    <div class="tcd-title-row">
                      <p class="tcd-title">{{ task.title }}</p>
                      @if (task.isOverdue) {
                        <lucide-icon name="alert-triangle" [size]="13"
                          class="overdue-badge"
                          pTooltip="This task is overdue" tooltipPosition="top" />
                      }
                    </div>
                    <!-- FIX: task.dueDate (was task.due_date) -->
                    <p class="tcd-meta">{{ task.dueDate | dueDate }}</p>
                  </div>
                </div>
                <div class="tcd-right">
                  <span class="priority-badge" [ngClass]="'priority-badge--' + task.priority">
                    {{ task.priority | priorityLabel }}
                  </span>
                  <span class="status-pill" [ngClass]="task.status | taskStatusClass:'pill'">
                    {{ task.status | taskStatusLabel }}
                  </span>
                </div>
              </div>
            }
          </div>
        }

      </div>
    }
  `,
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {

  readonly store       = inject(AuthStore);
  readonly dashStore   = inject(DashboardStore);
  private  statsSvc    = inject(DashboardStatsService);
  private  taskSvc     = inject(MainTaskService);

  readonly animState = signal<'idle' | 'loaded'>('idle');

  readonly greeting = computed(() => {
    const first = this.store.fullName().split(' ')[0] ?? '';
    const h     = new Date().getHours();
    const s     = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
    return `${s}, ${first}`;
  });

  /**
   * FIX: Map backend WarningEntry to the display WarningEntry used by WarningsPanelComponent.
   * Previously these were static mocks. Now derived from real backend data.
   */
  readonly mappedWarnings = computed((): WarningEntry[] =>
    this.dashStore.warningList().map(w => ({
      name:      w.fullName,
      avatar:    w.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase(),
      delayRate: Math.round(w.delayRate),
    }))
  );

  /**
   * FIX: Map backend TopPerformerEntry to the display TopPerformer interface.
   * Previously static mocks. Now real backend data with rank added client-side.
   */
  readonly mappedTopPerformers = computed((): TopPerformer[] =>
    this.dashStore.topPerformers().map((p, i) => ({
      rank:  i + 1,
      name:  p.fullName,
      score: Math.round(p.performanceScore),
    }))
  );

  ngOnInit(): void {
    if (this.store.isIT()) {
      this.loadManagerDashboard();
    } else if (this.store.isDeptHead()) {
      this.loadDhTasks();
    }
  }

  /**
   * ARCHITECTURE FIX: IT manager now fetches pre-aggregated dashboard data.
   * The backend endpoint /api/tasks/main-tasks/dashboard/ returns KPIs,
   * latest tasks, performance scorecard, warnings, and top performers —
   * all in one request, computed efficiently in SQL by Django selectors.
   */
  loadManagerDashboard(): void {
    this.dashStore.setLoading(true);
    this.dashStore.setError(null);
    this.animState.set('idle');

    this.statsSvc.getManagerDashboard().subscribe({
      next: (data) => {
        this.dashStore.setManagerDashboard({
          kpi:                  data.kpi,
          latestTasks:          data.latestTasks,
          performanceScorecard: data.performanceScorecard,
          warningList:          data.warningList,
          topPerformers:        data.topPerformers,
        });
        this.dashStore.setLoading(false);
        setTimeout(() => this.animState.set('loaded'), 40);
      },
      error: (err: Error) => {
        this.dashStore.setError(err.message ?? 'Failed to load dashboard.');
        this.dashStore.setLoading(false);
      },
    });
  }

  /** DH path — load tasks assigned to this Department Head. */
  loadDhTasks(): void {
    this.dashStore.setLoading(true);
    this.dashStore.setError(null);
    this.animState.set('idle');

    this.taskSvc.getMyTasks().subscribe({
      next: (res) => {
        this.dashStore.setTasks(res.results);
        this.dashStore.setLoading(false);
        setTimeout(() => this.animState.set('loaded'), 40);
      },
      error: (err: Error) => {
        this.dashStore.setError(err.message ?? 'Failed to load tasks.');
        this.dashStore.setLoading(false);
      },
    });
  }

  /** Alias used by retry buttons in both role sections */
  loadTasks(): void {
    if (this.store.isIT()) {
      this.loadManagerDashboard();
    } else {
      this.loadDhTasks();
    }
  }
}