// src/app/features/admin/pages/employee-management/employee-management.component.ts
//
// CHANGES:
//  ① Split-pane master-detail layout — click a row → detail slides in   (point 10)
//  ② Working filters: dept, status, sort + global search               (point 7)
//  ③ Global SearchService wired                                         (point 9)
//  ④ Improved p-select dropdowns                                        (point 8)
import {
  Component, OnInit, inject, signal, computed, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule }  from '@angular/forms';
import { Router }       from '@angular/router';
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';
import { SkeletonModule }  from 'primeng/skeleton';
import { SelectModule }    from 'primeng/select';
import { TooltipModule }   from 'primeng/tooltip';
import { ToastModule }     from 'primeng/toast';
import { MessageService }  from 'primeng/api';
import {
  LucideAngularModule,
  Plus, RefreshCw, AlertCircle, Download, Printer,
  ChevronLeft, ChevronRight, AlertTriangle, CheckCircle2, X,
  Mail, Phone, Building2, TrendingUp, TrendingDown,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';
import { EmployeeService }          from '../../services/employee.service';
import { AdminStore }               from '../../store/admin.store';
import {
  EmployeePerformanceSummary,
  EmployeePerformanceRow,
  EmployeePerformanceResponse,
} from '../../models/admin.model';
import { InitialsPipe }  from '@shared/pipes/initials.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { SearchService } from '@core/services/search.service';
import { I18nService }   from '@core/services/i18n.service';

const PAGE_SIZE = 10;

const DEPT_COLORS: Record<string, string> = {
  engineering: '#dbeafe', design: '#ede9fe', marketing: '#ffedd5',
  finance: '#dcfce7', operations: '#fce7f3',
};

@Component({
  selector: 'app-employee-management',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    SkeletonModule, SelectModule, TooltipModule, ToastModule,
    LucideAngularModule, InitialsPipe, TranslatePipe,
  ],
  providers: [
    MessageService,
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({ Plus, RefreshCw, AlertCircle, Download, Printer, ChevronLeft, ChevronRight, AlertTriangle, CheckCircle2, X, Mail, Phone, Building2, TrendingUp, TrendingDown }) },
  ],
  animations: [
    trigger('staggerRows', [
      transition('* => *', [
        query(':enter', [
          style({ opacity: 0, transform: 'translateY(8px)' }),
          stagger(45, [ animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })) ]),
        ], { optional: true }),
      ]),
    ]),
    trigger('detailSlide', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(24px)' }),
        animate('320ms cubic-bezier(0.34,1.2,0.64,1)', style({ opacity: 1, transform: 'translateX(0)' })),
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ opacity: 0, transform: 'translateX(24px)' })),
      ]),
    ]),
  ],
  template: `
    <p-toast position="top-center" />
    <div class="page">

      <!-- Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">{{ 'employeeDirectory' | translate }}</h1>
          <p class="page-sub">{{ 'employeeDirSub' | translate }}</p>
        </div>
        <button class="add-btn" (click)="router.navigate(['/employees/new'])">
          <lucide-icon name="plus" [size]="16" /> {{ 'addNewEmployee' | translate }}
        </button>
      </div>

      <!-- Stats row -->
      <div class="stats-row">
        <div class="stat-card"><div class="stat-card__label">{{ 'totalStaff' | translate }}</div>
          @if (loading()) { <p-skeleton height="2.8rem" width="100px" borderRadius="6px" /> }
          @else { <span class="stat-value">{{ summary()?.totalStaff?.toLocaleString() ?? '—' }}</span> }
        </div>
        <div class="stat-card"><div class="stat-card__label">{{ 'avgPerformance' | translate }}</div>
          @if (loading()) { <p-skeleton height="2.8rem" width="100px" borderRadius="6px" /> }
          @else { <span class="stat-value">{{ summary()?.avgPerformance | number:'1.1-1' }}%</span> }
        </div>
        <div class="stat-card"><div class="stat-card__label">{{ 'complianceRateLabel' | translate }}</div>
          @if (loading()) { <p-skeleton height="2.8rem" width="100px" borderRadius="6px" /> }
          @else { <span class="stat-value">{{ summary()?.complianceRate | number:'1.1-1' }}%</span> }
        </div>
        <div class="stat-card stat-card--danger"><div class="stat-card__label stat-card__label--danger">{{ 'criticalDelaysLabel' | translate }}</div>
          @if (loading()) { <p-skeleton height="2.8rem" width="60px" borderRadius="6px" /> }
          @else { <span class="stat-value stat-value--danger">{{ summary()?.criticalDelays ?? 0 }}</span> }
        </div>
      </div>

      @if (error()) {
        <div class="error-banner"><lucide-icon name="alert-circle" [size]="14" />{{ error() }}<button class="retry-btn" (click)="load()"><lucide-icon name="refresh-cw" [size]="13" /> Retry</button></div>
      }

      <!-- ② Working filter bar (point 7) -->
      <div class="filter-bar">
        <div class="filter-bar__left">
          <!-- Dept filter — improved select (point 8) -->
          <p-select [options]="deptOptions()" 
                    [ngModel]="filterDept()" (ngModelChange)="filterDept.set($event); applyFilters()"
                    [placeholder]="'allDepartments' | translate" [showClear]="true"
                    styleClass="sync-select filter-select" appendTo="body" />
          <!-- Status filter -->
          <p-select [options]="statusOptions()" 
                    [ngModel]="filterStatus()" (ngModelChange)="filterStatus.set($event); applyFilters()"
                    optionLabel="label" optionValue="value"
                    [placeholder]="'allStatuses' | translate" [showClear]="true"
                    styleClass="sync-select filter-select" appendTo="body" />
          <!-- Sort -->
          <p-select [options]="sortOptions()" 
                    [ngModel]="sortBy()" (ngModelChange)="sortBy.set($event); applyFilters()"
                    optionLabel="label" optionValue="value"
                    styleClass="sync-select filter-select" appendTo="body" />
        </div>
        <div class="filter-bar__right">
          <button class="icon-action-btn" [pTooltip]="'exportReport' | translate"><lucide-icon name="download" [size]="16" /></button>
          <button class="icon-action-btn" pTooltip="Print"><lucide-icon name="printer" [size]="16" /></button>
        </div>
      </div>

      <!-- ① Split-pane layout (point 10) -->
      <div class="split-layout" [class.split-layout--open]="selectedEmp()">

        <!-- List panel -->
        <div class="split-layout__list">
          <div class="table-wrap">
            <div class="table-header">
              <span>{{ 'employeeLabel' | translate }}</span><span>{{ 'departmentLabel' | translate }}</span>
              <span>{{ 'completionRateLabel' | translate }}</span><span>{{ 'delayRateLabel' | translate }}</span>
              <span>{{ 'performanceLabel' | translate }}</span>
            </div>

            @if (loading()) {
              @for (i of [1,2,3,4,5]; track i) {
                <div class="table-row"><div class="emp-cell"><p-skeleton shape="circle" size="46px" /><div><p-skeleton height="0.9rem" width="120px" borderRadius="4px" /><p-skeleton height="0.65rem" width="90px" styleClass="mt-1" borderRadius="4px" /></div></div><p-skeleton height="1.4rem" width="90px" borderRadius="6px" /><p-skeleton shape="circle" size="52px" /><p-skeleton height="0.9rem" width="50px" borderRadius="4px" /><p-skeleton height="16px" width="70px" borderRadius="4px" /></div>
              }
            } @else if (paginatedEmployees().length === 0) {
              <div class="table-empty"><p>No employees match your filters.</p></div>
            } @else {
              <div [@staggerRows]="paginatedEmployees().length">
                @for (emp of paginatedEmployees(); track emp.id) {
                  <div class="table-row table-row--clickable"
                       [class.table-row--selected]="selectedEmp()?.id === emp.id"
                       (click)="selectEmployee(emp)">
                    <div class="emp-cell">
                      <div class="emp-avatar" [class.emp-avatar--active]="emp.status === 'active'">
                        {{ emp.fullName | initials }}<span class="avatar-dot"></span>
                      </div>
                      <div><p class="emp-name">{{ emp.fullName }}</p><p class="emp-email">{{ emp.email }}</p></div>
                    </div>
                    <span class="dept-badge" [style.background]="deptColor(emp.deptName)">{{ emp.deptName ?? '—' }}</span>
                    <div class="completion-cell">
                      <svg class="donut-sm" viewBox="0 0 36 36">
                        <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e5e7eb" stroke-width="3.5"/>
                        <circle cx="18" cy="18" r="15.9" fill="none" [attr.stroke]="completionColor(emp.completionRate)" stroke-width="3.5" [attr.stroke-dasharray]="donutDash(emp.completionRate)" stroke-dashoffset="25" stroke-linecap="round" transform="rotate(-90 18 18)"/>
                        <text x="18" y="21" text-anchor="middle" font-size="8" font-weight="700" fill="#111827" font-family="DM Sans, sans-serif">{{ emp.completionRate | number:'1.0-0' }}%</text>
                      </svg>
                                            <span class="completion-label" [class.completion-label--green]="emp.performanceLabel === 'On Target'" [class.completion-label--warn]="emp.performanceLabel === 'Pending'" [class.completion-label--red]="emp.performanceLabel === 'At Risk'">
                        {{ (emp.performanceLabel === 'On Target' ? 'onTarget' : emp.performanceLabel === 'Pending' ? 'pending' : 'atRisk') | translate }}
                      </span>
                    </div>
                    <span class="delay-rate" [class.delay-rate--danger]="emp.delayRate > 20">{{ emp.delayRate | number:'1.1-1' }}%</span>
                    <div class="perf-bars">
                      @for (bar of perfBars(emp.performanceScore); track $index) {
                        <div class="perf-bar" [class.perf-bar--filled]="bar.filled" [style.background]="bar.filled ? bar.color : '#e5e7eb'"></div>
                      }
                    </div>
                  </div>
                }
              </div>
            }

            <!-- Pagination -->
            @if (!loading() && filteredEmployees().length > 0) {
              <div class="pagination">
                <span class="page-info">{{ 'showingEntries' | translate:{ start: pageStart(), end: pageEnd(), total: filteredEmployees().length } }}</span>
                <div class="page-controls">
                  <button class="page-nav" [disabled]="currentPage() === 1" (click)="prevPage()"><lucide-icon name="chevron-left" [size]="16" /></button>
                  @for (p of visiblePages(); track p) {
                    @if (p === -1) { <span class="page-ellipsis">…</span> }
                    @else { <button class="page-num" [class.page-num--active]="p === currentPage()" (click)="goToPage(p)">{{ p }}</button> }
                  }
                  <button class="page-nav" [disabled]="pageEnd() >= filteredEmployees().length" (click)="nextPage()"><lucide-icon name="chevron-right" [size]="16" /></button>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- ① Detail panel (point 10) — slides in when an employee is selected -->
        @if (selectedEmp()) {
          <div class="split-layout__detail" @detailSlide>
            <div class="detail-panel">

              <!-- Close button -->
              <button class="detail-close" (click)="selectedEmp.set(null)">
                <lucide-icon name="x" [size]="16" />
              </button>

              <!-- Avatar + Name -->
              <div class="detail-hero">
                <div class="detail-avatar" [class.detail-avatar--active]="selectedEmp()!.status === 'active'">
                  {{ selectedEmp()!.fullName | initials }}
                </div>
                <h2 class="detail-name">{{ selectedEmp()!.fullName }}</h2>
                <span class="detail-status-badge" [class.badge--active]="selectedEmp()!.status === 'active'" [class.badge--inactive]="selectedEmp()!.status !== 'active'">
                  {{ selectedEmp()!.status | uppercase }}
                </span>
              </div>

              <!-- Contact info -->
              <div class="detail-section">
                <div class="detail-info-row">
                  <lucide-icon name="mail" [size]="14" class="detail-info-icon" />
                  <span>{{ selectedEmp()!.email }}</span>
                </div>
                <div class="detail-info-row">
                  <lucide-icon name="building-2" [size]="14" class="detail-info-icon" />
                  <span>{{ selectedEmp()!.deptName ?? 'No department' }}</span>
                </div>
              </div>

              <!-- Performance metrics -->
              <div class="detail-section">
                <h4 class="detail-section-title">PERFORMANCE METRICS</h4>
                <div class="detail-metrics">
                  <div class="metric-item">
                    <span class="metric-label">Completion Rate</span>
                    <div class="metric-bar-track">
                      <div class="metric-bar-fill metric-bar-fill--blue" [style.width.%]="selectedEmp()!.completionRate"></div>
                    </div>
                    <span class="metric-value">{{ selectedEmp()!.completionRate | number:'1.1-1' }}%</span>
                  </div>
                  <div class="metric-item">
                    <span class="metric-label">Delay Rate</span>
                    <div class="metric-bar-track">
                      <div class="metric-bar-fill metric-bar-fill--red" [style.width.%]="selectedEmp()!.delayRate"></div>
                    </div>
                    <span class="metric-value" [class.metric-value--danger]="selectedEmp()!.delayRate > 20">{{ selectedEmp()!.delayRate | number:'1.1-1' }}%</span>
                  </div>
                  <div class="metric-item">
                    <span class="metric-label">Performance Score</span>
                    <div class="metric-bar-track">
                      <div class="metric-bar-fill" [class.metric-bar-fill--green]="selectedEmp()!.performanceScore >= 80" [class.metric-bar-fill--orange]="selectedEmp()!.performanceScore >= 50 && selectedEmp()!.performanceScore < 80" [class.metric-bar-fill--red]="selectedEmp()!.performanceScore < 50" [style.width.%]="selectedEmp()!.performanceScore"></div>
                    </div>
                    <span class="metric-value">{{ selectedEmp()!.performanceScore | number:'1.1-1' }}</span>
                  </div>
                </div>
              </div>

              <!-- Performance label -->
              <div class="detail-section">
                <div class="detail-label-wrap">
                  <span class="perf-label-badge" [class.perf-label-badge--green]="selectedEmp()!.performanceLabel === 'On Target'" [class.perf-label-badge--orange]="selectedEmp()!.performanceLabel === 'Pending'" [class.perf-label-badge--red]="selectedEmp()!.performanceLabel === 'At Risk'">
                    {{ selectedEmp()!.performanceLabel }}
                  </span>
                  <span class="detail-tasks-count">{{ selectedEmp()!.totalSub }} subtasks assigned</span>
                </div>
              </div>

              <!-- Actions -->
              <div class="detail-actions">
                <a class="detail-action-btn detail-action-btn--primary" [href]="'mailto:' + selectedEmp()!.email">
                  <lucide-icon name="mail" [size]="14" /> Send Email
                </a>
              </div>

            </div>
          </div>
        }

      </div>
    </div>
  `,
  styles: [`
    /* ── Split-pane layout ──────────────────────────────────── */
    .split-layout { display:flex; gap:16px; align-items:flex-start; }
    .split-layout__list { flex:1; min-width:0; transition:flex 0.3s ease; }
    .split-layout__detail { width:0; overflow:hidden; flex-shrink:0; transition:width 0.3s cubic-bezier(0.4,0,0.2,1); }
    .split-layout--open .split-layout__detail { width:360px; overflow:visible; }

    /* ── Clickable rows ── */
    .table-row--clickable { cursor:pointer; transition:background 0.15s; }
    .table-row--clickable:hover { background:rgba(43,62,198,0.04); }
    .table-row--selected { background:rgba(43,62,198,0.07) !important; border-left:3px solid #2B3EC6; }

    /* ── Detail panel card ── */
    .detail-panel { background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:24px; position:relative; box-shadow:0 4px 24px rgba(15,23,42,0.08); height:fit-content; }
    .detail-close { position:absolute; top:14px; right:14px; width:30px; height:30px; border-radius:8px; border:1px solid #e2e8f0; background:#f8fafc; color:#64748b; display:flex; align-items:center; justify-content:center; cursor:pointer; transition:all 0.15s; }
    .detail-close:hover { background:#fee2e2; border-color:#fca5a5; color:#ef4444; }

    .detail-hero { display:flex; flex-direction:column; align-items:center; gap:10px; margin-bottom:20px; padding-bottom:20px; border-bottom:1px solid #f1f5f9; }
    .detail-avatar { width:72px; height:72px; border-radius:50%; background:#2B3EC6; color:#fff; font-size:22px; font-weight:700; display:flex; align-items:center; justify-content:center; border:3px solid #e0e7ff; }
    .detail-avatar--active { border-color:#10b981; }
    .detail-name { font-size:17px; font-weight:700; color:#0f172a; text-align:center; margin:0; }
    .detail-status-badge { padding:4px 12px; border-radius:20px; font-size:10px; font-weight:700; letter-spacing:0.5px; }
    .badge--active { background:#ecfdf5; color:#059669; }
    .badge--inactive { background:#f1f5f9; color:#64748b; }

    .detail-section { margin-bottom:16px; }
    .detail-section-title { font-size:10px; font-weight:700; letter-spacing:0.6px; color:#94a3b8; text-transform:uppercase; margin:0 0 10px; }
    .detail-info-row { display:flex; align-items:center; gap:8px; font-size:13px; color:#374151; padding:4px 0; }
    .detail-info-icon { color:#2B3EC6; flex-shrink:0; }

    .detail-metrics { display:flex; flex-direction:column; gap:10px; }
    .metric-item { display:grid; grid-template-columns:1fr auto auto; align-items:center; gap:8px; }
    .metric-label { font-size:12px; color:#64748b; }
    .metric-bar-track { height:6px; background:#e2e8f0; border-radius:10px; overflow:hidden; width:90px; }
    .metric-bar-fill { height:100%; border-radius:10px; transition:width 0.5s ease; }
    .metric-bar-fill--blue   { background:#2B3EC6; }
    .metric-bar-fill--red    { background:#ef4444; }
    .metric-bar-fill--green  { background:#10b981; }
    .metric-bar-fill--orange { background:#f59e0b; }
    .metric-value { font-size:12px; font-weight:600; color:#0f172a; min-width:38px; text-align:right; }
    .metric-value--danger { color:#ef4444; }

    .detail-label-wrap { display:flex; align-items:center; justify-content:space-between; }
    .perf-label-badge { padding:5px 14px; border-radius:20px; font-size:12px; font-weight:700; }
    .perf-label-badge--green  { background:#ecfdf5; color:#059669; }
    .perf-label-badge--orange { background:#fffbeb; color:#d97706; }
    .perf-label-badge--red    { background:#fef2f2; color:#ef4444; }
    .detail-tasks-count { font-size:11px; color:#94a3b8; }

    .detail-actions { display:flex; flex-direction:column; gap:8px; margin-top:4px; }
    .detail-action-btn { display:flex; align-items:center; justify-content:center; gap:7px; padding:10px; border-radius:10px; font-size:13px; font-weight:600; cursor:pointer; text-decoration:none; transition:all 0.15s; }
    .detail-action-btn--primary { background:#2B3EC6; color:#fff; box-shadow:0 2px 8px rgba(43,62,198,0.25); }
    .detail-action-btn--primary:hover { background:#1e2d9a; }

    /* ── Improved filter selects ── */
    .filter-select { min-width:160px; }
    :host ::ng-deep .sync-select .p-select { border-radius:10px; border:1.5px solid #e2e8f0; font-size:13px; transition:border-color 0.2s, box-shadow 0.2s; }
    :host ::ng-deep .sync-select .p-select:hover { border-color:#2B3EC6; }
    :host ::ng-deep .sync-select .p-select.p-focus { border-color:#2B3EC6; box-shadow:0 0 0 3px rgba(43,62,198,0.12); }
    :host ::ng-deep .p-select-overlay { border-radius:12px; box-shadow:0 8px 30px rgba(15,23,42,0.12); border:1px solid #e2e8f0; }
    :host ::ng-deep .p-select-list-container { max-height:220px; }
    :host ::ng-deep .p-select-option { padding:9px 14px; font-size:13px; transition:background 0.12s; }
    :host ::ng-deep .p-select-option:hover { background:rgba(43,62,198,0.06); }
    :host ::ng-deep .p-select-option.p-selected { background:rgba(43,62,198,0.1); color:#2B3EC6; font-weight:600; }
    :host ::ng-deep .p-select-filter { padding:8px 12px; font-size:13px; border-bottom:1px solid #e2e8f0; }
  `],
  styleUrl: './employee-management.component.scss',
})
export class EmployeeManagementComponent implements OnInit {
  readonly store     = inject(AdminStore);
  readonly searchSvc = inject(SearchService);
  private  svc       = inject(EmployeeService);
  private  toast     = inject(MessageService);
  private  i18n      = inject(I18nService);
  readonly router    = inject(Router);

