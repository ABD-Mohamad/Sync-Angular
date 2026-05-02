// src/app/features/employee/components/new-request-dialog/new-request-dialog.component.ts
//
// Matches Image 1 exactly:
//  • Header: 🔵 icon + "New Extension Request" / "New Exemption Request"
//  • Request type toggle (Extension | Exemption)
//  • SELECT TASK dropdown (employee's active subtasks)
//  • CURRENT DEADLINE (auto-filled, read-only)
//  • REQUESTED DURATION (days) — only for extension
//  • REASON textarea (mandatory, max 500)
//  • Routing info banner (blue)
//  • Cancel / Submit Request buttons
//  • Bilingual EN/AR
import {
  Component, OnInit, inject, signal, Output, EventEmitter, computed,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule }  from '@angular/common';
import { FormsModule }   from '@angular/forms';
import { trigger, style, animate, transition } from '@angular/animations';
import { SelectModule }    from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule }  from 'primeng/textarea';
import { ToastModule }     from 'primeng/toast';
import { MessageService }  from 'primeng/api';
import {
  LucideAngularModule,
  Info, X, Clock, CalendarDays,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

import { SubTaskService }   from '@features/main-tasks/services/subtask.service';
import { RequestService }   from '@features/main-tasks/services/request.service';
import { SubTask }          from '@features/main-tasks/models/subtask.model';
import { RequestType, CreateRequestPayload } from '@features/main-tasks/models/request.model';
import { I18nService }      from '@core/services/i18n.service';

@Component({
  selector: 'app-new-request-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    SelectModule, InputTextModule, TextareaModule, ToastModule,
    LucideAngularModule,
  ],
  providers: [
    MessageService,
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({ Info, X, Clock, CalendarDays }) },
  ],
  animations: [
    trigger('dialogEnter', [
      transition(':enter', [
        style({ opacity:0, transform:'scale(0.95) translateY(-10px)' }),
        animate('280ms cubic-bezier(0.34,1.2,0.64,1)', style({ opacity:1, transform:'scale(1) translateY(0)' })),
      ]),
    ]),
  ],
  template: `
    <p-toast position="top-center" />

    <!-- Backdrop -->
    <div class="dialog-backdrop" (click)="close()"></div>

    <!-- Dialog -->
    <div class="dialog-card" @dialogEnter [dir]="i18n.isRtl() ? 'rtl' : 'ltr'">

      <!-- Header -->
      <div class="dialog-header">
        <div class="dialog-title-row">
          <div class="dialog-icon"><lucide-icon name="info" [size]="18" /></div>
          <h2 class="dialog-title">
            {{ requestType() === 'extension' ? t('newExtensionRequest') : t('newExemptionRequest') }}
          </h2>
        </div>
        <button class="dialog-close" (click)="close()">
          <lucide-icon name="x" [size]="18" />
        </button>
      </div>

      <!-- Body -->
      <div class="dialog-body">

        <!-- Request type toggle -->
        <div class="type-toggle">
          <button class="type-btn" [class.type-btn--active]="requestType() === 'extension'" (click)="requestType.set('extension')">
            {{ t('extensionType') }}
          </button>
          <button class="type-btn" [class.type-btn--active]="requestType() === 'exemption'" (click)="requestType.set('exemption')">
            {{ t('exemptionType') }}
          </button>
        </div>

        <!-- SELECT TASK -->
        <div class="field">
          <label class="field-label">{{ t('selectTask') | uppercase }}</label>
          <p-select
            [(ngModel)]="selectedTask"
            [options]="activeTasks()"
            optionLabel="title"
            [placeholder]="t('selectAnActiveTask')"
            [loading]="loadingTasks()"
            styleClass="sync-select dialog-select"
            appendTo="body"
            [filter]="true"
            filterBy="title"
          />
        </div>

        <!-- CURRENT DEADLINE + REQUESTED DURATION -->
        <div class="field-row-2">
          <div class="field">
            <label class="field-label">{{ t('currentDeadline') | uppercase }}</label>
            <div class="readonly-field">
              <lucide-icon name="calendar-days" [size]="15" class="field-icon" />
              <span class="readonly-value">{{ selectedTask?.dueDate ?? '—' }}</span>
            </div>
          </div>

          @if (requestType() === 'extension') {
            <div class="field">
              <label class="field-label">{{ t('requestedDurationDays') | uppercase }}</label>
              <div class="input-days-wrap">
                <input pInputText type="number" [(ngModel)]="extensionDays" min="1" max="60" class="days-input" />
                <span class="days-suffix">{{ t('days') | uppercase }}</span>
              </div>
            </div>
          }
        </div>

        <!-- REASON -->
        <div class="field">
          <label class="field-label">
            {{ requestType() === 'extension' ? (t('reasonForExtension') | uppercase) : (t('reasonForExemption') | uppercase) }}
          </label>
          <textarea pTextarea
            [(ngModel)]="reason"
            [rows]="4"
            [maxlength]="500"
            [placeholder]="t('reasonPlaceholder')"
            class="reason-textarea w-full"
          ></textarea>
          <div class="field-footer">
            <span class="field-hint">{{ t('reasonHint') }}</span>
            <span class="char-count" [class.char-count--warn]="reason.length > 450">{{ reason.length }}/500</span>
          </div>
        </div>

        <!-- Info banner -->
        <div class="info-banner">
          <div class="info-banner__stripe"></div>
          <div class="info-banner__content">
            <lucide-icon name="info" [size]="16" class="info-banner__icon" />
            <p class="info-banner__text">{{ t('routingNotice') }}</p>
          </div>
        </div>

      </div>

      <!-- Footer -->
      <div class="dialog-footer">
        <button class="cancel-btn" (click)="close()">{{ t('cancel') }}</button>
        <button class="submit-btn"
                [disabled]="!isValid() || submitting()"
                (click)="submit()">
          {{ submitting() ? t('submitting') : t('submitRequest') }}
        </button>
      </div>

    </div>
  `,
  styles: [`
    :host { position:fixed; inset:0; z-index:1000; display:flex; align-items:center; justify-content:center; }

    .dialog-backdrop { position:fixed; inset:0; background:rgba(15,23,42,0.45); backdrop-filter:blur(3px); }

    .dialog-card {
      position:relative; z-index:1001;
      background:#fff; border-radius:18px;
      box-shadow:0 24px 60px rgba(15,23,42,0.18);
      width:100%; max-width:560px; max-height:90vh;
      overflow-y:auto; font-family:'DM Sans',Arial,sans-serif;
    }

    /* Header */
    .dialog-header { display:flex; align-items:flex-start; justify-content:space-between; padding:22px 24px 0; }
    .dialog-title-row { display:flex; align-items:center; gap:12px; }
    .dialog-icon { width:36px; height:36px; border-radius:50%; background:#2B3EC6; color:#fff; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .dialog-title { font-size:17px; font-weight:700; color:#0f172a; margin:0; }
    .dialog-close { width:34px; height:34px; border-radius:8px; border:1.5px solid #e2e8f0; background:#f8fafc; color:#64748b; display:flex; align-items:center; justify-content:center; cursor:pointer; transition:all 0.15s; }
    .dialog-close:hover { background:#fee2e2; border-color:#fca5a5; color:#ef4444; }

    /* Body */
    .dialog-body { padding:20px 24px; display:flex; flex-direction:column; gap:16px; }

    /* Type toggle */
    .type-toggle { display:flex; background:#f1f5f9; border-radius:10px; padding:4px; gap:4px; }
    .type-btn { flex:1; padding:8px 12px; border:none; background:transparent; border-radius:7px; font-family:'DM Sans',sans-serif; font-size:13.5px; font-weight:500; color:#64748b; cursor:pointer; transition:all 0.15s; }
    .type-btn--active { background:#fff; color:#2B3EC6; font-weight:700; box-shadow:0 2px 6px rgba(15,23,42,0.08); }

    /* Field */
    .field { display:flex; flex-direction:column; gap:6px; }
    .field-label { font-size:10.5px; font-weight:700; color:#374151; letter-spacing:0.5px; }
    .field-row-2 { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
    :host ::ng-deep .dialog-select .p-select { border-radius:10px; border:1.5px solid #e2e8f0; font-size:13.5px; width:100%; transition:border-color 0.2s, box-shadow 0.2s; }
    :host ::ng-deep .dialog-select .p-select:hover { border-color:#2B3EC6; }
    :host ::ng-deep .dialog-select .p-select.p-focus { border-color:#2B3EC6; box-shadow:0 0 0 3px rgba(43,62,198,0.12); }
    :host ::ng-deep .p-select-overlay { border-radius:12px; box-shadow:0 8px 30px rgba(15,23,42,0.12); }
    :host ::ng-deep .p-select-option:hover { background:rgba(43,62,198,0.06); }
    :host ::ng-deep .p-select-option.p-selected { background:rgba(43,62,198,0.1); color:#2B3EC6; font-weight:600; }

    /* Readonly field */
    .readonly-field { display:flex; align-items:center; gap:8px; padding:9px 12px; border:1.5px solid #e2e8f0; border-radius:10px; background:#f8fafc; color:#374151; font-size:13.5px; }
    .field-icon { color:#94a3b8; }
    .readonly-value { font-weight:500; }

    /* Days input */
    .input-days-wrap { display:flex; align-items:center; border:1.5px solid #e2e8f0; border-radius:10px; overflow:hidden; transition:border-color 0.2s; }
    .input-days-wrap:focus-within { border-color:#2B3EC6; box-shadow:0 0 0 3px rgba(43,62,198,0.12); }
    .days-input { flex:1; padding:9px 12px; border:none; outline:none; font-family:'DM Sans',sans-serif; font-size:13.5px; background:transparent; }
    .days-suffix { padding:9px 14px; background:#f8fafc; color:#94a3b8; font-size:11.5px; font-weight:700; letter-spacing:0.4px; border-left:1.5px solid #e2e8f0; }

    /* Reason textarea */
    .reason-textarea { border:1.5px solid #e2e8f0 !important; border-radius:10px !important; font-family:'DM Sans',sans-serif !important; font-size:13.5px !important; padding:10px 12px !important; resize:vertical; transition:border-color 0.2s; }
    .reason-textarea:focus { border-color:#2B3EC6 !important; box-shadow:0 0 0 3px rgba(43,62,198,0.12) !important; outline:none !important; }
    .field-footer { display:flex; align-items:center; justify-content:space-between; }
    .field-hint { font-size:11px; color:#94a3b8; font-style:italic; }
    .char-count { font-size:11px; color:#94a3b8; font-weight:600; }
    .char-count--warn { color:#f59e0b; }

    /* Info banner (blue left-border style from Image 1) */
    .info-banner { display:flex; border-radius:10px; overflow:hidden; border:1px solid #bfdbfe; background:#eff6ff; }
    .info-banner__stripe { width:4px; background:#2563eb; flex-shrink:0; }
    .info-banner__content { display:flex; align-items:flex-start; gap:10px; padding:12px 14px; }
    .info-banner__icon { color:#2563eb; flex-shrink:0; margin-top:1px; }
    .info-banner__text { font-size:12.5px; color:#1e40af; line-height:1.5; margin:0; }

    /* Footer */
    .dialog-footer { display:flex; align-items:center; justify-content:flex-end; gap:10px; padding:16px 24px 22px; border-top:1px solid #f1f5f9; }
    .cancel-btn { padding:10px 22px; background:none; border:1.5px solid #e2e8f0; border-radius:10px; font-family:'DM Sans',sans-serif; font-size:13.5px; font-weight:600; color:#374151; cursor:pointer; transition:all 0.15s; }
    .cancel-btn:hover { border-color:#94a3b8; }
    .submit-btn { padding:10px 28px; background:#2B3EC6; color:#fff; border:none; border-radius:10px; font-family:'DM Sans',sans-serif; font-size:13.5px; font-weight:700; cursor:pointer; box-shadow:0 4px 14px rgba(43,62,198,0.3); transition:all 0.2s; }
    .submit-btn:hover:not(:disabled) { background:#1e2d9a; transform:translateY(-1px); }
    .submit-btn:disabled { opacity:0.5; cursor:not-allowed; transform:none; }

    /* RTL adjustments */
    :host-context([dir=rtl]) .dialog-close { margin-left:0; margin-right:auto; }
    :host-context([dir=rtl]) .days-suffix { border-left:none; border-right:1.5px solid #e2e8f0; }
    :host-context([dir=rtl]) .info-banner__stripe { }
  `],
})
export class NewRequestDialogComponent implements OnInit {
  @Output() closed = new EventEmitter<void>();

