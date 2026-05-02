// src/app/features/main-tasks/pages/main-tasks-list/main-tasks-list.component.ts
import {
  Component, OnInit, inject, signal, ChangeDetectionStrategy, computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule }  from '@angular/forms';
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';
import { ButtonModule }        from 'primeng/button';
import { SkeletonModule }      from 'primeng/skeleton';
import { SelectModule }        from 'primeng/select';
import { TooltipModule }       from 'primeng/tooltip';
import { DialogModule }        from 'primeng/dialog';
import { InputTextModule }     from 'primeng/inputtext';
import { TextareaModule }      from 'primeng/textarea';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule }         from 'primeng/toast';
import { ConfirmationService, MessageService } from 'primeng/api';
import {
  LucideAngularModule,
  Plus, ClipboardList, Pencil, Trash2, RefreshCw,
  AlertCircle, Clock, CheckCircle2, X, Building2, Calendar,
  Paperclip, User, Tag, ChevronRight,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';
import { MainTaskService }                    from '../../services/main-task.service';
import { MainTask, TaskPriority, TaskStatus } from '../../models/main-task.model';
import { DepartmentService }                  from '@features/departments/services/department.service';
import { Department }                         from '@features/departments/models/department.model';
import { DueDatePipe }                        from '@shared/pipes/due-date.pipe';
import { PriorityLabelPipe }                  from '@shared/pipes/priority-label.pipe';
import { TaskStatusLabelPipe }                from '@shared/pipes/task-status-label.pipe';
import { TaskStatusClassPipe }                from '@shared/pipes/task-status-class.pipe';
import { SearchService }                      from '@core/services/search.service';
import { TranslatePipe }                      from '@shared/pipes/translate.pipe';
import { I18nService }                        from '@core/services/i18n.service';

@Component({
  selector: 'app-main-tasks-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, SkeletonModule, SelectModule, TooltipModule,
    DialogModule, InputTextModule, TextareaModule,
    ConfirmDialogModule, ToastModule,
    LucideAngularModule,
    DueDatePipe, PriorityLabelPipe, TaskStatusLabelPipe, TaskStatusClassPipe,
    TranslatePipe,
  ],
  providers: [
    ConfirmationService, MessageService,
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({
      Plus, ClipboardList, Pencil, Trash2, RefreshCw, AlertCircle, Clock, CheckCircle2,
      X, Building2, Calendar, Paperclip, User, Tag, ChevronRight,
    })},
  ],
  animations: [
    trigger('staggerRows', [
      transition('* => *', [
        query(':enter', [
          style({ opacity:0, transform:'translateY(14px)' }),
          stagger(55, [ animate('360ms cubic-bezier(0.34,1.2,0.64,1)', style({ opacity:1, transform:'translateY(0)' })) ]),
        ], { optional:true }),
      ]),
    ]),
    trigger('detailSlide', [
      transition(':enter', [ style({ opacity:0, transform:'translateX(24px)' }), animate('320ms cubic-bezier(0.34,1.2,0.64,1)', style({ opacity:1, transform:'translateX(0)' })) ]),
      transition(':leave', [ animate('200ms ease-in', style({ opacity:0, transform:'translateX(24px)' })) ]),
    ]),
  ],
  template: `
    <p-toast position="top-center" />
    <p-confirmDialog />
    <div class="page">

      <div class="page-header">
        <div>
          <h1 class="page-title">{{ 'mainTaskMgmt' | translate }}</h1>
          <p class="page-sub">
            @if (searchSvc.query()) {
              {{ 'tasksMatching' | translate:{ n: filteredTasks().length } }}
              "{{ searchSvc.query() }}"
            } @else {
              {{ 'tasksTotal' | translate:{ n: filteredTasks().length } }}
            }
          </p>
        </div>
        <button class="action-btn" (click)="openCreate()">
          {{ 'createNewMainTask' | translate }}
        </button>
      </div>

      <!-- Filter bar -->
      <div class="filter-bar">
        <div class="filter-tabs">
          @for (tab of statusTabs(); track tab.value) {
            <button class="filter-tab" [class.filter-tab--active]="activeTab() === tab.value" (click)="setTab(tab.value)">
              {{ tab.label }}
              @if (tab.value !== 'all') {
                <span class="filter-tab__count">{{ countByTab(tab.value) }}</span>
              }
            </button>
          }
        </div>
        <p-select [options]="priorityFilterOptions()" 
                  [ngModel]="filterPriority()" (ngModelChange)="filterPriority.set($event); applyFilter()"
                  optionLabel="label" optionValue="value"
                  [placeholder]="'allPriorities' | translate"
                  [showClear]="true" styleClass="sync-select filter-select" appendTo="body" />
        <p-select [options]="deptFilterOptions()" 
                  [ngModel]="filterDept()" (ngModelChange)="filterDept.set($event); applyFilter()"
                  [placeholder]="'allDepartments' | translate"
                  [showClear]="true" styleClass="sync-select filter-select" appendTo="body" />
      </div>

      @if (error()) {
        <div class="error-banner">
          <lucide-icon name="alert-circle" [size]="14" />{{ error() }}
          <button class="retry-btn" (click)="load()">
            <lucide-icon name="refresh-cw" [size]="13" /> {{ 'retry' | translate }}
          </button>
        </div>
      }

      <!-- Split-pane -->
      <div class="split-layout" [class.split-layout--open]="selectedTask()">

        <div class="split-layout__list">
          @if (loading()) {
            <div class="task-list">
              @for (i of [1,2,3,4,5]; track i) {
                <div class="task-row task-row--skeleton"><p-skeleton height="0.9rem" width="45%" borderRadius="5px" /></div>
              }
            </div>
          } @else if (filteredTasks().length === 0) {
            <div class="empty-state">
              <div class="empty-icon-wrap"><lucide-icon name="clipboard-list" [size]="36" /></div>
              <h4 class="empty-title">{{ 'noTasksFound' | translate }}</h4>
              <button class="action-btn" (click)="openCreate()">
                <lucide-icon name="plus" [size]="14" /> {{ 'createTask' | translate }}
              </button>
            </div>
          } @else {
            <div class="task-list" [@staggerRows]="filteredTasks().length">
              @for (task of filteredTasks(); track task.id) {
                <div class="task-row table-row--clickable"
                     [class.task-row--overdue]="task.isOverdue"
                     [class.table-row--selected]="selectedTask()?.id === task.id"
                     (click)="selectTask(task)">
                  <div class="task-main">
                    <div class="task-title-row">
                      @if (task.isOverdue) {
                        <lucide-icon name="clock" [size]="13" class="overdue-icon"
                                     [pTooltip]="'overdue' | translate" tooltipPosition="right" />
                      }
                      <p class="task-title">{{ task.title }}</p>
                    </div>
                    <p class="task-desc">{{ task.description | slice:0:80 }}{{ task.description.length > 80 ? '…' : '' }}</p>
                  </div>
                  <span class="priority-badge" [ngClass]="'priority-badge--' + task.priority">
                    {{ task.priority | priorityLabel }}
                  </span>
                  <div class="status-cell">
                    <span class="status-dot" [ngClass]="task.status | taskStatusClass:'dot'"></span>
                    <span class="status-text" [ngClass]="task.status | taskStatusClass:'text'">
                      {{ task.status | taskStatusLabel }}
                    </span>
                  </div>
                  <span class="due-date" [class.due-date--overdue]="task.isOverdue">{{ task.dueDate | dueDate }}</span>
                  <div class="row-actions" (click)="$event.stopPropagation()">
                    <button class="icon-btn" [pTooltip]="'editBtn' | translate" (click)="openEdit(task)"><lucide-icon name="pencil" [size]="14" /></button>
                    <button class="icon-btn icon-btn--danger" [pTooltip]="'deleteBtn' | translate" (click)="confirmDelete(task)"><lucide-icon name="trash-2" [size]="14" /></button>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Detail panel -->
        @if (selectedTask()) {
          <div class="split-layout__detail" @detailSlide>
            <div class="detail-panel">
              <button class="detail-close" (click)="selectedTask.set(null)"><lucide-icon name="x" [size]="16" /></button>
              <div class="detail-header-row">
                <span class="priority-badge" [ngClass]="'priority-badge--' + selectedTask()!.priority">
                  {{ selectedTask()!.priority | priorityLabel }}
                </span>
                <div class="status-cell">
                  <span class="status-dot" [ngClass]="selectedTask()!.status | taskStatusClass:'dot'"></span>
                  <span class="status-text" [ngClass]="selectedTask()!.status | taskStatusClass:'text'">
                    {{ selectedTask()!.status | taskStatusLabel }}
                  </span>
                </div>
                @if (selectedTask()!.isOverdue) {
                  <span class="overdue-chip">
                    <lucide-icon name="clock" [size]="11" /> {{ 'overdue' | translate }}
                  </span>
                }
              </div>
              <h2 class="detail-title">{{ selectedTask()!.title }}</h2>
              @if (selectedTask()!.description) {
                <p class="detail-description">{{ selectedTask()!.description }}</p>
              }
              <div class="detail-section">
                <div class="detail-info-row">
                  <lucide-icon name="building-2" [size]="14" class="detail-info-icon" />
                  <span>{{ selectedTask()!.assignedTo?.department ?? ('noDepartment' | translate) }}</span>
                </div>
                @if (selectedTask()!.assignedTo) {
                  <div class="detail-info-row">
                    <lucide-icon name="user" [size]="14" class="detail-info-icon" />
                    <span>{{ selectedTask()!.assignedTo!.fullName }}</span>
                  </div>
                }
                @if (selectedTask()!.startDate) {
                  <div class="detail-info-row">
                    <lucide-icon name="calendar" [size]="14" class="detail-info-icon" />
                    <span>{{ 'startPrefix' | translate }} {{ selectedTask()!.startDate }}</span>
                  </div>
                }
                @if (selectedTask()!.dueDate) {
                  <div class="detail-info-row" [class.detail-info-row--warn]="selectedTask()!.isOverdue">
                    <lucide-icon name="clock" [size]="14" class="detail-info-icon" />
                    <span>{{ 'duePrefix' | translate }} {{ selectedTask()!.dueDate | dueDate }}</span>
                  </div>
                }
              </div>
              <div class="detail-actions">
                <button class="detail-action-btn detail-action-btn--primary" (click)="openEdit(selectedTask()!)">
                  <lucide-icon name="pencil" [size]="14" /> {{ 'editTask' | translate }}
                </button>
                <button class="detail-action-btn detail-action-btn--danger" (click)="confirmDelete(selectedTask()!)">
                  <lucide-icon name="trash-2" [size]="14" /> {{ 'deleteBtn' | translate }}
                </button>
              </div>
            </div>
          </div>
        }
      </div>
    </div>

    <!-- Create / Edit dialog -->
    <p-dialog [(visible)]="dialogVisible"
              [header]="editing ? ('editTaskDlg' | translate) : ('createNewMainTaskDlg' | translate)"
              [modal]="true" [style]="{ width: '520px' }" [draggable]="false">
      <div class="dialog-form">
        <div class="field">
          <label class="field-label">{{ 'taskTitleLabel' | translate }}</label>
          <input pInputText [(ngModel)]="formTitle"
                 [placeholder]="'taskTitlePlaceholder' | translate" class="w-full" />
        </div>
        <div class="field">
          <label class="field-label">{{ 'descriptionLabel' | translate }}</label>
          <textarea pTextarea [(ngModel)]="formDescription" rows="4" class="w-full"></textarea>
        </div>
        <div class="field-row">
          <div class="field">
            <label class="field-label">{{ 'departmentLabel' | translate }}</label>
            <p-select [(ngModel)]="formDepartment" [options]="departmentOptions"
                      optionLabel="name" optionValue="id"
                      [placeholder]="'select' | translate"
                      [showClear]="true" styleClass="sync-select w-full" appendTo="body" />
          </div>
          <div class="field">
            <label class="field-label">{{ 'priority' | translate }}</label>
            <p-select [(ngModel)]="formPriority" [options]="priorityOptions()"
                      optionLabel="label" optionValue="value"
                      styleClass="sync-select w-full" appendTo="body" />
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label class="field-label">{{ 'startDateLabel' | translate }}</label>
            <input pInputText type="date" [(ngModel)]="formStartDate" class="w-full" />
          </div>
          <div class="field">
            <label class="field-label">{{ 'deadline' | translate }}</label>
            <input pInputText type="date" [(ngModel)]="formDueDate" class="w-full" />
          </div>
        </div>
      </div>
      <ng-template pTemplate="footer">
        <button class="cancel-btn" (click)="dialogVisible = false">{{ 'cancel' | translate }}</button>
        <button class="save-btn" [disabled]="saving()" (click)="save()">
          {{ saving()
               ? ('savingBtn' | translate)
               : (editing ? ('updateTask' | translate) : ('createTask' | translate)) }}
        </button>
      </ng-template>
    </p-dialog>
  `,
  styles: [`
    .split-layout { display:flex; gap:16px; align-items:flex-start; }
    .split-layout__list { flex:1; min-width:0; }
    .split-layout__detail { width:0; overflow:hidden; flex-shrink:0; transition:width 0.3s cubic-bezier(0.4,0,0.2,1); }
    .split-layout--open .split-layout__detail { width:360px; overflow:visible; }
    .table-row--clickable { cursor:pointer; transition:background 0.15s; }
    .table-row--clickable:hover { background:rgba(43,62,198,0.04); }
    .table-row--selected { background:rgba(43,62,198,0.07) !important; border-left:3px solid #2B3EC6; }
    .detail-panel { background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:22px; position:relative; box-shadow:0 4px 24px rgba(15,23,42,0.08); }
    .detail-close { position:absolute; top:14px; right:14px; width:30px; height:30px; border-radius:8px; border:1px solid #e2e8f0; background:#f8fafc; color:#64748b; display:flex; align-items:center; justify-content:center; cursor:pointer; }
    .detail-close:hover { background:#fee2e2; border-color:#fca5a5; color:#ef4444; }
    .detail-header-row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:12px; }
    .overdue-chip { display:inline-flex; align-items:center; gap:4px; padding:3px 10px; border-radius:20px; background:#fef2f2; color:#ef4444; font-size:10px; font-weight:700; }
    .detail-title { font-size:16px; font-weight:700; color:#0f172a; margin:0 0 10px; }
    .detail-description { font-size:13px; color:#475569; line-height:1.6; margin:0 0 16px; padding:10px 12px; background:#f8fafc; border-radius:8px; border-left:3px solid #e2e8f0; }
    .detail-section { margin-bottom:16px; }
    .detail-info-row { display:flex; align-items:center; gap:8px; font-size:13px; color:#374151; padding:5px 0; }
    .detail-info-row--warn { color:#d97706; }
    .detail-info-icon { color:#2B3EC6; flex-shrink:0; }
    .detail-actions { display:flex; flex-direction:column; gap:8px; }
    .detail-action-btn { display:flex; align-items:center; justify-content:center; gap:7px; padding:10px; border-radius:10px; font-size:13px; font-weight:600; cursor:pointer; border:none; }
    .detail-action-btn--primary { background:#2B3EC6; color:#fff; } .detail-action-btn--primary:hover { background:#1e2d9a; }
    .detail-action-btn--danger { background:#fef2f2; color:#ef4444; border:1px solid #fca5a5; } .detail-action-btn--danger:hover { background:#fee2e2; }
    .filter-bar { display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:16px; }
    .filter-select { min-width:160px; }
    .filter-tab__count { display:inline-flex; align-items:center; justify-content:center; min-width:18px; height:18px; background:rgba(43,62,198,0.12); color:#2B3EC6; border-radius:9px; font-size:10px; font-weight:700; margin-left:4px; padding:0 5px; }
    :host ::ng-deep .sync-select .p-select { border-radius:10px; border:1.5px solid #e2e8f0; font-size:13px; transition:border-color 0.2s, box-shadow 0.2s; }
    :host ::ng-deep .sync-select .p-select:hover { border-color:#2B3EC6; }
    :host ::ng-deep .sync-select .p-select.p-focus { border-color:#2B3EC6; box-shadow:0 0 0 3px rgba(43,62,198,0.12); }
    :host ::ng-deep .p-select-overlay { border-radius:12px; box-shadow:0 8px 30px rgba(15,23,42,0.12); }
    :host ::ng-deep .p-select-option:hover { background:rgba(43,62,198,0.06); }
    :host ::ng-deep .p-select-option.p-selected { background:rgba(43,62,198,0.1); color:#2B3EC6; font-weight:600; }
  `],
  styleUrl: './main-tasks-list.component.scss',
})
export class MainTasksListComponent implements OnInit {
  private svc        = inject(MainTaskService);
  private deptSvc    = inject(DepartmentService);
  private toast      = inject(MessageService);
  private confirmSvc = inject(ConfirmationService);
  readonly searchSvc = inject(SearchService);
  private i18n       = inject(I18nService);