  loading    = signal(true);
  error      = signal<string | null>(null);
  summary    = signal<EmployeePerformanceSummary | null>(null);
  allEmps    = signal<EmployeePerformanceRow[]>([]);
  currentPage = signal(1);

  // ① Selected employee for detail panel
  selectedEmp = signal<EmployeePerformanceRow | null>(null);

  // ② Filter state
  filterDept   = signal<string | null>(null);
  filterStatus = signal<string | null>(null);
  sortBy       = signal('score_desc');

  readonly statusOptions = computed(() => [
    { label: this.i18n.t('activeStatus'),   value: 'active' },
    { label: this.i18n.t('inactiveStatus'), value: 'inactive' },
  ]);
  readonly sortOptions = computed(() => [
    { label: this.i18n.t('sortPerformanceHighLow'), value: 'score_desc' },
    { label: this.i18n.t('sortPerformanceLowHigh'), value: 'score_asc' },
    { label: this.i18n.t('sortNameAZ'),               value: 'name' },
    { label: this.i18n.t('sortDelayHighLow'),     value: 'delay_desc' },
  ]);

  // ② Dept options derived from data
  readonly deptOptions = computed(() =>
    [...new Set(this.allEmps().map(e => e.deptName).filter(Boolean))]
      .sort() as string[]
  );

