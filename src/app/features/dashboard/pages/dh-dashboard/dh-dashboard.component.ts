// src/app/features/dashboard/pages/dh-dashboard/dh-dashboard.component.ts
//
// FIX: EmployeeRow.full_name → fullName; task.assigned_to → assignedTo;
//      emp.full_name → emp.fullName throughout template and class.
import {
  Component, OnInit, inject, signal, computed, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink }   from '@angular/router';
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';

import { SkeletonModule }    from 'primeng/skeleton';
import { TooltipModule }     from 'primeng/tooltip';
import { ProgressBarModule } from 'primeng/progressbar';
import {
  LucideAngularModule,
  ClipboardList, ListChecks, Bell, RefreshCw,
  AlertCircle, ChevronRight, Users,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

import { AuthStore }       from '@features/auth/store/auth.store';
import { MainTaskService } from '@features/main-tasks/services/main-task.service';
import { RequestService }  from '@features/main-tasks/services/request.service';
import { MainTask }        from '@features/main-tasks/models/main-task.model';
import { InitialsPipe }    from '@shared/pipes/initials.pipe';

// FIX: EmployeeRow uses camelCase — was { full_name: string } which resolved
// to undefined since caseInterceptor converts task.assigned_to → assignedTo,
// and assignedTo.full_name → fullName.
interface EmployeeRow {
  id:       number;
  fullName: string;   // was full_name
  title:    string;
  subtasks: number;
  progress: number;
  status:   'active' | 'at_capacity' | 'inactive';
}

@Component({
  selector: 'app-dh-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterLink,
    SkeletonModule, TooltipModule, ProgressBarModule,
    LucideAngularModule,
    InitialsPipe,
  ],
  providers: [
    {
      provide: LUCIDE_ICONS, multi: true,
      useValue: new LucideIconProvider({
        ClipboardList, ListChecks, Bell, RefreshCw, AlertCircle, ChevronRight, Users,
      }),
    },
  ],
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(14px)' }),
        animate('380ms 60ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
    trigger('staggerRows', [
      transition('* => *', [
        query(':enter', [
          style({ opacity: 0, transform: 'translateX(-8px)' }),
          stagger(55, [
            animate('340ms ease-out', style({ opacity: 1, transform: 'translateX(0)' })),
          ]),
        ], { optional: true }),
      ]),
    ]),
  ],
  template: `
    <div class="dh-page">

      <!-- ── Stat cards row ───────────────────────────────────── -->
      <div class="stat-row" @fadeUp>

        <div class="stat-card">
          <div class="stat-card__top">
            <div class="stat-icon-wrap stat-icon-wrap--blue">
              <lucide-icon name="clipboard-list" [size]="22" />
            </div>
            <div class="stat-text">
              <p class="stat-label">TOTAL TASKS | إجمالي المهام</p>
              @if (loading()) {
                <p-skeleton height="2.4rem" width="80px" borderRadius="8px" />
              } @else {
                <p class="stat-value">{{ tasks().length.toLocaleString() }}</p>
              }
            </div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card__top">
            <div class="stat-icon-wrap stat-icon-wrap--orange">
              <lucide-icon name="list-checks" [size]="22" />
            </div>
            <div class="stat-text">
              <p class="stat-label">PENDING SUB-TASKS | مهام فرعية معلقة</p>
              @if (loading()) {
                <p-skeleton height="2.4rem" width="60px" borderRadius="8px" />
              } @else {
                <p class="stat-value">{{ pendingSubtasks() }}</p>
              }
            </div>
          </div>
          @if (!loading()) {
            <div class="stat-card__bar"></div>
          }
        </div>

        <div class="stat-card stat-card--danger" [class.stat-card--pulse]="pendingRequests() > 0">
          <div class="stat-card__top">
            <div class="stat-icon-wrap stat-icon-wrap--red">
              <lucide-icon name="bell" [size]="22" />
            </div>
            <div class="stat-text">
              <p class="stat-label">REQUESTS | الطلبات المعلقة</p>
              @if (loadingRequests()) {
                <p-skeleton height="2.4rem" width="50px" borderRadius="8px" />
              } @else {
                <p class="stat-value">{{ pendingRequests().toString().padStart(2, '0') }}</p>
              }
            </div>
          </div>
          @if (pendingRequests() > 0) {
            <a routerLink="/requests" class="action-required-link">ACTION REQUIRED →</a>
          }
        </div>

      </div>

      @if (error()) {
        <div class="error-banner" @fadeUp>
          <lucide-icon name="alert-circle" [size]="14" />
          {{ error() }}
          <button class="retry-btn" (click)="load()">
            <lucide-icon name="refresh-cw" [size]="13" /> Retry
          </button>
        </div>
      }

      <!-- ── Department Overview table ────────────────────────── -->
      <div class="overview-panel" @fadeUp>

        <div class="overview-header">
          <div>
            <h2 class="overview-title">Department Overview</h2>
            <p class="overview-sub">نظرة عامة على القسم</p>
          </div>
          <a routerLink="/my-department" class="view-all-btn">
            VIEW ALL STAFF <lucide-icon name="chevron-right" [size]="14" />
          </a>
        </div>

        <div class="ov-table-header">
          <span>EMPLOYEE الموظف</span>
          <span>SUB-TASKS المهام</span>
          <span>PROGRESS التقدم</span>
          <span>STATUS الحالة</span>
        </div>

        @if (loading()) {
          @for (i of [1,2,3]; track i) {
            <div class="ov-row ov-row--skeleton">
              <div class="emp-cell">
                <p-skeleton shape="circle" size="42px" />
                <div>
                  <p-skeleton height="0.85rem" width="130px" borderRadius="5px" />
                  <p-skeleton height="0.65rem" width="90px" styleClass="mt-1" borderRadius="5px" />
                </div>
              </div>
              <p-skeleton height="1.1rem" width="26px" borderRadius="5px" />
              <p-skeleton height="8px" borderRadius="4px" />
              <p-skeleton height="1.5rem" width="70px" borderRadius="20px" />
            </div>
          }

        } @else if (employeeRows().length === 0) {
          <div class="ov-empty">
            <lucide-icon name="users" [size]="28" />
            <p>No employees assigned to your department yet.</p>
          </div>

        } @else {
          <div [@staggerRows]="employeeRows().length">
            @for (emp of employeeRows(); track emp.id) {
              <div class="ov-row">

                <!-- FIX: emp.fullName (was emp.full_name) -->
                <div class="emp-cell">
                  <div class="emp-avatar">{{ emp.fullName | initials }}</div>
                  <div>
                    <p class="emp-name">{{ emp.fullName }}</p>
                    <p class="emp-title">{{ emp.title }}</p>
                  </div>
                </div>

                <span class="subtask-count">
                  {{ emp.subtasks.toString().padStart(2, '0') }}
                </span>

                <div class="progress-wrap">
                  <div class="progress-track">
                    <div class="progress-fill"
                         [style.width.%]="emp.progress"
                         [class.progress-fill--full]="emp.progress >= 90">
                    </div>
                  </div>
                </div>

                <span class="status-chip" [ngClass]="statusChipClass(emp.status)">
                  {{ statusLabel(emp.status) }}
                </span>

              </div>
            }
          </div>
        }

      </div>
    </div>
  `,
  styleUrl: './dh-dashboard.component.scss',
})
export class DhDashboardComponent implements OnInit {
  readonly store      = inject(AuthStore);
  private taskSvc     = inject(MainTaskService);
  private requestSvc  = inject(RequestService);

