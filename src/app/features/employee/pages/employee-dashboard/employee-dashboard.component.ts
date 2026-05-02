// src/app/features/employee/pages/employee-dashboard/employee-dashboard.component.ts
//
// FIXES:
//  ① RouterLink removed from imports[] (unused — no routerLink in template)
//  ② DueDatePipe added to imports[]           → fixes "No pipe found: dueDate"
//  ③ <p-avatar-group> removed from template   → fixes unknown element -998001
//  ④ styleUrl removed → uses inline styles[]  → fixes missing-stylesheet -992008
//  ⑤ task.mainTask typed as SubTaskMainTaskRef → fixes Object unknown TS2571
//  ⑥ Store import path: ../../store/employee-auth.store
//     (place employee-auth.store.ts at: src/app/features/employee/store/)

import {
  Component, OnInit, inject, signal, computed, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';
import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule }  from 'primeng/tooltip';
import {
  LucideAngularModule,
  ClipboardList, Clock, CheckCircle2, ArrowLeftRight,
  ChevronRight, ChevronLeft, MoreHorizontal,
  AlertTriangle, RotateCcw, CheckCircle,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

import { SubTaskService }  from '@features/main-tasks/services/subtask.service';
import { RequestService }  from '@features/main-tasks/services/request.service';
import { SubTask, SubTaskMainTaskRef } from '@features/main-tasks/models/subtask.model';
import { TaskRequest }     from '@features/main-tasks/models/request.model';
// ⑥ Place this file at: src/app/features/employee/store/employee-auth.store.ts
import { EmployeeAuthStore } from '../../store/employee-auth.store';
import { I18nService }       from '@core/services/i18n.service';
import { DueDatePipe }       from '@shared/pipes/due-date.pipe';  // ② fix

// Mock notifications (replace with WebSocket in production)
interface NotifItem {
  id:      number;
  icon:    'task' | 'approved' | 'update';
  textEn:  string;
  textAr:  string;
  timeEn:  string;
  timeAr:  string;
}
const MOCK_NOTIFS: NotifItem[] = [
  { id:1, icon:'task',     textEn:'New Task: "Annual Budget Review" assigned by Manager Sarah.', textAr:'مهمة جديدة: تم تعيين "مراجعة الميزانية السنوية" من قِبل المدير سارة.', timeEn:'2 HOURS AGO', timeAr:'منذ ساعتين' },
  { id:2, icon:'approved', textEn:'Request Approved: Your "Training Allowance" request has been processed.', textAr:'تمت الموافقة: تمت معالجة طلب "بدل التدريب" الخاص بك.', timeEn:'5 HOURS AGO', timeAr:'منذ ٥ ساعات' },
  { id:3, icon:'update',   textEn:'Update: Task "Client Feedback" was updated by Team Lead Mike.', textAr:'تحديث: تم تحديث مهمة "تغذية العملاء" من قِبل قائد الفريق مايك.', timeEn:'YESTERDAY', timeAr:'أمس' },
];

@Component({
  selector: 'app-employee-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    SkeletonModule, TooltipModule,
    LucideAngularModule,
    DueDatePipe,   // ② add missing pipe
    // ① RouterLink removed — not used in this template
  ],
  providers: [
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({
      ClipboardList, Clock, CheckCircle2, ArrowLeftRight, ChevronRight, ChevronLeft,
      MoreHorizontal, AlertTriangle, RotateCcw, CheckCircle,
    })},
  ],
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity:0, transform:'translateY(12px)' }),
        animate('380ms 60ms ease-out', style({ opacity:1, transform:'translateY(0)' })),
      ]),
    ]),
    trigger('staggerCards', [
      transition('* => *', [
        query(':enter', [
          style({ opacity:0, transform:'translateY(16px)' }),
          stagger(70, [ animate('360ms cubic-bezier(0.34,1.2,0.64,1)', style({ opacity:1, transform:'translateY(0)' })) ]),
        ], { optional:true }),
      ]),
    ]),
  ],
  // ④ FIX -992008: removed styleUrl — uses inline styles instead
  template: `
    <div class="emp-dash">

      <!-- Welcome banner -->
      <div class="welcome-row" @fadeUp>
        <div>
          <h1 class="welcome-title">{{ t('welcomeBack') }} {{ empStore.fullName() }}</h1>
          <p class="welcome-sub">
            {{ urgentCount() > 0 ? t('tasksFourAttention', { n: urgentCount() }) : t('noData') }}
          </p>
        </div>
        <div class="system-status">
          <span class="status-dot"></span>{{ t('systemStatusActive') }}
        </div>
      </div>

      <!-- 4 KPI Cards -->
      <div class="kpi-row" @staggerCards>
        <div class="kpi-card">
          <div class="kpi-card__top">
            <div class="kpi-icon kpi-icon--blue"><lucide-icon name="clipboard-list" [size]="22" /></div>
            <span class="kpi-badge kpi-badge--blue">{{ t('lifetime') | uppercase }}</span>
          </div>
          @if (loading()) { <p-skeleton height="3rem" width="80px" borderRadius="8px" /> }
          @else { <span class="kpi-value">{{ totalAssigned() }}</span> }
          <p class="kpi-label">{{ t('assignedTasks') }}</p>
        </div>

        <div class="kpi-card">
          <div class="kpi-card__top">
            <div class="kpi-icon kpi-icon--orange"><lucide-icon name="clock" [size]="22" /></div>
            <span class="kpi-badge kpi-badge--orange">{{ t('active') | uppercase }}</span>
          </div>
          @if (loading()) { <p-skeleton height="3rem" width="60px" borderRadius="8px" /> }
          @else { <span class="kpi-value">{{ inProgressCount() | number:'2.0-0' }}</span> }
          <p class="kpi-label">{{ t('inProgress') }}</p>
        </div>

        <div class="kpi-card">
          <div class="kpi-card__top">
            <div class="kpi-icon kpi-icon--green"><lucide-icon name="check-circle-2" [size]="22" /></div>
            <span class="kpi-badge kpi-badge--green">+12%</span>
          </div>
          @if (loading()) { <p-skeleton height="3rem" width="60px" borderRadius="8px" /> }
          @else { <span class="kpi-value">{{ completedThisMonth() }}</span> }
          <p class="kpi-label">{{ t('completedThisMonth') }}</p>
        </div>

        <div class="kpi-card">
          <div class="kpi-card__top">
            <div class="kpi-icon kpi-icon--gray"><lucide-icon name="arrow-left-right" [size]="22" /></div>
            <span class="kpi-badge kpi-badge--gray">{{ t('open') | uppercase }}</span>
          </div>
          @if (loadingRequests()) { <p-skeleton height="3rem" width="60px" borderRadius="8px" /> }
          @else { <span class="kpi-value">{{ pendingRequestCount() | number:'2.0-0' }}</span> }
          <p class="kpi-label">{{ t('pendingRequests') }}</p>
        </div>
      </div>

      <!-- Main grid -->
      <div class="dash-grid" @fadeUp>

        <!-- Left column -->
        <div class="dash-left">

          <!-- Upcoming Deadlines -->
          <div class="panel">
            <div class="panel-header">
              <div class="panel-title-group">
                <lucide-icon name="clock" [size]="16" class="panel-header-icon--blue" />
                <h2 class="panel-title">{{ t('upcomingDeadlines') }}</h2>
              </div>
              <button class="view-calendar-btn">{{ t('viewCalendar') }}</button>
            </div>

            @if (loading()) {
              @for (i of [1,2,3]; track i) {
                <div class="deadline-item">
                  <div class="deadline-item__bar"></div>
                  <p-skeleton height="0.9rem" width="60%" />
                </div>
              }
            } @else if (upcomingDeadlines().length === 0) {
              <div class="panel-empty"><lucide-icon name="check-circle-2" [size]="28" /><p>{{ t('noData') }}</p></div>
            } @else {
              @for (task of upcomingDeadlines(); track task.id) {
                <div class="deadline-item"
                     [class.deadline-item--urgent]="task.isOverdue"
                     [class.deadline-item--warn]="!task.isOverdue && isNearDue(task)">
                  <div class="deadline-item__bar"
                       [class.deadline-item__bar--red]="task.isOverdue"
                       [class.deadline-item__bar--orange]="!task.isOverdue && isNearDue(task)"
                       [class.deadline-item__bar--blue]="!task.isOverdue && !isNearDue(task)">
                  </div>
                  <div class="deadline-item__info">
                    <p class="deadline-title">{{ task.title }}</p>
                    <div class="deadline-meta">
                      <!-- ⑤ FIX TS2571: mainTask is SubTaskMainTaskRef — access .title safely -->
                      <span class="deadline-dept">{{ task.mainTask.title }}</span>
                      <span class="deadline-due" [class.deadline-due--red]="task.isOverdue">
                        <lucide-icon name="clock" [size]="11" />
                        {{ task.isOverdue ? t('overdue') : (task.dueDate | dueDate) }}
                      </span>
                    </div>
                  </div>
                  <div class="deadline-item__right">
                    @if (task.status !== 'completed') {
                      <button class="complete-btn" (click)="markComplete(task)">
                        {{ t('complete') | uppercase }}
                      </button>
                    }
                  </div>
                </div>
              }
            }
          </div>

          <!-- Velocity chart -->
          <div class="panel chart-panel">
            <h3 class="panel-title">{{ t('taskCompletionVelocity') }}</h3>
            <div class="velocity-chart">
              <svg viewBox="0 0 420 100" class="velocity-svg">
                @for (bar of velocityBars; track bar.day) {
                  <rect [attr.x]="bar.x" [attr.y]="100 - bar.h" [attr.width]="44" [attr.height]="bar.h"
                        [attr.fill]="bar.highlight ? '#2B3EC6' : '#bfdbfe'" rx="4" />
                }
              </svg>
              <div class="velocity-labels">
                @for (d of weekdays; track d) { <span>{{ d }}</span> }
              </div>
            </div>
          </div>

        </div>

        <!-- Right column -->
        <div class="dash-right">

          <!-- Notifications -->
          <div class="panel notif-panel">
            <div class="panel-header">
              <h3 class="panel-title">{{ t('recentNotifications') }}</h3>
              <button class="icon-more-btn"><lucide-icon name="more-horizontal" [size]="16" /></button>
            </div>
            <div class="notif-list">
              @for (n of notifs(); track n.id) {
                <div class="notif-item">
                  <div class="notif-icon-wrap" [ngClass]="'notif-icon-wrap--' + n.icon">
                    @if (n.icon === 'task')     { <lucide-icon name="clipboard-list" [size]="14" /> }
                    @else if (n.icon === 'approved') { <lucide-icon name="check-circle" [size]="14" /> }
                    @else { <lucide-icon name="rotate-ccw" [size]="14" /> }
                  </div>
                  <div class="notif-content">
                    <p class="notif-text">{{ i18n.lang() === 'ar' ? n.textAr : n.textEn }}</p>
                    <span class="notif-time">{{ i18n.lang() === 'ar' ? n.timeAr : n.timeEn }}</span>
                  </div>
                </div>
              }
            </div>
            <button class="clear-notifs-btn" (click)="clearNotifs()">{{ t('clearAllNotifications') }}</button>
          </div>

          <!-- Priority mix -->
          <div class="panel priority-panel">
            <h3 class="panel-title">{{ t('taskPriorityMix') }}</h3>
            <div class="priority-list">
              @for (p of priorityMix(); track p.label) {
                <div class="priority-item">
                  <span class="priority-label-text">{{ p.label }}</span>
                  <div class="priority-bar-track">
                    <div class="priority-bar-fill" [style.width.%]="p.pct" [style.background]="p.color"></div>
                  </div>
                  <span class="priority-pct">{{ p.pct }}%</span>
                </div>
              }
            </div>
          </div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    .emp-dash { font-family:'DM Sans',Arial,sans-serif; color:#0f172a; }
    .welcome-row { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:24px; }
    .welcome-title { font-size:24px; font-weight:700; margin:0 0 4px; }
    .welcome-sub { font-size:13px; color:#64748b; margin:0; }
    .system-status { display:flex; align-items:center; gap:7px; padding:6px 14px; border:1.5px solid #d1fae5; background:#f0fdf4; color:#059669; border-radius:20px; font-size:11.5px; font-weight:700; }
    .status-dot { width:7px; height:7px; border-radius:50%; background:#10b981; }
    .kpi-row { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:22px; }
    .kpi-card { background:#fff; border-radius:14px; border:1px solid #e8ecf2; padding:18px; box-shadow:0 2px 8px rgba(15,23,42,0.04); transition:box-shadow 0.2s, transform 0.2s; }
    .kpi-card:hover { box-shadow:0 6px 20px rgba(43,62,198,0.08); transform:translateY(-2px); }
    .kpi-card__top { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; }
    .kpi-icon { width:48px; height:48px; border-radius:12px; display:flex; align-items:center; justify-content:center; }
    .kpi-icon--blue   { background:#eff6ff; color:#2563eb; }
    .kpi-icon--orange { background:#fff7ed; color:#f59e0b; }
    .kpi-icon--green  { background:#f0fdf4; color:#10b981; }
    .kpi-icon--gray   { background:#f8fafc; color:#64748b; }
    .kpi-badge { padding:3px 8px; border-radius:20px; font-size:10px; font-weight:700; }
    .kpi-badge--blue   { background:#dbeafe; color:#2563eb; }
    .kpi-badge--orange { background:#ffedd5; color:#ea580c; }
    .kpi-badge--green  { background:#dcfce7; color:#16a34a; }
    .kpi-badge--gray   { background:#f1f5f9; color:#64748b; }
    .kpi-value { font-size:36px; font-weight:700; color:#0f172a; display:block; line-height:1; margin-bottom:4px; }
    .kpi-label { font-size:12px; color:#94a3b8; margin:0; }
    .dash-grid { display:grid; grid-template-columns:1fr 320px; gap:18px; }
    .dash-left { display:flex; flex-direction:column; gap:16px; }
    .dash-right { display:flex; flex-direction:column; gap:16px; }
    .panel { background:#fff; border-radius:14px; border:1px solid #e8ecf2; padding:20px; box-shadow:0 2px 8px rgba(15,23,42,0.04); }
    .panel-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:16px; }
    .panel-title-group { display:flex; align-items:center; gap:8px; }
    .panel-title { font-size:15px; font-weight:700; color:#0f172a; margin:0; }
    .panel-header-icon--blue { color:#2563eb; }
    .view-calendar-btn { font-size:12px; color:#2B3EC6; background:none; border:none; cursor:pointer; font-weight:600; }
    .panel-empty { text-align:center; padding:20px; color:#94a3b8; display:flex; flex-direction:column; align-items:center; gap:8px; }
    .icon-more-btn { background:none; border:none; cursor:pointer; color:#94a3b8; display:flex; }
    .deadline-item { display:flex; align-items:center; gap:14px; padding:12px 0; border-bottom:1px solid #f1f5f9; }
    .deadline-item:last-child { border-bottom:none; }
    .deadline-item__bar { width:4px; height:48px; border-radius:4px; flex-shrink:0; background:#e2e8f0; }
    .deadline-item__bar--blue { background:#3b82f6; }
    .deadline-item__bar--orange { background:#f59e0b; }
    .deadline-item__bar--red { background:#ef4444; }
    .deadline-item__info { flex:1; min-width:0; }
    .deadline-title { font-size:13.5px; font-weight:600; color:#0f172a; margin:0 0 4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .deadline-meta { display:flex; align-items:center; gap:10px; }
    .deadline-dept { font-size:11px; color:#94a3b8; }
    .deadline-due { display:flex; align-items:center; gap:3px; font-size:11px; color:#f59e0b; font-weight:600; }
    .deadline-due--red { color:#ef4444; }
    .deadline-item__right { flex-shrink:0; }
    .complete-btn { padding:6px 14px; background:#0f172a; color:#fff; border:none; border-radius:8px; font-size:11.5px; font-weight:700; cursor:pointer; }
    .complete-btn:hover { background:#2B3EC6; }
    .velocity-svg { width:100%; height:100px; }
    .velocity-labels { display:flex; justify-content:space-around; margin-top:4px; }
    .velocity-labels span { font-size:11px; color:#94a3b8; font-weight:600; }
    .notif-list { display:flex; flex-direction:column; }
    .notif-item { display:flex; gap:12px; padding:12px 0; border-bottom:1px solid #f8fafc; }
    .notif-item:last-child { border-bottom:none; }
    .notif-icon-wrap { width:32px; height:32px; border-radius:50%; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .notif-icon-wrap--task     { background:#dbeafe; color:#2563eb; }
    .notif-icon-wrap--approved { background:#dcfce7; color:#16a34a; }
    .notif-icon-wrap--update   { background:#fef3c7; color:#d97706; }
    .notif-content { flex:1; min-width:0; }
    .notif-text { font-size:12.5px; color:#374151; margin:0 0 3px; line-height:1.45; }
    .notif-time { font-size:10.5px; color:#94a3b8; font-weight:700; letter-spacing:0.4px; }
    .clear-notifs-btn { width:100%; margin-top:12px; padding:8px; background:none; border:none; color:#2B3EC6; font-size:12px; font-weight:600; cursor:pointer; }
    .priority-list { display:flex; flex-direction:column; gap:12px; margin-top:12px; }
    .priority-item { display:grid; grid-template-columns:90px 1fr 36px; align-items:center; gap:10px; }
    .priority-label-text { font-size:12px; font-weight:600; color:#64748b; text-transform:uppercase; }
    .priority-bar-track { height:8px; background:#f1f5f9; border-radius:10px; overflow:hidden; }
    .priority-bar-fill { height:100%; border-radius:10px; transition:width 0.5s; }
    .priority-pct { font-size:12px; font-weight:600; color:#0f172a; text-align:right; }
  `],
})
export class EmployeeDashboardComponent implements OnInit {
  readonly empStore = inject(EmployeeAuthStore);
  readonly i18n     = inject(I18nService);
  private  stSvc    = inject(SubTaskService);
  private  reqSvc   = inject(RequestService);