  readonly filteredEmployees = computed((): EmployeePerformanceRow[] => {
    const q = this.searchSvc.query().toLowerCase();
    const dept = this.filterDept();
    const status = this.filterStatus();
    const sort = this.sortBy();
    let list = this.allEmps();

    // Global search
    if (q) {
      list = list.filter(e =>
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        (e.deptName ?? '').toLowerCase().includes(q)
      );
    }

    // Filters
    if (dept)   list = list.filter(e => e.deptName === dept);
    if (status) list = list.filter(e => e.status   === status);

    // Sort
    if (sort === 'score_desc')  list = [...list].sort((a, b) => b.performanceScore - a.performanceScore);
    if (sort === 'score_asc')   list = [...list].sort((a, b) => a.performanceScore - b.performanceScore);
    if (sort === 'name')        list = [...list].sort((a, b) => a.fullName.localeCompare(b.fullName));
    if (sort === 'delay_desc')  list = [...list].sort((a, b) => b.delayRate - a.delayRate);

    return list;
  });

  readonly paginatedEmployees = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filteredEmployees().slice(start, start + PAGE_SIZE);
  });
  readonly pageStart  = computed(() => this.filteredEmployees().length === 0 ? 0 : (this.currentPage() - 1) * PAGE_SIZE + 1);
  readonly pageEnd    = computed(() => Math.min(this.currentPage() * PAGE_SIZE, this.filteredEmployees().length));
  readonly totalPages = computed(() => Math.ceil(this.filteredEmployees().length / PAGE_SIZE));

  readonly visiblePages = computed((): number[] => {
    const total = this.totalPages(); const cur = this.currentPage();
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: number[] = [1];
    if (cur > 3) pages.push(-1);
    for (let p = Math.max(2, cur - 1); p <= Math.min(total - 1, cur + 1); p++) pages.push(p);
    if (cur < total - 2) pages.push(-1);
    pages.push(total);
    return pages;
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true); this.error.set(null);
    this.svc.getPerformance().subscribe({
      next: (res: EmployeePerformanceResponse) => {
        this.summary.set(res.summary); this.allEmps.set(res.employees); this.loading.set(false);
      },
      error: (err: Error) => { this.error.set(err.message ?? 'Failed to load.'); this.loading.set(false); },
    });
  }

  // ① Select an employee for detail view
  selectEmployee(emp: EmployeePerformanceRow): void {
    this.selectedEmp.set(this.selectedEmp()?.id === emp.id ? null : emp);
  }

  applyFilters(): void { this.currentPage.set(1); this.selectedEmp.set(null); }
  prevPage(): void { this.currentPage.update(p => Math.max(1, p - 1)); }
  nextPage(): void { this.currentPage.update(p => p + 1); }
  goToPage(p: number): void { this.currentPage.set(p); }

  deptColor(dept: string | null): string {
    if (!dept) return '#f3f4f6';
    return DEPT_COLORS[dept.toLowerCase().split(' ')[0]] ?? '#e0e7ff';
  }
  completionColor(rate: number): string {
    if (rate >= 80) return '#10b981'; if (rate >= 50) return '#f59e0b'; return '#ef4444';
  }
  donutDash(rate: number): string { return `${((rate / 100) * 100).toFixed(1)} 100`; }
  perfBars(score: number): { filled: boolean; color: string }[] {
    const filled = Math.round(score / 25);
    const color  = score >= 80 ? '#2563eb' : score >= 50 ? '#f59e0b' : '#ef4444';
    return Array.from({ length: 4 }, (_, i) => ({ filled: i < filled, color }));
  }
}