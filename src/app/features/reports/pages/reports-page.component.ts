// src/app/features/reports/pages/reports-page.component.ts
import {
  Component, signal, computed, inject, OnInit, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule }   from '@angular/common';
import { AuthStore }      from '@features/auth/store/auth.store';
import { ReportsService } from '../services/reports.service';
import { ReportStats }    from '../models/report-stats.model';
import { ExportService, ExportFormat, ExportColumn } from '@core/services/export.service';
import { TranslatePipe }  from '@shared/pipes/translate.pipe';
import { I18nService }    from '@core/services/i18n.service';
import {
  LucideAngularModule,
  BarChart3, TrendingUp, TrendingDown, CheckCircle2,
  Clock, Download, ChevronDown, AlertTriangle, RefreshCw,
  Minus, AlertCircle, FileText, FileSpreadsheet, File,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

interface StatCard { icon: string; label: string; value: string; trend: string; trendDir: 'up' | 'down' | 'flat'; }
interface CriticalTaskDisplay { title: string; due: string; type: 'urgent' | 'refresh'; }

@Component({
  selector: 'app-reports-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, LucideAngularModule, TranslatePipe],
  providers: [
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({
      BarChart3, TrendingUp, TrendingDown, CheckCircle2, Clock, Download, ChevronDown,
      AlertTriangle, RefreshCw, Minus, AlertCircle, FileText, FileSpreadsheet, File,
    })},
  ],
  template: `
    <div class="page">

      <div class="page-header">
        <div>
          <h1 class="page-title">{{ (isIT() ? 'strategicReports' : 'deptReports') | translate }}</h1>
          <p class="page-sub">{{ (isIT() ? 'managerialOverview' : 'deptPerfOverview') | translate }}</p>
        </div>

        <div class="page-header-right">
          @if (error()) {
            <div class="error-inline">
              <lucide-icon name="alert-circle" [size]="14" />{{ error() }}
              <button class="retry-btn" (click)="load()">
                <lucide-icon name="refresh-cw" [size]="13" /> {{ 'retry' | translate }}
              </button>
            </div>
          }

          <div class="export-dropdown-wrap">
            <button class="export-btn" (click)="exportMenuOpen.set(!exportMenuOpen())">
              <lucide-icon name="download" [size]="15" /> {{ 'exportReport' | translate }}
              <lucide-icon name="chevron-down" [size]="14" [class.rotated]="exportMenuOpen()" />
            </button>
            @if (exportMenuOpen()) {
              <div class="export-menu" (click)="exportMenuOpen.set(false)">
                <button class="export-option" (click)="doExport('csv')">
                  <lucide-icon name="file-text" [size]="16" class="export-option__icon export-option__icon--csv" />
                  <div>
                    <strong>{{ 'csvFormat' | translate }}</strong>
                    <span>{{ 'csvDesc' | translate }}</span>
                  </div>
                </button>
                <button class="export-option" (click)="doExport('excel')">
                  <lucide-icon name="file-spreadsheet" [size]="16" class="export-option__icon export-option__icon--excel" />
                  <div>
                    <strong>{{ 'excelFormat' | translate }}</strong>
                    <span>{{ 'excelDesc' | translate }}</span>
                  </div>
                </button>
                <button class="export-option" (click)="doExport('pdf')">
                  <lucide-icon name="file" [size]="16" class="export-option__icon export-option__icon--pdf" />
                  <div>
                    <strong>{{ 'pdfFormat' | translate }}</strong>
                    <span>{{ 'pdfDesc' | translate }}</span>
                  </div>
                </button>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="kpi-row">
        @for (card of statCards(); track card.label) {
          <div class="kpi-card">
            <div class="kpi-card__top">
              <div class="kpi-icon-wrap"><lucide-icon [name]="card.icon" [size]="20" /></div>
              <span class="kpi-trend" [ngClass]="'kpi-trend--' + card.trendDir">
                <lucide-icon [name]="card.trendDir === 'up' ? 'trending-up' : card.trendDir === 'down' ? 'trending-down' : 'minus'" [size]="12" />
                {{ card.trend }}
              </span>
            </div>
            <p class="kpi-label">{{ card.label }}</p>
            <p class="kpi-value">{{ loading() ? '—' : card.value }}</p>
          </div>
        }
      </div>

      <!-- Middle row: chart + critical tasks -->
      <div class="mid-row">
        <div class="chart-card">
          <div class="chart-card__header">
            <div>
              <h3 class="chart-title">{{ 'taskCompletionTrends' | translate }}</h3>
              <p class="chart-sub">{{ 'monthlyOverview' | translate }}</p>
            </div>
            <div class="chart-toggle">
              <button class="toggle-btn" [class.toggle-btn--active]="chartView() === 'line'" (click)="chartView.set('line')">
                {{ 'lineChart' | translate }}
              </button>
              <button class="toggle-btn" [class.toggle-btn--active]="chartView() === 'bar'"  (click)="chartView.set('bar')">
                {{ 'barChart' | translate }}
              </button>
            </div>
          </div>
          <div class="svg-wrap">
            @if (chartView() === 'line') {
              <svg viewBox="0 0 620 220" preserveAspectRatio="none" class="chart-svg">
                <defs><linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3b82f6" stop-opacity="0.18" /><stop offset="100%" stop-color="#3b82f6" stop-opacity="0" /></linearGradient></defs>
                @for (y of gridYs; track y) { <line [attr.x1]="40" [attr.y1]="y" [attr.x2]="600" [attr.y2]="y" stroke="#eef0f8" stroke-width="1" /> }
                <path [attr.d]="areaPath()" fill="url(#areaGrad)" />
                <path [attr.d]="linePath()" fill="none" stroke="#3b82f6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
                @for (pt of chartPoints(); track pt.x) { <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="5" fill="white" stroke="#3b82f6" stroke-width="2.5" /> }
                @for (pt of chartPoints(); track pt.label) { <text [attr.x]="pt.x" [attr.y]="210" text-anchor="middle" font-size="11" fill="#94a3b8" font-family="DM Sans, sans-serif">{{ pt.label }}</text> }
              </svg>
            } @else {
              <svg viewBox="0 0 620 220" preserveAspectRatio="none" class="chart-svg">
                @for (y of gridYs; track y) { <line [attr.x1]="40" [attr.y1]="y" [attr.x2]="600" [attr.y2]="y" stroke="#eef0f8" stroke-width="1" /> }
                @for (pt of chartPoints(); track pt.label) {
                  <rect [attr.x]="pt.x - 22" [attr.y]="pt.y" [attr.width]="44" [attr.height]="190 - pt.y" rx="5" fill="#3b82f6" opacity="0.75" />
                  <text [attr.x]="pt.x" [attr.y]="210" text-anchor="middle" font-size="11" fill="#94a3b8" font-family="DM Sans, sans-serif">{{ pt.label }}</text>
                }
              </svg>
            }
          </div>
        </div>

        <div class="deadlines-card">
          <h3 class="chart-title">{{ 'criticalTasksTitle' | translate }}</h3>
          <p class="chart-sub">{{ 'criticalTasksDesc' | translate }}</p>
          <div class="critical-section">
            @for (task of criticalTasksDisplay(); track task.title) {
              <div class="critical-item">
                <div class="critical-bar"></div>
                <div class="critical-info">
                  <span class="critical-title">{{ task.title }}</span>
                  <span class="critical-due">{{ task.due }}</span>
                </div>
                <div class="critical-icon" [ngClass]="'critical-icon--' + task.type">
                  <lucide-icon [name]="task.type === 'urgent' ? 'alert-triangle' : 'refresh-cw'" [size]="14" />
                </div>
              </div>
            }
            @if (criticalTasksDisplay().length === 0 && !loading()) {
              <p class="no-critical">{{ 'noCriticalTasks' | translate }}</p>
            }
          </div>
        </div>
      </div>

      <!-- Milestones -->
      <div class="milestones-card">
        <div class="mile-header">
          <div>
            <h3 class="chart-title">{{ 'keyMilestones' | translate }}</h3>
            <p class="chart-sub">{{ (isIT() ? 'allDeptsTasks' : 'yourDeptTasks') | translate }}</p>
          </div>
        </div>
        <div class="mile-list">
          @for (m of visibleMilestones(); track m.title) {
            <div class="mile-row">
              <div class="mile-info">
                <span class="mile-title">{{ m.title }}</span>
                <span class="mile-dept">{{ m.dept }}</span>
              </div>
              <div class="mile-progress-wrap">
                <div class="mile-progress-bar">
                  <div class="mile-progress-fill" [style.width.%]="m.progress" [ngClass]="'mile-fill--' + m.status"></div>
                </div>
                <span class="mile-pct">{{ m.progress }}%</span>
              </div>
              <span class="mile-due">{{ m.dueDate }}</span>
              <span class="mile-status-badge" [ngClass]="'mile-badge--' + m.status">
                {{ milestoneLabel(m.status) }}
              </span>
            </div>
          }
        </div>
      </div>

    </div>
  `,
  styles: [`
    .page-header-right { display:flex; align-items:center; gap:12px; }
    .export-dropdown-wrap { position:relative; }
    .export-btn { display:flex; align-items:center; gap:7px; padding:9px 18px; background:#2B3EC6; color:white; font-family:'DM Sans',sans-serif; font-size:13.5px; font-weight:600; border:none; border-radius:9px; cursor:pointer; box-shadow:0 2px 8px rgba(43,62,198,0.3); transition:all 0.2s; }
    .export-btn:hover { background:#1e2d9a; transform:translateY(-1px); }
    .rotated { transform:rotate(180deg); transition:transform 0.2s; }
    .export-menu { position:absolute; top:calc(100% + 8px); right:0; z-index:200; background:#fff; border:1px solid #e2e8f0; border-radius:14px; box-shadow:0 12px 40px rgba(15,23,42,0.15); min-width:240px; overflow:hidden; animation: menuEnter 0.18s cubic-bezier(0.34,1.2,0.64,1); }
    @keyframes menuEnter { from { opacity:0; transform:translateY(-8px) scale(0.97); } to { opacity:1; transform:translateY(0) scale(1); } }
    .export-option { display:flex; align-items:center; gap:12px; padding:12px 16px; width:100%; background:none; border:none; cursor:pointer; text-align:left; transition:background 0.12s; border-bottom:1px solid #f1f5f9; }
    .export-option:last-child { border-bottom:none; }
    .export-option:hover { background:#f8fafc; }
    .export-option div { display:flex; flex-direction:column; gap:2px; }
    .export-option strong { font-size:13px; font-weight:600; color:#0f172a; }
    .export-option span { font-size:11px; color:#94a3b8; }
    .export-option__icon { border-radius:7px; padding:6px; }
    .export-option__icon--csv   { background:#dcfce7; color:#059669; }
    .export-option__icon--excel { background:#d1fae5; color:#065f46; }
    .export-option__icon--pdf   { background:#fee2e2; color:#dc2626; }
    .error-inline { display:flex; align-items:center; gap:8px; background:#fef2f2; border:1px solid #fca5a5; color:#ef4444; padding:8px 12px; border-radius:8px; font-size:12.5px; }
    .retry-btn { background:none; border:1px solid currentColor; padding:3px 8px; border-radius:6px; font-size:11px; cursor:pointer; display:inline-flex; align-items:center; gap:4px; }
    .kpi-row { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:20px; }
    .kpi-card { background:white; border-radius:14px; border:1px solid #eef0f8; box-shadow:0 1px 4px rgba(15,23,42,0.05); padding:18px; transition:box-shadow 0.2s, transform 0.2s; }
    .kpi-card:hover { box-shadow:0 4px 18px rgba(43,62,198,0.09); transform:translateY(-2px); }
    .kpi-card__top { display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; }
    .kpi-icon-wrap { width:40px; height:40px; border-radius:10px; background:rgba(43,62,198,0.08); display:flex; align-items:center; justify-content:center; }
    .kpi-icon-wrap lucide-icon { color:#2B3EC6; }
    .kpi-trend { display:flex; align-items:center; gap:4px; font-size:11.5px; font-weight:600; padding:3px 8px; border-radius:20px; }
    .kpi-trend--up   { background:#f0fdf4; color:#15803d; }
    .kpi-trend--down { background:#fef2f2; color:#dc2626; }
    .kpi-trend--flat { background:#f1f5f9; color:#64748b; }
    .kpi-label { font-size:12.5px; color:#64748b; margin:0 0 4px; }
    .kpi-value { font-size:28px; font-weight:700; color:#0f172a; margin:0; line-height:1; }
    .mid-row { display:grid; grid-template-columns:1fr 300px; gap:16px; margin-bottom:16px; }
    .chart-card, .deadlines-card, .milestones-card { background:white; border-radius:14px; border:1px solid #eef0f8; box-shadow:0 1px 4px rgba(15,23,42,0.05); padding:20px; }
    .chart-card__header { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:16px; }
    .chart-title { font-size:15px; font-weight:700; color:#0f172a; margin:0 0 3px; }
    .chart-sub   { font-size:12px; color:#94a3b8; margin:0; }
    .chart-toggle { display:flex; background:#f1f5f9; border-radius:8px; padding:3px; }
    .toggle-btn { font-family:'DM Sans',sans-serif; font-size:12px; font-weight:500; color:#64748b; background:transparent; border:none; padding:5px 12px; border-radius:6px; cursor:pointer; transition:all 0.15s; }
    .toggle-btn--active { background:white; color:#2B3EC6; font-weight:600; box-shadow:0 1px 3px rgba(0,0,0,0.08); }
    .svg-wrap { width:100%; } .chart-svg { width:100%; height:220px; }
    .critical-section { margin-top:16px; display:flex; flex-direction:column; gap:8px; }
    .critical-item { display:flex; align-items:center; gap:10px; }
    .critical-bar  { width:3px; height:36px; background:#e2e8f0; border-radius:2px; flex-shrink:0; }
    .critical-info { flex:1; min-width:0; }
    .critical-title { display:block; font-size:12.5px; font-weight:600; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .critical-due   { font-size:11px; color:#94a3b8; }
    .critical-icon  { width:28px; height:28px; border-radius:7px; display:flex; align-items:center; justify-content:center; }
    .critical-icon--urgent  { background:#fef2f2; } .critical-icon--urgent  lucide-icon { color:#dc2626; }
    .critical-icon--refresh { background:#eff6ff; } .critical-icon--refresh lucide-icon { color:#3b82f6; }
    .no-critical { font-size:12px; color:#94a3b8; text-align:center; padding:10px 0; }
    .mile-header { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:16px; }
    .mile-list { display:flex; flex-direction:column; gap:12px; }
    .mile-row  { display:grid; grid-template-columns:1fr 200px 120px 90px; align-items:center; gap:16px; padding:12px 14px; border-radius:10px; background:#fafbfe; border:1px solid #f1f5f9; }
    .mile-info { display:flex; flex-direction:column; gap:2px; }
    .mile-title { font-size:13.5px; font-weight:600; color:#0f172a; }
    .mile-dept  { font-size:11.5px; color:#94a3b8; }
    .mile-progress-wrap { display:flex; align-items:center; gap:8px; }
    .mile-progress-bar  { flex:1; height:6px; background:#e2e8f0; border-radius:10px; overflow:hidden; }
    .mile-progress-fill { height:100%; border-radius:10px; transition:width 0.4s; }
    .mile-fill--on-track { background:#10b981; } .mile-fill--at-risk { background:#f59e0b; } .mile-fill--delayed { background:#ef4444; }
    .mile-pct  { font-size:12px; font-weight:600; color:#64748b; white-space:nowrap; }
    .mile-due  { font-size:12px; color:#64748b; }
    .mile-status-badge { font-size:11px; font-weight:700; padding:3px 10px; border-radius:20px; text-align:center; }
    .mile-badge--on-track { background:#f0fdf4; color:#15803d; } .mile-badge--at-risk { background:#fffbeb; color:#92400e; } .mile-badge--delayed { background:#fef2f2; color:#991b1b; }
  `],
  styleUrl: './reports-page.component.scss',
})
export class ReportsPageComponent implements OnInit {
  private readonly authStore  = inject(AuthStore);
  private readonly reportsSvc = inject(ReportsService);
  private readonly exportSvc  = inject(ExportService);
  private readonly i18n       = inject(I18nService);