  readonly i18n    = inject(I18nService);
  private  svc     = inject(SubTaskService);
  private  reqSvc  = inject(RequestService);
  private  toast   = inject(MessageService);

  requestType  = signal<RequestType>('extension');
  loadingTasks = signal(true);
  submitting   = signal(false);

  private _tasks = signal<SubTask[]>([]);
  selectedTask:  SubTask | null = null;
  extensionDays: number = 5;
  reason        = '';

  readonly t = (key: string) => this.i18n.t(key);

  readonly activeTasks = computed(() =>
    this._tasks().filter(s => s.status !== 'completed')
  );

  readonly isValid = computed(() =>
    this.selectedTask !== null &&
    this.reason.trim().length >= 10 &&
    (this.requestType() === 'exemption' || this.extensionDays >= 1)
  );

  ngOnInit(): void {
    this.svc.getMySubTasks().subscribe({
      next:  res => { this._tasks.set(res.results); this.loadingTasks.set(false); },
      error: ()  => this.loadingTasks.set(false),
    });
  }

  submit(): void {
    if (!this.isValid() || !this.selectedTask) return;
    this.submitting.set(true);

    const payload: CreateRequestPayload = {
      subtask:     this.selectedTask.id,
      requestType: this.requestType(),
      reason:      this.reason.trim(),
      ...(this.requestType() === 'extension' ? { extensionDays: this.extensionDays } : {}),
    };

    this.reqSvc.createRequest(payload).subscribe({
      next: () => {
        this.toast.add({ severity:'success', summary: this.t('success'), detail: this.t('requestSubmitted'), life:3500 });
        setTimeout(() => this.close(), 1800);
      },
      error: (err: Error) => {
        this.toast.add({ severity:'error', summary: this.t('error'), detail: err.message ?? 'Failed to submit.', life:4000 });
        this.submitting.set(false);
      },
    });
  }

  close(): void { this.closed.emit(); }
}