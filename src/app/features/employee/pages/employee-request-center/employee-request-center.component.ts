// src/app/features/employee/pages/employee-request-center/employee-request-center.component.ts
//
// Matches Image 2 exactly:
//  • "CENTRALIZED OPERATIONS" tag + "Request Center" heading + "+ New Request" button
//  • 4 stat cards: Total, Pending, Approved (with rate %), Rejected
//  • "REQUEST HISTORY" table: Type | Associated Task | Submission Date | New Deadline | Status | Action (⋮)
//  • Status badges: PENDING (orange) | APPROVED (green) | REJECTED (red)
//  • Bilingual EN/AR
import {
  Component, OnInit, inject, signal, computed, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule }  from '@angular/common';
import { FormsModule }   from '@angular/forms';
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';
import { SkeletonModule }  from 'primeng/skeleton';
import { TooltipModule }   from 'primeng/tooltip';
import { ToastModule }     from 'primeng/toast';
import { MessageService }  from 'primeng/api';
import {
  LucideAngularModule,
  Plus, ChevronRight, MoreVertical, RefreshCw, AlertCircle,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

import { RequestService }   from '@features/main-tasks/services/request.service';
import { TaskRequest, REQUEST_TYPE_LABELS, REQUEST_TYPE_LABELS_AR } from '@features/main-tasks/models/request.model';
import { I18nService }      from '@core/services/i18n.service';
import { NewRequestDialogComponent } from '../../components/new-request-dialog/new-request-dialog.component';

@Component({
  selector: 'app-employee-request-center',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    SkeletonModule, TooltipModule, ToastModule,
    LucideAngularModule, NewRequestDialogComponent,
  ],
  providers: [
    MessageService,
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({ Plus, ChevronRight, MoreVertical, RefreshCw, AlertCircle }) },
  ],
  animations: [
    trigger('fadeUp', [
      transition(':enter', [ style({ opacity:0, transform:'translateY(10px)' }), animate('300ms ease-out', style({ opacity:1, transform:'translateY(0)' })) ]),
    ]),
    trigger('staggerRows', [
      transition('* => *', [ query(':enter', [ style({ opacity:0, transform:'translateY(8px)' }), stagger(40, [ animate('260ms ease-out', style({ opacity:1, transform:'translateY(0)' })) ]) ], { optional:true }) ]),
    ]),
  ],
  template: `
    <div class="req-center" [dir]="i18n.isRtl() ? 'rtl' : 'ltr'">

      <!-- ── Page header ─────────────────────────────────────── -->
      <div class="page-header" @fadeUp>
        <div>
          <p class="section-tag">{{ t('centralizedOperations') | uppercase }}</p>
          <h1 class="page-title">{{ t('requestCenterTitle') }}</h1>
        </div>
        <button class="new-req-btn" (click)="showDialog.set(true)">
          <lucide-icon name="plus" [size]="16" />
          {{ t('newRequest') }}
        </button>
      </div>

      <!-- ── 4 Stat cards (Image 2 layout) ─────────────────── -->
      <div class="stats-row" @fadeUp>

        <!-- Total -->
        <div class="stat-card stat-card--blue">
          <p class="stat-label">{{ t('totalRequests') | uppercase }}</p>
          @if (loading()) { <p-skeleton height="3rem" width="80px" borderRadius="6px" /> }
          @else {
            <div class="stat-value-row">
              <span class="stat-value">{{ total() }}</span>
              <span class="stat-sub stat-sub--green">+{{ recentCount() }} {{ t('thisMonth', {n:recentCount()}) }}</span>
            </div>
          }
        </div>

        <!-- Pending -->
        <div class="stat-card stat-card--orange">
          <p class="stat-label">{{ t('pendingStatus') | uppercase }}</p>
          @if (loading()) { <p-skeleton height="3rem" width="60px" borderRadius="6px" /> }
          @else {
            <div class="stat-value-row">
              <span class="stat-value">{{ pendingCount() | number:'2.0-0' }}</span>
              <span class="stat-sub">{{ t('awaitingReviewStatus') }}</span>
            </div>
          }
        </div>

        <!-- Approved -->
        <div class="stat-card stat-card--green">
          <p class="stat-label">{{ t('approvedStatus') | uppercase }}</p>
          @if (loading()) { <p-skeleton height="3rem" width="60px" borderRadius="6px" /> }
          @else {
            <div class="stat-value-row">
              <span class="stat-value">{{ approvedCount() }}</span>
              <span class="stat-sub stat-sub--green">{{ t('approvalRate', { rate: approvalRate() }) }}</span>
            </div>
          }
        </div>

        <!-- Rejected -->
        <div class="stat-card stat-card--red">
          <p class="stat-label">{{ t('rejectedStatus') | uppercase }}</p>
          @if (loading()) { <p-skeleton height="3rem" width="60px" borderRadius="6px" /> }
          @else {
            <div class="stat-value-row">
              <span class="stat-value">{{ rejectedCount() | number:'2.0-0' }}</span>
              <span class="stat-sub stat-sub--red">{{ rejectedCount() > 0 ? t('needsCorrection') : '—' }}</span>
            </div>
          }
        </div>

      </div>

      <!-- ── Request History table ──────────────────────────── -->
      <div class="table-card" @fadeUp>

        <div class="table-card__header">
          <h3 class="table-card__title">{{ t('requestHistory') | uppercase }}</h3>
          <button class="view-log-btn">
            {{ t('viewDetailedLog') }}
            <lucide-icon name="chevron-right" [size]="14" />
          </button>
        </div>

        <!-- Column headers -->
        <div class="req-table-header">
          <span>{{ t('requestType') | uppercase }}</span>
          <span>{{ t('associatedTask') | uppercase }}</span>
          <span>{{ t('submissionDate') | uppercase }}</span>
          <span>{{ t('newDeadline') | uppercase }}</span>
          <span>{{ t('status') | uppercase }}</span>
          <span>{{ t('action') | uppercase }}</span>
        </div>

        @if (loading()) {
          @for (i of [1,2,3]; track i) {
            <div class="req-row">
              <div class="type-cell"><p-skeleton shape="circle" size="10px" style="margin-right:8px" /><p-skeleton height="0.9rem" width="80px" borderRadius="4px" /></div>
              <p-skeleton height="0.9rem" width="160px" borderRadius="4px" />
              <p-skeleton height="0.9rem" width="90px" borderRadius="4px" />
              <p-skeleton height="0.9rem" width="90px" borderRadius="4px" />
              <p-skeleton height="1.5rem" width="70px" borderRadius="20px" />
              <p-skeleton height="1.8rem" width="28px" borderRadius="6px" />
            </div>
          }
        } @else if (requests().length === 0) {
          <div class="table-empty">
            <p>{{ t('noRequests') }}</p>
            <button class="empty-new-btn" (click)="showDialog.set(true)">
              <lucide-icon name="plus" [size]="13" /> {{ t('newRequest') }}
            </button>
          </div>
        } @else {
          <div [@staggerRows]="requests().length">
            @for (req of requests(); track req.id) {
              <div class="req-row">

                <!-- Request Type (dot + label) -->
                <div class="type-cell">
                  <span class="type-dot" [class.type-dot--extension]="req.requestType === 'extension'" [class.type-dot--exemption]="req.requestType === 'exemption'"></span>
                  <span class="type-name">{{ typeLabel(req) }}</span>
                </div>

                <!-- Associated Task -->
                <span class="task-name">{{ req.subtask.title }}</span>

                <!-- Submission Date -->
                <span class="date-text">{{ formatDate(req.submittedAt) }}</span>

                <!-- New Deadline (only for approved extension) -->
                <span class="date-text">{{ req.requestType === 'extension' && req.status === 'approved' ? newDeadline(req) : t('naValue') }}</span>

                <!-- Status Badge -->
                <div>
                  <span class="status-badge" [ngClass]="'status-badge--' + req.status">
                    {{ statusLabel(req) }}
                  </span>
                </div>

                <!-- Action menu -->
                <div class="action-cell">
                  <button class="action-menu-btn" [pTooltip]="t('action')" tooltipPosition="left">
                    <lucide-icon name="more-vertical" [size]="16" />
                  </button>
                </div>

              </div>
            }
          </div>
        }
      </div>

    </div>

    <!-- New Request dialog -->
    @if (showDialog()) {
      <app-new-request-dialog (closed)="onDialogClosed()" />
    }
  `,
  styles: [`
    .req-center { font-family:'DM Sans',Arial,sans-serif; color:#0f172a; }

    /* Header */
    .section-tag { font-size:10.5px; font-weight:700; color:#2B3EC6; letter-spacing:0.8px; text-transform:uppercase; margin:0 0 4px; }
    .page-title  { font-size:28px; font-weight:800; color:#0f172a; margin:0; }
    .page-header { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:24px; }
    .new-req-btn { display:flex; align-items:center; gap:8px; padding:11px 22px; background:#2B3EC6; color:#fff; border:none; border-radius:12px; font-family:'DM Sans',sans-serif; font-size:14px; font-weight:700; cursor:pointer; box-shadow:0 4px 14px rgba(43,62,198,0.3); transition:all 0.2s; }
    .new-req-btn:hover { background:#1e2d9a; transform:translateY(-1px); }

    /* Stat cards */
    .stats-row { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:22px; }
    .stat-card { background:#fff; border-radius:14px; border:1px solid #e8ecf2; padding:18px 20px; box-shadow:0 2px 8px rgba(15,23,42,0.04); border-top:3px solid transparent; }
    .stat-card--blue   { border-top-color:#2B3EC6; }
    .stat-card--orange { border-top-color:#f59e0b; }
    .stat-card--green  { border-top-color:#10b981; }
    .stat-card--red    { border-top-color:#ef4444; }
    .stat-label { font-size:11px; font-weight:700; color:#94a3b8; letter-spacing:0.5px; text-transform:uppercase; margin:0 0 10px; }
    .stat-value-row { display:flex; align-items:flex-end; gap:10px; flex-wrap:wrap; }
    .stat-value { font-size:36px; font-weight:800; color:#0f172a; line-height:1; }
    .stat-sub { font-size:12px; color:#94a3b8; font-weight:500; padding-bottom:3px; }
    .stat-sub--green { color:#059669; font-weight:600; }
    .stat-sub--red   { color:#ef4444; font-weight:600; }

    /* Table card */
    .table-card { background:#fff; border-radius:14px; border:1px solid #e8ecf2; overflow:hidden; box-shadow:0 2px 8px rgba(15,23,42,0.04); }
    .table-card__header { display:flex; align-items:center; justify-content:space-between; padding:16px 22px; border-bottom:1px solid #f1f5f9; }
    .table-card__title { font-size:12px; font-weight:700; color:#374151; letter-spacing:0.5px; margin:0; }
    .view-log-btn { display:flex; align-items:center; gap:5px; font-size:12.5px; font-weight:600; color:#2B3EC6; background:none; border:none; cursor:pointer; }
    .view-log-btn:hover { text-decoration:underline; }

    /* Table columns */
    .req-table-header { display:grid; grid-template-columns:1.2fr 2fr 1.2fr 1.2fr 1fr 0.5fr; padding:10px 22px; background:#f8fafc; font-size:10.5px; font-weight:700; color:#94a3b8; letter-spacing:0.5px; }
    .req-row { display:grid; grid-template-columns:1.2fr 2fr 1.2fr 1.2fr 1fr 0.5fr; padding:16px 22px; border-bottom:1px solid #f8fafc; align-items:center; transition:background 0.12s; }
    .req-row:last-child { border-bottom:none; }
    .req-row:hover { background:#fafbfe; }

    /* Type cell */
    .type-cell { display:flex; align-items:center; gap:8px; }
    .type-dot { width:10px; height:10px; border-radius:50%; flex-shrink:0; }
    .type-dot--extension { background:#2B3EC6; }
    .type-dot--exemption { background:#8b5cf6; }
    .type-name { font-size:13.5px; font-weight:600; color:#0f172a; }

    /* Other cells */
    .task-name  { font-size:13px; color:#374151; }
    .date-text  { font-size:13px; color:#64748b; }

    /* Status badges */
    .status-badge { display:inline-block; padding:4px 12px; border-radius:20px; font-size:11px; font-weight:700; letter-spacing:0.4px; }
    .status-badge--pending  { background:#fff7ed; color:#d97706; border:1px solid #fed7aa; }
    .status-badge--approved { background:#ecfdf5; color:#059669; border:1px solid #a7f3d0; }
    .status-badge--rejected { background:#fef2f2; color:#ef4444; border:1px solid #fca5a5; }

    /* Action */
    .action-cell { display:flex; justify-content:flex-end; }
    .action-menu-btn { width:30px; height:30px; border-radius:7px; border:1.5px solid #e2e8f0; background:#f8fafc; color:#64748b; display:flex; align-items:center; justify-content:center; cursor:pointer; transition:all 0.15s; }
    .action-menu-btn:hover { border-color:#2B3EC6; color:#2B3EC6; background:#fff; }

    /* Empty state */
    .table-empty { padding:36px; text-align:center; color:#94a3b8; font-size:13px; display:flex; flex-direction:column; align-items:center; gap:12px; }
    .empty-new-btn { display:inline-flex; align-items:center; gap:6px; padding:8px 18px; background:#2B3EC6; color:#fff; border:none; border-radius:9px; font-size:13px; font-weight:600; cursor:pointer; }
  `],
})
export class EmployeeRequestCenterComponent implements OnInit {
  readonly i18n = inject(I18nService);
  private  svc  = inject(RequestService);
  private  toast = inject(MessageService);