  readonly isIT     = this.authStore.isIT;
  chartView      = signal<'line' | 'bar'>('line');
  loading        = signal(true);
  error          = signal<string | null>(null);
  exportMenuOpen = signal(false);
  private _stats = signal<ReportStats | null>(null);

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true); this.error.set(null);
    this.reportsSvc.getStats().subscribe({
      next:  s => { this._stats.set(s); this.loading.set(false); },
      error: (err: Error) => { this.error.set(err.message ?? 'Failed to load report data.'); this.loading.set(false); },
    });
  }

  // ── Export ────────────────────────────────────────────────────────────────
  async doExport(format: ExportFormat): Promise<void> {
    this.exportMenuOpen.set(false);
    const s = this._stats();
    const rows: Record<string, unknown>[] = (s?.milestones ?? []).map(m => ({
      title: m.title, dept: m.dept, dueDate: m.dueDate, progress: `${m.progress}%`, status: m.status,
    }));
    const columns: ExportColumn[] = [
      { field: 'title',    header: 'Task Title' },
      { field: 'dept',     header: 'Department' },
      { field: 'dueDate',  header: 'Due Date'   },
      { field: 'progress', header: 'Progress'   },
      { field: 'status',   header: 'Status'     },
    ];
    if (s) {
      rows.unshift(
        { title: '=== KPI SUMMARY ===', dept: '', dueDate: '', progress: '', status: '' },
        { title: 'Total Tasks',     dept: String(s.kpi.totalTasks),                dueDate:'', progress:'', status:'' },
        { title: 'Completed Tasks', dept: String(s.kpi.completedTasks),            dueDate:'', progress:'', status:'' },
        { title: 'Success Rate',    dept: `${s.kpi.successRate.toFixed(1)}%`,      dueDate:'', progress:'', status:'' },
        { title: 'Avg Delay Days',  dept: `${s.kpi.avgDelayDays.toFixed(1)} days`, dueDate:'', progress:'', status:'' },
        { title: '=== MILESTONES ===', dept:'', dueDate:'', progress:'', status:'' },
      );
    }
    await this.exportSvc.export(rows, columns, 'Sync Task Management Report', format);
  }

  // ── KPI cards — computed() reads i18n.lang() via i18n.t(), re-runs on toggle ──
  readonly statCards = computed((): StatCard[] => {
    const s = this._stats();
    const empty = (label: string): StatCard => ({ icon:'bar-chart-3', label, value:'—', trend:'', trendDir:'flat' });
    if (!s) return [
      empty(this.i18n.t('kpiTotalTasks')),
      empty(this.i18n.t('kpiCompleted')),
      empty(this.i18n.t('kpiSuccessRate')),
      empty(this.i18n.t('kpiAvgDelay')),
    ];
    return [
      { icon:'bar-chart-3',    label: this.i18n.t('kpiTotalTasks'),  value: String(s.kpi.totalTasks),              trend:'+12%',   trendDir:'up'   },
      { icon:'check-circle-2', label: this.i18n.t('kpiCompleted'),   value: String(s.kpi.completedTasks),          trend:'+8%',    trendDir:'up'   },
      { icon:'clock',          label: this.i18n.t('kpiSuccessRate'), value:`${s.kpi.successRate.toFixed(1)}%`,     trend:'Steady', trendDir:'flat' },
      { icon:'trending-down',  label: this.i18n.t('kpiAvgDelay'),   value:`${s.kpi.avgDelayDays.toFixed(1)} days`, trend:'-0.5%',  trendDir:'down' },
    ];
  });

  // ── Critical tasks — due string translated at compute-time ───────────────
  readonly criticalTasksDisplay = computed((): CriticalTaskDisplay[] =>
    (this._stats()?.criticalTasks ?? []).slice(0, 3).map(t => ({
      title: t.title,
      due: t.isOverdue
        ? this.i18n.t('overdue')
        : t.daysUntilDue !== null
          ? this.i18n.t('dueInNDays', { n: t.daysUntilDue })
          : this.i18n.t('noDueDate'),
      type: (t.priority === 'urgent' || t.isOverdue) ? 'urgent' : 'refresh',
    }))
  );

  /** Milestone status label — called from template, reads lang() signal. */
  milestoneLabel(status: string): string {
    const map: Record<string, string> = {
      'on-track': this.i18n.t('milestoneOnTrack'),
      'at-risk':  this.i18n.t('milestoneAtRisk'),
      'delayed':  this.i18n.t('milestoneDelayed'),
    };
    return map[status] ?? status;
  }

  // ── Chart helpers (unchanged) ─────────────────────────────────────────────
  readonly chartPoints = computed(() => {
    const trend = this._stats()?.monthlyTrend ?? [];
    if (!trend.length) return [
      { x:80, y:160, label:'Jan' }, { x:178, y:130, label:'Feb' }, { x:276, y:110, label:'Mar' },
      { x:374, y:95,  label:'Apr' }, { x:472, y:100, label:'May' }, { x:570, y:42, label:'Jun' },
    ];
    const maxVal = Math.max(...trend.map(t => t.completed), 1);
    const xStep  = 540 / Math.max(trend.length - 1, 1);
    return trend.map((t, i) => ({ x: 40 + i * xStep, y: 190 - Math.round((t.completed / maxVal) * 150), label: t.month }));
  });
  readonly linePath = computed(() =>
    this.chartPoints().map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
  );
  readonly areaPath = computed(() => {
    const pts = this.chartPoints();
    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
    return `${line} L${pts[pts.length - 1].x},190 L${pts[0].x},190 Z`;
  });
  readonly gridYs = [40, 80, 120, 160, 190];
  readonly visibleMilestones = computed(() => this._stats()?.milestones ?? []);
}