  tasks    = signal<MainTask[]>([]);
  loading  = signal(true);
  error    = signal<string | null>(null);
  saving   = signal(false);
  selectedTask = signal<MainTask | null>(null);

  departmentOptions: Department[] = [];
  dialogVisible = false;
  editing: MainTask | null = null;
  formTitle = ''; formDescription = '';
  formPriority: TaskPriority = 'medium';
  formDepartment: number | null = null;
  formStartDate = ''; formDueDate = '';

  activeTab      = signal('all');
  filterPriority = signal<string | null>(null);
  filterDept     = signal<string | null>(null);

  /**
   * Reactive tabs — computed() reads i18n.lang() via i18n.t(), so labels
   * re-compute automatically on every language toggle.
   */
  readonly statusTabs = computed(() => [
    { label: this.i18n.t('tabAll'),         value: 'all'         },
    { label: this.i18n.t('tabPlanned'),     value: 'unassigned'  },
    { label: this.i18n.t('tabInProgress'),  value: 'in_progress' },
    { label: this.i18n.t('tabCompleted'),   value: 'completed'   },
    { label: this.i18n.t('tabOverdue'),     value: 'overdue'     },
  ]);

  /** Reactive priority options — labels update on language change. */
  readonly priorityOptions = computed(() => [
    { label: this.i18n.t('lowPriority'),    value: 'low'    },
    { label: this.i18n.t('mediumPriority'), value: 'medium' },
    { label: this.i18n.t('highPriority2'),  value: 'high'   },
    { label: this.i18n.t('urgentPriority'), value: 'urgent' },
  ]);