  tasks           = signal<MainTask[]>([]);
  loading         = signal(true);
  loadingRequests = signal(true);
  error           = signal<string | null>(null);
  pendingRequests = signal(0);

  pendingSubtasks = computed(() =>
    // subtask_count is not on the MainTask list response by default.
    // If SubTaskViewSet returns a subtasks_count annotation, map it here.
    // For now, counts tasks not yet completed as a proxy.
    this.tasks().filter(t => t.status !== 'completed').length
  );

  /**
   * FIX: was accessing task.assigned_to (snake_case → undefined after caseInterceptor).
   * Now uses task.assignedTo (camelCase) and emp.fullName (was emp.full_name).
   */
  employeeRows = computed((): EmployeeRow[] => {
    const seen = new Map<number, EmployeeRow>();
    for (const task of this.tasks()) {
      const emp = task.assignedTo;  // FIX: was task.assigned_to
      if (!emp) continue;
      if (!seen.has(emp.id)) {
        seen.set(emp.id, {
          id:       emp.id,
          fullName: emp.fullName,           // FIX: was emp.full_name
          title:    emp.department ?? 'Employee',
          subtasks: 0,
          progress: 0,
          status:   'active',
        });
      }
    }
    return Array.from(seen.values());
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.taskSvc.getMyTasks().subscribe({
      next: (res) => {
        this.tasks.set(res.results);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message ?? 'Failed to load tasks.');
        this.loading.set(false);
      },
    });

    this.requestSvc.getPendingRequests().subscribe({
      next: (res) => {
        this.pendingRequests.set(res.count);
        this.loadingRequests.set(false);
      },
      error: () => this.loadingRequests.set(false),
    });
  }

  statusChipClass(s: EmployeeRow['status']): string {
    const map: Record<EmployeeRow['status'], string> = {
      active:      'chip--active',
      at_capacity: 'chip--capacity',
      inactive:    'chip--inactive',
    };
    return map[s];
  }

  statusLabel(s: EmployeeRow['status']): string {
    const map: Record<EmployeeRow['status'], string> = {
      active:      'ACTIVE',
      at_capacity: 'AT CAPACITY',
      inactive:    'INACTIVE',
    };
    return map[s];
  }
}