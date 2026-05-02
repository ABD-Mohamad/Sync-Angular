// src/app/features/requests/pages/requests-management/requests-management.component.ts
//
// FIX: All snake_case TaskRequest field accesses replaced with camelCase:
//   req.employee.full_name     → req.employee.fullName
//   req.request_type           → req.requestType
//   req.extension_days         → req.extensionDays
//   req.rejection_reason       → req.rejectionReason
//   req.reviewed_by?.full_name → req.reviewedBy?.fullName
//
// FIX: ReviewRequestPayload changed to camelCase:
//   rejection_reason → rejectionReason
//   (caseInterceptor converts outgoing → snake_case for Django)
import {
  Component, OnInit, inject, signal, computed, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule }  from '@angular/forms';
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';

import { SkeletonModule } from 'primeng/skeleton';
import { TooltipModule }  from 'primeng/tooltip';
import { ToastModule }    from 'primeng/toast';
import { MessageService } from 'primeng/api';
import {
  LucideAngularModule,
  Plus, AlertCircle, RefreshCw, Check, X,
  ChevronLeft, ChevronRight, AlertTriangle, Info,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

import { RequestService }   from '@features/main-tasks/services/request.service';
import { RequestStore }     from '@features/main-tasks/store/request.store';
import {
  TaskRequest, RequestType,
  REQUEST_TYPE_LABELS,
} from '@features/main-tasks/models/request.model';
import { InitialsPipe }           from '@shared/pipes/initials.pipe';
import { RequestTypeLabelPipe }   from '@shared/pipes/request-type-label.pipe';
import { RequestStatusClassPipe } from '@shared/pipes/request-status-class.pipe';

const PAGE_SIZE = 14;

@Component({
  selector: 'app-requests-management',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    SkeletonModule, TooltipModule, ToastModule,
    LucideAngularModule,
    InitialsPipe, RequestTypeLabelPipe, RequestStatusClassPipe,
  ],
  providers: [
    MessageService,
    {
      provide: LUCIDE_ICONS, multi: true,
      useValue: new LucideIconProvider({
        Plus, AlertCircle, RefreshCw, Check, X,
        ChevronLeft, ChevronRight, AlertTriangle, Info,
      }),
    },
  ],
  animations: [
    trigger('expandRow', [
      transition(':enter', [
        style({ opacity: 0, height: 0, overflow: 'hidden' }),
        animate('260ms ease-out', style({ opacity: 1, height: '*' })),
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ opacity: 0, height: 0 })),
      ]),
    ]),
    trigger('staggerRows', [
      transition('* => *', [
        query(':enter', [
          style({ opacity: 0, transform: 'translateY(10px)' }),
          stagger(45, [
            animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
          ]),
        ], { optional: true }),
      ]),
    ]),
  ],
  template: `
    <p-toast position="top-center" />

    <div class="page">

      <div class="page-header">
        <div class="header-left">
          <h1 class="page-title">Requests Management</h1>
          <p class="page-sub">MANAGE EMPLOYEE EXTENSIONS AND EXEMPTIONS</p>
        </div>
        <div class="header-right">
          <div class="stat-chip-group">
            <div class="stat-chip">
              <span class="stat-chip__label">ACTIVE PENDINGS</span>
              <span class="stat-chip__value">{{ store.pendingCount() }}</span>
            </div>
            <div class="stat-chip stat-chip--neutral">
              <span class="stat-chip__label">PROCESSED TODAY</span>
              <span class="stat-chip__value">{{ store.processedToday() }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="filter-row">
        <div class="filters-left">
          <div class="filter-group">
            <span class="filter-group__label">SORT BY TYPE</span>
            <div class="type-toggle">
              @for (opt of typeOptions; track opt.value) {
                <button class="type-btn"
                        [class.type-btn--active]="store.filterType() === opt.value"
                        (click)="store.setFilterType(opt.value)">
                  {{ opt.label }}
                </button>
              }
            </div>
          </div>
          <div class="filter-group">
            <span class="filter-group__label">SEARCH EMPLOYEE</span>
            <input class="search-input" type="text" placeholder="Filter by name..."
                   [ngModel]="store.filterEmployee()"
                   (ngModelChange)="store.setFilterEmployee($event)" />
          </div>
        </div>
        @if (store.pendingCount() > 0) {
          <div class="action-callout">
            <div class="action-callout__icon"><lucide-icon name="alert-circle" [size]="20" /></div>
            <div class="action-callout__text">
              <p class="action-callout__title">Action Required</p>
              <p class="action-callout__sub">
                {{ store.pendingCount() }} critical request{{ store.pendingCount() !== 1 ? 's' : '' }} expiring soon
              </p>
            </div>
          </div>
        }
      </div>

      <div class="table-wrap">

        <div class="table-header">
          <span>EMPLOYEE / الموظف</span>
          <span>REQUEST TYPE / نوع الطلب</span>
          <span>SUB-TASK / المهمة الفرعية</span>
          <span>STATUS / الحالة</span>
          <span>ACTIONS / الإجراءات</span>
        </div>

        @if (store.loading()) {
          @for (i of [1,2,3,4]; track i) {
            <div class="table-row">
              <div class="emp-cell">
                <p-skeleton shape="circle" size="36px" />
                <div>
                  <p-skeleton height="0.85rem" width="110px" borderRadius="5px" />
                  <p-skeleton height="0.65rem" width="80px" styleClass="mt-1" borderRadius="5px" />
                </div>
              </div>
              <p-skeleton height="1rem" width="120px" borderRadius="5px" />
              <p-skeleton height="1.5rem" width="180px" borderRadius="8px" />
              <p-skeleton height="1.4rem" width="70px" borderRadius="20px" />
              <p-skeleton height="1.8rem" width="130px" borderRadius="7px" />
            </div>
          }

        } @else if (paginatedRequests().length === 0) {
          <div class="empty-state">
            <lucide-icon name="info" [size]="28" />
            <p>No requests match your current filters.</p>
          </div>

        } @else {
          <div [@staggerRows]="paginatedRequests().length">
            @for (req of paginatedRequests(); track req.id) {
              <div class="request-block">

                <div class="table-row"
                     [class.table-row--pending]="req.status === 'pending'"
                     (click)="req.status === 'pending' ? toggleExpand(req.id) : null">

                  <!-- FIX: req.employee.fullName (was req.employee.full_name) -->
                  <div class="emp-cell">
                    <div class="emp-avatar">{{ req.employee.fullName | initials }}</div>
                    <div>
                      <p class="emp-name">{{ req.employee.fullName }}</p>
                      <p class="emp-email">{{ req.employee.email }}</p>
                    </div>
                  </div>

                  <!-- FIX: req.requestType (was req.request_type) -->
                  <div class="req-type-cell">
                    <p class="req-type-name">{{ req.requestType | requestTypeLabel }}</p>
                    <p class="req-type-ar">
                      {{ req.requestType === 'extension' ? 'طلب تمديد' : 'طلب استثناء' }}
                    </p>
                  </div>

                  <div class="subtask-chip">{{ req.subtask.title }}</div>

                  <span class="status-badge" [ngClass]="req.status | requestStatusClass:'pill'">
                    {{ req.status | uppercase }}
                  </span>

                  <div class="actions-cell">
                    @if (req.status === 'pending') {
                      <button class="approve-btn" (click)="approve(req, $event)"
                              [disabled]="processing() === req.id">
                        {{ processing() === req.id ? '…' : 'APPROVE' }}
                      </button>
                      <button class="reject-btn" (click)="openReject(req, $event)"
                              [disabled]="processing() === req.id">
                        REJECT
                      </button>
                    } @else if (req.status === 'approved') {
                      <span class="processed-label">PROCESSED BY HEAD</span>
                    } @else if (req.status === 'rejected') {
                      <button class="view-reason-btn" (click)="toggleExpand(req.id, $event)">
                        <lucide-icon name="alert-triangle" [size]="13" /> VIEW REASON
                      </button>
                    }
                  </div>

                </div>

                @if (expandedId() === req.id) {
                  <div class="expand-panel" @expandRow>
                    <div class="expand-inner">

                      <div class="reason-block">
                        <p class="reason-heading">MANDATORY REASON / السبب الإلزامي</p>
                        <p class="reason-text">"{{ req.reason }}"</p>
                        <!-- FIX: req.extensionDays (was req.extension_days) -->
                        @if (req.extensionDays) {
                          <span class="ext-days-badge">+{{ req.extensionDays }} days requested</span>
                        }
                      </div>

                      @if (req.status === 'pending') {
                        <div class="rejection-block">
                          <p class="reason-heading">REJECTION NOTE (IF ANY)</p>
                          <textarea class="rejection-input" placeholder="Reason for rejection..."
                                    rows="4" [(ngModel)]="rejectionNotes[req.id]"></textarea>
                        </div>
                      <!-- FIX: req.rejectionReason (was req.rejection_reason),
                               req.reviewedBy?.fullName (was req.reviewed_by?.full_name) -->
                      } @else if (req.status === 'rejected' && req.rejectionReason) {
                        <div class="rejection-block">
                          <p class="reason-heading">REJECTION REASON</p>
                          <p class="reason-text reason-text--rejected">"{{ req.rejectionReason }}"</p>
                          <p class="reviewed-by">
                            Reviewed by {{ req.reviewedBy?.fullName ?? '—' }}
                          </p>
                        </div>
                      }

                    </div>
                  </div>
                }

              </div>
            }
          </div>
        }

        @if (!store.loading() && store.filteredRequests().length > 0) {
          <div class="pagination-footer">
            <span class="page-info">
              SHOWING {{ pageStart() }}–{{ pageEnd() }} OF
              {{ store.filteredRequests().length }} REQUESTS
            </span>
            <div class="page-btns">
              <button class="page-btn" [disabled]="currentPage() === 1" (click)="prevPage()">
                <lucide-icon name="chevron-left" [size]="16" />
              </button>
              <button class="page-btn"
                      [disabled]="pageEnd() >= store.filteredRequests().length"
                      (click)="nextPage()">
                <lucide-icon name="chevron-right" [size]="16" />
              </button>
            </div>
          </div>
        }

      </div>
    </div>
  `,
  styleUrl: './requests-management.component.scss',
})
export class RequestsManagementComponent implements OnInit {
  readonly store = inject(RequestStore);
  private  svc   = inject(RequestService);
  private  toast = inject(MessageService);