  readonly priorityFilterOptions = computed(() => this.priorityOptions());

  readonly deptFilterOptions = computed(() =>
    [...new Set(
      this.tasks()
        .map(t => t.assignedTo?.department)
        .filter((d): d is string => !!d)
    )]
  );

  readonly filteredTasks = computed(() => {
    const q = this.searchSvc.query().toLowerCase();
    const tasks = this.tasks();
    const tab   = this.activeTab();
    const prio  = this.filterPriority();
    const dept  = this.filterDept();

    let list = tasks;

    // Search filter
    if (q) {
      list = list.filter(t =>
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        (t.assignedTo?.department ?? '').toLowerCase().includes(q)
      );
    }

    // Status tab filter
    if (tab === 'overdue') {
      list = list.filter(t => t.isOverdue);
    } else if (tab === 'unassigned') {
      // "Planned" (unassigned) tab — we include both 'unassigned' and 'assigned'
      // as they represent work not yet in progress.
      list = list.filter(t => t.status === 'unassigned' || t.status === 'assigned');
    } else if (tab !== 'all') {
      list = list.filter(t => t.status === tab);
    }

    // Dropdown Priority filter
    if (prio) {
      list = list.filter(t => t.priority === prio);
    }

    // Dropdown Department filter
    if (dept) {
      list = list.filter(t => t.assignedTo?.department === dept);
    }

    return list;
  });