  loading         = signal(true);
  loadingRequests = signal(true);

  private _subtasks  = signal<SubTask[]>([]);
  private _requests  = signal<TaskRequest[]>([]);
  notifs             = signal([...MOCK_NOTIFS]);

  readonly totalAssigned      = computed(() => this._subtasks().length);
  readonly inProgressCount    = computed(() => this._subtasks().filter(s => s.status === 'in_progress').length);
  readonly completedThisMonth = computed(() => {
    const now = new Date();
    return this._subtasks().filter(s => {
      if (s.status !== 'completed') return false;
      const d = new Date(s.updatedAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
  });
  readonly pendingRequestCount = computed(() =>
    this._requests().filter(r => r.status === 'pending').length
  );
  readonly urgentCount = computed(() =>
    this._subtasks().filter(s => s.isOverdue || s.status === 'awaiting_review').length
  );

  readonly upcomingDeadlines = computed(() =>
    this._subtasks()
      .filter(s => s.dueDate && s.status !== 'completed')
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
      .slice(0, 4)
  );

  readonly priorityMix = computed(() => {
    const total = this._subtasks().length || 1;
    const urgent = this._subtasks().filter(s => s.isOverdue).length;
    const high   = this._subtasks().filter(s => !s.isOverdue && s.status === 'awaiting_review').length;
    const std    = total - urgent - high;
    return [
      { label: this.t('critical'),    pct: Math.round(urgent / total * 100), color: '#ef4444' },
      { label: this.t('highPriority'), pct: Math.round(high   / total * 100), color: '#f59e0b' },
      { label: this.t('standard'),    pct: Math.round(std    / total * 100), color: '#3b82f6' },
    ];
  });

  readonly velocityBars = [
    { day:'MON', x:10,  h:35, highlight:false },
    { day:'TUE', x:70,  h:55, highlight:false },
    { day:'WED', x:130, h:48, highlight:false },
    { day:'THU', x:190, h:72, highlight:true  },
    { day:'FRI', x:250, h:42, highlight:false },
  ];
  readonly weekdays = ['MON','TUE','WED','THU','FRI'];

  readonly t = (key: string, vars?: Record<string, string | number>) => this.i18n.t(key, vars);

  ngOnInit(): void {
    this.stSvc.getMySubTasks().subscribe({
      next:  res => { this._subtasks.set(res.results); this.loading.set(false); },
      error: ()  => this.loading.set(false),
    });
    this.reqSvc.getMyRequests().subscribe({
      next:  res => { this._requests.set(res.results); this.loadingRequests.set(false); },
      error: ()  => this.loadingRequests.set(false),
    });
  }

  markComplete(task: SubTask): void {
    // ⑤ FIX TS2571: task.mainTask is SubTaskMainTaskRef — .id is number
    const mainTaskId: number = (task.mainTask as SubTaskMainTaskRef).id;
    this.stSvc.updateSubTaskStatus(mainTaskId, task.id, { status: 'awaiting_review' }).subscribe({
      next: updated => this._subtasks.update(list => list.map(s => s.id === updated.id ? updated : s)),
    });
  }

  isNearDue(task: SubTask): boolean {
    if (!task.dueDate) return false;
    const diff = (new Date(task.dueDate).getTime() - Date.now()) / 86_400_000;
    return diff >= 0 && diff <= 2;
  }

  clearNotifs(): void { this.notifs.set([]); }
}