  loading    = signal(true);
  showDialog = signal(false);
  private _requests = signal<TaskRequest[]>([]);

  readonly t = (key: string, vars?: Record<string,string|number>) => this.i18n.t(key, vars);

  readonly requests       = this._requests.asReadonly();
  readonly total          = computed(() => this._requests().length);
  readonly pendingCount   = computed(() => this._requests().filter(r => r.status === 'pending').length);
  readonly approvedCount  = computed(() => this._requests().filter(r => r.status === 'approved').length);
  readonly rejectedCount  = computed(() => this._requests().filter(r => r.status === 'rejected').length);
  readonly approvalRate   = computed(() => this.total() === 0 ? 0 : Math.round(this.approvedCount() / this.total() * 100));
  readonly recentCount    = computed(() => {
    const now = new Date();
    return this._requests().filter(r => {
      const d = new Date(r.submittedAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.svc.getMyRequests().subscribe({
      next:  res => { this._requests.set(res.results); this.loading.set(false); },
      error: ()  => this.loading.set(false),
    });
  }

  onDialogClosed(): void {
    this.showDialog.set(false);
    this.load(); // Refresh after submission
  }

  typeLabel(req: TaskRequest): string {
    return this.i18n.lang() === 'ar'
      ? REQUEST_TYPE_LABELS_AR[req.requestType]
      : REQUEST_TYPE_LABELS[req.requestType];
  }

  statusLabel(req: TaskRequest): string {
    const map: Record<string, { en: string; ar: string }> = {
      pending:  { en: 'PENDING',  ar: 'معلق'   },
      approved: { en: 'APPROVED', ar: 'مُعتمد' },
      rejected: { en: 'REJECTED', ar: 'مرفوض'  },
    };
    return this.i18n.lang() === 'ar' ? map[req.status].ar : map[req.status].en;
  }

  formatDate(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  /** Compute the new deadline for approved extensions */
  newDeadline(req: TaskRequest): string {
    if (!req.extensionDays) return this.t('naValue');
    const base = new Date(req.submittedAt);
    base.setDate(base.getDate() + req.extensionDays);
    return base.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}