// src/app/features/sub-tasks/pages/sub-tasks-list/sub-tasks-list.component.ts
//
// FIX: All snake_case SubTask field accesses replaced with camelCase:
//   task.is_overdue          → task.isOverdue
//   task.estimated_hours     → task.estimatedHours
//   task.assigned_to         → task.assignedTo
//   task.assigned_to.full_name → task.assignedTo.fullName
//   task.due_date            → task.dueDate
//
// FIX: CreateSubTaskPayload fields updated to camelCase:
//   estimated_hours → estimatedHours (caseInterceptor converts outgoing)
//   due_date        → dueDate
//
// FIX: assignSubTask payload:
//   assigned_to → assignedTo
//
// FIX: toast detail after assign:
//   updated.assigned_to?.full_name → updated.assignedTo?.fullName
import {
  Component, OnInit, inject, signal, computed, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule }  from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';

import { ButtonModule }        from 'primeng/button';
import { SkeletonModule }      from 'primeng/skeleton';
import { TooltipModule }       from 'primeng/tooltip';
import { DialogModule }        from 'primeng/dialog';
import { InputTextModule }     from 'primeng/inputtext';
import { TextareaModule }      from 'primeng/textarea';
import { SelectModule }        from 'primeng/select';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule }         from 'primeng/toast';
import { ConfirmationService, MessageService } from 'primeng/api';
import {
  LucideAngularModule,
  Plus, ListChecks, Pencil, Trash2, RefreshCw,
  AlertCircle, Clock, UserCheck, ChevronRight,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

import { SubTaskService }   from '@features/main-tasks/services/subtask.service';
import { SubTaskStore }     from '@features/main-tasks/store/subtask.store';
import { MainTaskService }  from '@features/main-tasks/services/main-task.service';
import {
  SubTask, SubTaskStatus,
  CreateSubTaskPayload,
  UpdateSubTaskStatusPayload,
  SUBTASK_TRANSITIONS,
} from '@features/main-tasks/models/subtask.model';
import { MainTask }                 from '@features/main-tasks/models/main-task.model';
import { DueDatePipe }              from '@shared/pipes/due-date.pipe';
import { SubtaskStatusLabelPipe }   from '@shared/pipes/subtask-status-label.pipe';
import { SubtaskStatusClassPipe }   from '@shared/pipes/subtask-status-class.pipe';
import { InitialsPipe }             from '@shared/pipes/initials.pipe';

@Component({
  selector: 'app-sub-tasks-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, SkeletonModule, TooltipModule,
    DialogModule, InputTextModule, TextareaModule,
    SelectModule, ConfirmDialogModule, ToastModule,
    LucideAngularModule,
    DueDatePipe, SubtaskStatusLabelPipe, SubtaskStatusClassPipe, InitialsPipe,
  ],
  providers: [
    ConfirmationService, MessageService,
    {
      provide: LUCIDE_ICONS, multi: true,
      useValue: new LucideIconProvider({
        Plus, ListChecks, Pencil, Trash2, RefreshCw,
        AlertCircle, Clock, UserCheck, ChevronRight,
      }),
    },
  ],
  animations: [
    trigger('staggerRows', [
      transition('* => *', [
        query(':enter', [
          style({ opacity: 0, transform: 'translateY(12px)' }),
          stagger(50, [
            animate('340ms cubic-bezier(0.34,1.2,0.64,1)',
              style({ opacity: 1, transform: 'translateY(0)' })),
          ]),
        ], { optional: true }),
      ]),
    ]),
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(14px)' }),
        animate('360ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
  ],
  template: `
    <p-toast position="top-center" />
    <p-confirmDialog />

    <div class="page">

      <!-- ── Header ─────────────────────────────────────────── -->
      <div class="page-header" @fadeUp>
        <div class="task-selector">
          <div class="task-selector__label">MAIN TASK</div>
          <select class="task-select" [ngModel]="selectedTaskId()"
                  (ngModelChange)="onTaskChange($event)">
            <option [value]="null" disabled>Select a main task…</option>
            @for (t of mainTasks(); track t.id) {
              <option [value]="t.id">{{ t.title }}</option>
            }
          </select>
          <lucide-icon name="chevron-right" [size]="14" class="task-sel-icon" />
        </div>

        <div class="header-right">
          @if (store.total() > 0) {
            <div class="progress-strip">
              <div class="progress-track">
                <div class="progress-fill" [style.width.%]="store.progressPct()"></div>
              </div>
              <span class="progress-label">{{ store.progressPct() }}% complete</span>
            </div>
          }
          <button class="action-btn" [disabled]="!selectedTaskId()" (click)="openCreate()">
            <lucide-icon name="plus" [size]="15" /> Add Subtask
          </button>
        </div>
      </div>

      <!-- ── Stat strip ──────────────────────────────────────── -->
      @if (!store.loading() && store.total() > 0) {
        <div class="stat-strip" @fadeUp>
          <div class="stat-strip__item">
            <span class="stat-strip__value">{{ store.total() }}</span>
            <span class="stat-strip__label">Total</span>
          </div>
          <div class="stat-strip__divider"></div>
          <div class="stat-strip__item">
            <span class="stat-strip__value stat-strip__value--blue">
              {{ store.byStatus()['in_progress'].length }}
            </span>
            <span class="stat-strip__label">In Progress</span>
          </div>
          <div class="stat-strip__divider"></div>
          <div class="stat-strip__item">
            <span class="stat-strip__value stat-strip__value--warn">
              {{ store.byStatus()['awaiting_review'].length }}
            </span>
            <span class="stat-strip__label">Awaiting Review</span>
          </div>
          <div class="stat-strip__divider"></div>
          <div class="stat-strip__item">
            <span class="stat-strip__value stat-strip__value--green">
              {{ store.completedCount() }}
            </span>
            <span class="stat-strip__label">Completed</span>
          </div>
          <div class="stat-strip__divider"></div>
          <div class="stat-strip__item">
            <span class="stat-strip__value stat-strip__value--red">
              {{ store.overdueCount() }}
            </span>
            <span class="stat-strip__label">Overdue</span>
          </div>
        </div>
      }

      <!-- ── Error ───────────────────────────────────────────── -->
      @if (store.error()) {
        <div class="error-banner" @fadeUp>
          <lucide-icon name="alert-circle" [size]="14" />
          {{ store.error() }}
          <button class="retry-btn" (click)="loadSubTasks()">
            <lucide-icon name="refresh-cw" [size]="13" /> Retry
          </button>
        </div>
      }

      <!-- ── No task selected ────────────────────────────────── -->
      @if (!selectedTaskId()) {
        <div class="empty-state empty-state--prompt">
          <div class="empty-icon-wrap"><lucide-icon name="list-checks" [size]="36" /></div>
          <h4 class="empty-title">Select a Main Task</h4>
          <p class="empty-desc">Choose a main task from the dropdown above to view and manage its subtasks.</p>
        </div>

      } @else if (store.loading()) {
        <div class="task-list">
          @for (i of [1,2,3,4]; track i) {
            <div class="task-row task-row--skeleton">
              <div class="task-main">
                <p-skeleton height="0.9rem" width="50%" borderRadius="5px" />
                <p-skeleton height="0.65rem" width="30%" styleClass="mt-1" borderRadius="5px" />
              </div>
              <p-skeleton shape="circle" size="32px" />
              <p-skeleton height="1.4rem" width="90px" borderRadius="20px" />
              <p-skeleton height="0.75rem" width="70px" borderRadius="5px" />
              <p-skeleton height="1.8rem" width="90px" borderRadius="7px" />
              <p-skeleton height="1.8rem" width="72px" borderRadius="7px" />
            </div>
          }
        </div>

      } @else if (store.isEmpty()) {
        <div class="empty-state">
          <div class="empty-icon-wrap"><lucide-icon name="list-checks" [size]="36" /></div>
          <h4 class="empty-title">No subtasks yet</h4>
          <p class="empty-desc">Break this main task down into subtasks and assign them to your team.</p>
          <button class="action-btn" (click)="openCreate()">
            <lucide-icon name="plus" [size]="14" /> Add First Subtask
          </button>
        </div>

      } @else {
        <div class="table-wrap" @fadeUp>
          <div class="table-header">
            <span>SUBTASK</span><span>ASSIGNED TO</span><span>STATUS</span>
            <span>DUE DATE</span><span>ADVANCE</span><span></span>
          </div>

          <div [@staggerRows]="store.subtasks().length">
            @for (task of store.subtasks(); track task.id) {
              <!--
                FIX: task.isOverdue (was task.is_overdue)
              -->
              <div class="task-row" [class.task-row--overdue]="task.isOverdue">

                <div class="task-main">
                  <div class="task-title-row">
                    <!-- FIX: task.isOverdue -->
                    @if (task.isOverdue) {
                      <lucide-icon name="clock" [size]="12" class="overdue-icon"
                        pTooltip="Overdue" tooltipPosition="right" />
                    }
                    <p class="task-title">{{ task.title }}</p>
                  </div>
                  @if (task.description) {
                    <p class="task-desc">
                      {{ task.description | slice:0:70 }}{{ task.description.length > 70 ? '…' : '' }}
                    </p>
                  }
                </div>

                <!-- Assignee: FIX task.assignedTo / task.assignedTo.fullName -->
                <div class="assignee-cell">
                  @if (task.assignedTo) {
                    <div class="assignee-avatar"
                         [pTooltip]="task.assignedTo.fullName"
                         tooltipPosition="top">
                      {{ task.assignedTo.fullName | initials }}
                    </div>
                  } @else {
                    <button class="assign-btn" pTooltip="Assign employee"
                            tooltipPosition="top" (click)="openAssign(task)">
                      <lucide-icon name="user-check" [size]="13" />
                    </button>
                  }
                </div>

                <span class="status-pill" [ngClass]="task.status | subtaskStatusClass:'pill'">
                  {{ task.status | subtaskStatusLabel }}
                </span>

                <!-- FIX: task.dueDate (was task.due_date) -->
                <span class="due-date" [class.due-date--overdue]="task.isOverdue">
                  {{ task.dueDate | dueDate }}
                </span>

                <div>
                  @if (nextStatus(task.status); as next) {
                    <button class="advance-btn" [disabled]="advancing() === task.id"
                            (click)="advance(task, next)">
                      {{ advancing() === task.id ? '…' : advanceLabel(next) }}
                    </button>
                  } @else {
                    <span class="done-label">✓ Done</span>
                  }
                </div>

                <div class="row-actions">
                  <button class="icon-btn" pTooltip="Edit" (click)="openEdit(task)">
                    <lucide-icon name="pencil" [size]="14" />
                  </button>
                  <button class="icon-btn icon-btn--danger" pTooltip="Delete"
                          (click)="confirmDelete(task)">
                    <lucide-icon name="trash-2" [size]="14" />
                  </button>
                </div>

              </div>
            }
          </div>
        </div>
      }

    </div>

    <!-- Create / Edit dialog -->
    <p-dialog [(visible)]="dialogVisible" [header]="editing ? 'Edit Subtask' : 'Add Subtask'"
              [modal]="true" [style]="{ width: '480px' }" [draggable]="false">
      <div class="dialog-form">
        <div class="field">
          <label class="field-label">Title *</label>
          <input pInputText [(ngModel)]="formTitle" placeholder="Subtask title" class="w-full" />
        </div>
        <div class="field">
          <label class="field-label">Description</label>
          <textarea pTextarea [(ngModel)]="formDescription" rows="3"
                    placeholder="Optional detail…" class="w-full"></textarea>
        </div>
        <div class="field-row">
          <div class="field">
            <label class="field-label">Estimated Hours</label>
            <input pInputText type="number" [(ngModel)]="formEstHours" min="1"
                   placeholder="e.g. 8" class="w-full" />
          </div>
          <div class="field">
            <label class="field-label">Due Date</label>
            <input pInputText type="date" [(ngModel)]="formDueDate" class="w-full" />
          </div>
        </div>
      </div>
      <ng-template pTemplate="footer">
        <button class="cancel-btn" (click)="dialogVisible = false">Cancel</button>
        <button class="save-btn" [disabled]="saving()" (click)="save()">
          {{ saving() ? 'Saving…' : (editing ? 'Update' : 'Create') }}
        </button>
      </ng-template>
    </p-dialog>

    <!-- Assign dialog -->
    <p-dialog [(visible)]="assignDialogVisible" header="Assign to Employee"
              [modal]="true" [style]="{ width: '380px' }" [draggable]="false">
      <div class="dialog-form">
        <div class="field">
          <label class="field-label">Employee ID</label>
          <input pInputText type="number" [(ngModel)]="assignEmployeeId"
                 placeholder="Enter employee ID" class="w-full" />
          <p class="field-hint">The employee must belong to the same department as this main task.</p>
        </div>
      </div>
      <ng-template pTemplate="footer">
        <button class="cancel-btn" (click)="assignDialogVisible = false">Cancel</button>
        <button class="save-btn" [disabled]="saving()" (click)="submitAssign()">
          {{ saving() ? 'Assigning…' : 'Assign' }}
        </button>
      </ng-template>
    </p-dialog>
  `,
  styleUrl: './sub-tasks-list.component.scss',
})
export class SubTasksListComponent implements OnInit {
  readonly store  = inject(SubTaskStore);
  private svc     = inject(SubTaskService);
  private taskSvc = inject(MainTaskService);
  private toast   = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private route   = inject(ActivatedRoute);

  mainTasks      = signal<MainTask[]>([]);
  selectedTaskId = signal<number | null>(null);
  advancing      = signal<number | null>(null);
  saving         = signal(false);

  dialogVisible   = false;
  editing: SubTask | null = null;
  formTitle       = '';
  formDescription = '';
  formEstHours: number | null = null;
  formDueDate     = '';

  assignDialogVisible = false;
  assigningSubTask: SubTask | null = null;
  assignEmployeeId: number | null = null;

  ngOnInit(): void {
    const qId = this.route.snapshot.queryParamMap.get('taskId');
    if (qId) this.selectedTaskId.set(Number(qId));

    this.taskSvc.getMyTasks().subscribe({
      next: (res) => {
        this.mainTasks.set(res.results);
        if (!this.selectedTaskId() && res.results.length === 1) {
          this.selectedTaskId.set(res.results[0].id);
          this.loadSubTasks();
        } else if (this.selectedTaskId()) {
          this.loadSubTasks();
        }
      },
    });
  }

  onTaskChange(taskId: number): void {
    this.selectedTaskId.set(Number(taskId));
    this.store.reset();
    this.loadSubTasks();
  }

  loadSubTasks(): void {
    const id = this.selectedTaskId();
    if (!id) return;
    this.store.setLoading(true);
    this.store.setError(null);
    this.store.setActiveTaskId(id);
    this.svc.listSubTasks(id).subscribe({
      next: (res) => { this.store.setSubTasks(res.results); this.store.setLoading(false); },
      error: (err: { error?: { detail?: string } }) => {
        this.store.setError(err.error?.detail ?? 'Failed to load subtasks.');
        this.store.setLoading(false);
      },
    });
  }

  nextStatus(current: SubTaskStatus): SubTaskStatus | null {
    const nexts = SUBTASK_TRANSITIONS[current];
    return nexts.find(s => s !== 'not_started' && s !== 'in_progress') ?? nexts[0] ?? null;
  }

  advanceLabel(next: SubTaskStatus): string {
    const map: Record<SubTaskStatus, string> = {
      not_started: '→ Start', in_progress: '→ Review',
      awaiting_review: '→ Complete', completed: '✓ Done',
    };
    return map[next] ?? next;
  }

  advance(task: SubTask, next: SubTaskStatus): void {
    const mainId = this.selectedTaskId();
    if (!mainId) return;
    this.advancing.set(task.id);
    this.svc.updateSubTaskStatus(mainId, task.id, { status: next } as UpdateSubTaskStatusPayload).subscribe({
      next: (updated) => {
        this.store.updateSubTask(updated);
        this.advancing.set(null);
        this.toast.add({ severity: 'success', summary: 'Status Updated',
                         detail: `${task.title} → ${updated.status.replace('_', ' ')}`, life: 3000 });
      },
      error: (err: { error?: { detail?: string } }) => {
        this.toast.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Transition failed.', life: 4000 });
        this.advancing.set(null);
      },
    });
  }

  openCreate(): void {
    this.editing = null; this.formTitle = ''; this.formDescription = '';
    this.formEstHours = null; this.formDueDate = '';
    this.dialogVisible = true;
  }

  openEdit(task: SubTask): void {
    this.editing         = task;
    this.formTitle       = task.title;
    this.formDescription = task.description;
    // FIX: task.estimatedHours (was task.estimated_hours)
    this.formEstHours    = task.estimatedHours ?? null;
    // FIX: task.dueDate (was task.due_date)
    this.formDueDate     = task.dueDate ?? '';
    this.dialogVisible   = true;
  }

  save(): void {
    const mainId = this.selectedTaskId();
    if (!this.formTitle.trim() || !mainId) return;
    this.saving.set(true);

    // FIX: camelCase payload — caseInterceptor converts to snake_case for Django:
    //   estimatedHours → estimated_hours
    //   dueDate        → due_date
    const payload: CreateSubTaskPayload = {
      title:          this.formTitle.trim(),
      description:    this.formDescription.trim() || undefined,
      estimatedHours: this.formEstHours ?? undefined,   // FIX: was estimated_hours
      dueDate:        this.formDueDate || undefined,    // FIX: was due_date
    };

    const obs$ = this.editing
      ? this.svc.updateSubTask(mainId, this.editing.id, payload)
      : this.svc.createSubTask(mainId, payload);

    obs$.subscribe({
      next: (subtask) => {
        this.editing ? this.store.updateSubTask(subtask) : this.store.addSubTask(subtask);
        this.toast.add({ severity: 'success', summary: this.editing ? 'Updated' : 'Created', detail: subtask.title, life: 3000 });
        this.saving.set(false);
        this.dialogVisible = false;
      },
      error: (err: { error?: { detail?: string } }) => {
        this.toast.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Failed to save.', life: 4000 });
        this.saving.set(false);
      },
    });
  }

  openAssign(task: SubTask): void {
    this.assigningSubTask = task; this.assignEmployeeId = null;
    this.assignDialogVisible = true;
  }

  submitAssign(): void {
    const mainId = this.selectedTaskId();
    if (!this.assigningSubTask || !this.assignEmployeeId || !mainId) return;
    this.saving.set(true);

    // FIX: assignedTo (was assigned_to) — caseInterceptor converts → assigned_to for Django
    this.svc.assignSubTask(mainId, this.assigningSubTask.id, {
      assignedTo: this.assignEmployeeId,
    }).subscribe({
      next: (updated) => {
        this.store.updateSubTask(updated);
        // FIX: updated.assignedTo?.fullName (was updated.assigned_to?.full_name)
        this.toast.add({ severity: 'success', summary: 'Assigned',
                         detail: `${updated.title} assigned to ${updated.assignedTo?.fullName}`, life: 3000 });
        this.saving.set(false);
        this.assignDialogVisible = false;
      },
      error: (err: { error?: { detail?: string } }) => {
        this.toast.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Assignment failed.', life: 4000 });
        this.saving.set(false);
      },
    });
  }

  confirmDelete(task: SubTask): void {
    const mainId = this.selectedTaskId();
    if (!mainId) return;
    this.confirm.confirm({
      message: `Delete "${task.title}"?`, header: 'Confirm Delete',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.svc.deleteSubTask(mainId, task.id).subscribe({
          next: () => { this.store.removeSubTask(task.id); this.toast.add({ severity: 'success', summary: 'Deleted', detail: task.title, life: 3000 }); },
          error: (err: { error?: { detail?: string } }) => this.toast.add({ severity: 'error', summary: 'Error', detail: err.error?.detail ?? 'Delete failed.', life: 4000 }),
        });
      },
    });
  }
}