  countByTab(tab: string): number {
    const all = this.tasks();
    if (tab === 'overdue')    return all.filter(t => t.isOverdue).length;
    if (tab === 'unassigned') return all.filter(t => t.status === 'unassigned' || t.status === 'assigned').length;
    return all.filter(t => t.status === tab).length;
  }

  ngOnInit(): void { this.load(); this.loadDepartments(); }
  setTab(tab: string): void { this.activeTab.set(tab); this.selectedTask.set(null); }
  applyFilter(): void { this.selectedTask.set(null); }
  selectTask(task: MainTask): void { this.selectedTask.set(this.selectedTask()?.id === task.id ? null : task); }

  load(): void {
    this.loading.set(true); this.error.set(null);
    this.svc.list().subscribe({
      next:  res => { this.tasks.set(res.results); this.loading.set(false); },
      error: (err: Error) => { this.error.set(err.message ?? 'Failed.'); this.loading.set(false); },
    });
  }
  private loadDepartments(): void {
    this.deptSvc.list().subscribe({ next: res => { this.departmentOptions = res.results; } });
  }
  openCreate(): void {
    this.editing = null; this.formTitle = ''; this.formDescription = '';
    this.formPriority = 'medium'; this.formDepartment = null;
    this.formStartDate = ''; this.formDueDate = ''; this.dialogVisible = true;
  }
  openEdit(task: MainTask): void {
    this.editing = task; this.formTitle = task.title; this.formDescription = task.description;
    this.formPriority = task.priority; this.formDepartment = task.department;
    this.formStartDate = task.startDate ?? ''; this.formDueDate = task.dueDate ?? '';
    this.dialogVisible = true;
  }
  save(): void {
    if (!this.formTitle.trim()) return;
    this.saving.set(true);
    const payload = { title: this.formTitle.trim(), description: this.formDescription.trim(), priority: this.formPriority, department: this.formDepartment, startDate: this.formStartDate || undefined, dueDate: this.formDueDate || undefined };
    const obs$ = this.editing ? this.svc.updateTask(this.editing.id, payload) : this.svc.createTask(payload);
    obs$.subscribe({
      next: task => {
        if (this.editing) { this.tasks.update(l => l.map(t => t.id === task.id ? task : t)); }
        else              { this.tasks.update(l => [task, ...l]); }
        this.toast.add({ severity:'success', summary: this.editing ? this.i18n.t('updateBtn') : this.i18n.t('createBtn'), detail: task.title, life:3000 });
        this.saving.set(false); this.dialogVisible = false;
      },
      error: (err: Error) => { this.toast.add({ severity:'error', summary: this.i18n.t('error'), detail: err.message ?? 'Failed.', life:4000 }); this.saving.set(false); },
    });
  }
  confirmDelete(task: MainTask): void {
    this.confirmSvc.confirm({
      message: `Delete "${task.title}"?`, header: 'Confirm Delete',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.svc.deleteTask(task.id).subscribe({
        next: () => {
          this.tasks.update(l => l.filter(t => t.id !== task.id));
          if (this.selectedTask()?.id === task.id) this.selectedTask.set(null);
          this.toast.add({ severity:'success', summary:'Deleted', detail: task.title, life:3000 });
        },
        error: (err: Error) => this.toast.add({ severity:'error', summary:'Error', detail: err.message ?? 'Failed.', life:4000 }),
      }),
    });
  }
}