  processing  = signal<number | null>(null);
  expandedId  = signal<number | null>(null);
  currentPage = signal(1);

  rejectionNotes: Record<number, string> = {};

  readonly typeOptions: { label: string; value: RequestType | 'all' }[] = [
    { label: 'All Requests', value: 'all' },
    { label: 'Extension',    value: 'extension' },
    { label: 'Exemption',    value: 'exemption' },
  ];

  paginatedRequests = computed(() => {
    const all   = this.store.filteredRequests();
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return all.slice(start, start + PAGE_SIZE);
  });

  pageStart = computed(() => {
    if (this.store.filteredRequests().length === 0) return 0;
    return (this.currentPage() - 1) * PAGE_SIZE + 1;
  });
  pageEnd = computed(() =>
    Math.min(this.currentPage() * PAGE_SIZE, this.store.filteredRequests().length)
  );

  ngOnInit(): void { this.load(); }

  load(): void {
    this.store.setLoading(true);
    this.store.setError(null);
    this.svc.getPendingRequests().subscribe({
      next:  (res) => { this.store.setRequests(res.results); this.store.setLoading(false); },
      error: (err: Error) => { this.store.setError(err.message ?? 'Failed to load requests.'); this.store.setLoading(false); },
    });
  }

  toggleExpand(id: number, event?: Event): void {
    event?.stopPropagation();
    this.expandedId.set(this.expandedId() === id ? null : id);
  }

  approve(req: TaskRequest, event: Event): void {
    event.stopPropagation();
    this.processing.set(req.id);
    this.svc.reviewRequest(req.id, { status: 'approved' }).subscribe({
      next: (updated) => {
        this.store.updateRequest(updated);
        this.processing.set(null);
        this.expandedId.set(null);
        this.toast.add({ severity: 'success', summary: 'Approved', detail: 'Request approved.', life: 3000 });
      },
      error: (err: Error) => {
        this.toast.add({ severity: 'error', summary: 'Error', detail: err.message ?? 'Failed.', life: 4000 });
        this.processing.set(null);
      },
    });
  }

  openReject(req: TaskRequest, event: Event): void {
    event.stopPropagation();
    this.expandedId.set(req.id);
    const note = (this.rejectionNotes[req.id] ?? '').trim();
    if (!note) return;
    this.submitReject(req);
  }

  private submitReject(req: TaskRequest): void {
    const note = (this.rejectionNotes[req.id] ?? '').trim();
    this.processing.set(req.id);
    // FIX: rejectionReason (was rejection_reason) — caseInterceptor converts outgoing
    this.svc.reviewRequest(req.id, {
      status:           'rejected',
      rejectionReason:  note || undefined,  // FIX: was rejection_reason
    }).subscribe({
      next: (updated) => {
        this.store.updateRequest(updated);
        this.processing.set(null);
        this.expandedId.set(null);
        delete this.rejectionNotes[req.id];
        this.toast.add({ severity: 'info', summary: 'Rejected', detail: 'Request rejected.', life: 3000 });
      },
      error: (err: Error) => {
        this.toast.add({ severity: 'error', summary: 'Error', detail: err.message ?? 'Failed.', life: 4000 });
        this.processing.set(null);
      },
    });
  }

  prevPage(): void { this.currentPage.update(p => Math.max(1, p - 1)); }
  nextPage(): void { this.currentPage.update(p => p + 1); }
}