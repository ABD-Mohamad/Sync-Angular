// src/app/features/admin/pages/user-management/user-management.component.ts
// CHANGES: ① Split-pane detail view  ② Working filters + global search  ③ Improved selects
import {
  Component, OnInit, inject, signal, computed, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule }  from '@angular/forms';
import { Router }       from '@angular/router';
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';
import { SkeletonModule }      from 'primeng/skeleton';
import { SelectModule }        from 'primeng/select';
import { TooltipModule }       from 'primeng/tooltip';
import { ToastModule }         from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import {
  LucideAngularModule,
  Search, Filter, Plus, Pencil, Trash2, RefreshCw, AlertCircle, UserCheck,
  ChevronLeft, ChevronRight, X, Mail, Building2, Shield, ShieldCheck,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';
import { UserService }   from '../../services/user.service';
import { AdminStore }    from '../../store/admin.store';
import { AdminUser }     from '../../models/admin.model';
import { InitialsPipe }  from '@shared/pipes/initials.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { SearchService } from '@core/services/search.service';
import { I18nService }   from '@core/services/i18n.service';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-user-management',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    SkeletonModule, SelectModule, TooltipModule, ToastModule, ConfirmDialogModule,
    LucideAngularModule, InitialsPipe, TranslatePipe,
  ],
  providers: [
    ConfirmationService, MessageService,
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({ Search, Filter, Plus, Pencil, Trash2, RefreshCw, AlertCircle, UserCheck, ChevronLeft, ChevronRight, X, Mail, Building2, Shield, ShieldCheck }) },
  ],
  animations: [
    trigger('staggerRows', [
      transition('* => *', [
        query(':enter', [ style({ opacity:0, transform:'translateY(8px)' }), stagger(40, [ animate('280ms ease-out', style({ opacity:1, transform:'translateY(0)' })) ]) ], { optional:true }),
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
          <h1 class="page-title">User Directory</h1>
          <p class="page-sub"><span class="page-sub-ar">دليل المستخدمين</span> &nbsp;·&nbsp; Manage institution-wide access and roles</p>
        </div>
        <div class="header-actions">
          <button class="add-btn" (click)="router.navigate(['/users/new'])">
            <lucide-icon name="plus" [size]="15" /> ADD USER / إضافة مستخدم
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-row">
        <div class="stat-card stat-card--accent">
          <div class="stat-card__label">TOTAL USERS</div>
          @if (store.usersLoading()) { <p-skeleton height="2.8rem" width="120px" borderRadius="6px" /> }
          @else { <span class="stat-card__value stat-card__value--blue">{{ store.usersTotal().toLocaleString() }}</span> }
        </div>
        <div class="stat-card stat-card--accent">
          <div class="stat-card__label">MANAGERS</div>
          @if (store.usersLoading()) { <p-skeleton height="2.8rem" width="60px" borderRadius="6px" /> }
          @else { <span class="stat-card__value">{{ managerCount() }}</span><div class="stat-card__sub">IT Role</div> }
        </div>
        <div class="stat-card stat-card--accent">
          <div class="stat-card__label">DEPT HEADS</div>
          @if (store.usersLoading()) { <p-skeleton height="2.8rem" width="60px" borderRadius="6px" /> }
          @else { <span class="stat-card__value">{{ deptHeadCount() }}</span><div class="stat-card__sub">Department Head Role</div> }
        </div>
        <div class="stat-card">
          <div class="stat-card__label">PENDING PASSWORD CHANGE</div>
          @if (store.usersLoading()) { <p-skeleton height="2.8rem" width="60px" borderRadius="6px" /> }
          @else { <span class="stat-card__value stat-card__value--warn">{{ pendingCount() }}</span> }
        </div>
      </div>

      <!-- ② Working filter bar -->
      <div class="filter-bar">
        <p-select [options]="roleOptions()" 
                  [ngModel]="filterRole()" (ngModelChange)="filterRole.set($event); applyFilters()"
                  optionLabel="label" optionValue="value"
                  [placeholder]="'allRoles' | translate" [showClear]="true"
                  styleClass="sync-select filter-select" appendTo="body" />
        <p-select [options]="deptOptions()" 
                  [ngModel]="filterDept()" (ngModelChange)="filterDept.set($event); applyFilters()"
                  [placeholder]="'allDepartments' | translate" [showClear]="true"
                  styleClass="sync-select filter-select" appendTo="body" />
        <p-select [options]="statusOptions()" 
                  [ngModel]="filterAccountStatus()" (ngModelChange)="filterAccountStatus.set($event); applyFilters()"
                  optionLabel="label" optionValue="value"
                  [placeholder]="'allAccountStatuses' | translate" [showClear]="true"
                  styleClass="sync-select filter-select" appendTo="body" />
        <span class="filter-count">{{ filteredUsers().length }} result{{ filteredUsers().length !== 1 ? 's' : '' }}</span>
      </div>

      <!-- ① Split-pane layout -->
      <div class="split-layout" [class.split-layout--open]="selectedUser()">

        <div class="split-layout__list">
          <div class="table-wrap">
            <div class="table-header"><span>USER</span><span>ROLE</span><span>DEPARTMENT</span><span>STATUS</span><span>ACTIONS</span></div>

            @if (store.usersError()) {
              <div class="inline-error"><lucide-icon name="alert-circle" [size]="14" />{{ store.usersError() }}<button class="retry-btn" (click)="load()"><lucide-icon name="refresh-cw" [size]="13" /> Retry</button></div>
            }

            @if (store.usersLoading()) {
              @for (i of [1,2,3,4,5]; track i) {
                <div class="table-row"><div class="user-cell"><p-skeleton shape="circle" size="44px" /><div><p-skeleton height="0.85rem" width="130px" borderRadius="4px" /><p-skeleton height="0.65rem" width="160px" styleClass="mt-1" borderRadius="4px" /></div></div><p-skeleton height="1.5rem" width="80px" borderRadius="6px" /><p-skeleton height="0.8rem" width="140px" borderRadius="4px" /><p-skeleton height="1.4rem" width="65px" borderRadius="20px" /><p-skeleton height="1.8rem" width="30px" borderRadius="6px" /></div>
              }
            } @else if (paginatedUsers().length === 0) {
              <div class="table-empty"><lucide-icon name="user-check" [size]="32" /><p>No users match your filters.</p></div>
            } @else {
              <div [@staggerRows]="paginatedUsers().length">
                @for (user of paginatedUsers(); track user.id) {
                  <div class="table-row table-row--clickable" [class.table-row--selected]="selectedUser()?.id === user.id" (click)="selectUser(user)">
                    <div class="user-cell">
                      <div class="user-avatar" [class.user-avatar--active]="!user.mustChangePassword">
                        {{ user.fullName | initials }}<span class="avatar-status-dot"></span>
                      </div>
                      <div><p class="user-name">{{ user.fullName }}</p><p class="user-email">{{ user.email }}</p></div>
                    </div>
                    <div>
                      @if (user.role === 'it') { <span class="role-badge role-badge--manager">{{ 'seniorManager' | translate }}</span> }
                      @else if (user.role === 'department_head') { <span class="role-badge role-badge--depthead">{{ 'departmentHead' | translate }}</span> }
                      @else { <span class="role-badge role-badge--none">—</span> }
                    </div>
                    <div class="dept-cell"><span class="dept-name">{{ user.department ?? 'Unassigned' }}</span></div>
                    <div class="status-cell">
                      <span class="status-dot" [class.status-dot--active]="!user.mustChangePassword" [class.status-dot--pending]="user.mustChangePassword"></span>
                      <span class="status-text" [class.status-text--active]="!user.mustChangePassword">
                        {{ (user.mustChangePassword ? 'pending' : 'activeStatus') | translate }}
                      </span>
                    </div>
                    <div class="actions-cell" (click)="$event.stopPropagation()">
                      <button class="icon-btn" pTooltip="Edit" tooltipPosition="top" (click)="editUser(user)"><lucide-icon name="pencil" [size]="14" /></button>
                      <button class="icon-btn icon-btn--danger" pTooltip="Delete" tooltipPosition="top" (click)="confirmDelete(user)"><lucide-icon name="trash-2" [size]="14" /></button>
                    </div>
                  </div>
                }
              </div>
            }

            @if (!store.usersLoading() && store.usersTotal() > 0) {
              <div class="pagination">
                <button class="page-nav-btn" [disabled]="currentPage() === 1" (click)="prevPage()">PREVIOUS</button>
                <div class="page-numbers">
                  @for (p of visiblePages(); track p) {
                    @if (p === -1) { <span class="page-ellipsis">…</span> }
                    @else { <button class="page-num" [class.page-num--active]="p === currentPage()" (click)="goToPage(p)">{{ p }}</button> }
                  }
                </div>
                <button class="page-nav-btn" [disabled]="pageEnd() >= filteredUsers().length" (click)="nextPage()">NEXT</button>
              </div>
            }
          </div>
        </div>

        <!-- ① Detail panel -->
        @if (selectedUser()) {
          <div class="split-layout__detail" @detailSlide>
            <div class="detail-panel">
              <button class="detail-close" (click)="selectedUser.set(null)"><lucide-icon name="x" [size]="16" /></button>

              <div class="detail-hero">
                <div class="detail-avatar" [class.detail-avatar--pending]="selectedUser()!.mustChangePassword">
                  {{ selectedUser()!.fullName | initials }}
                </div>
                <h2 class="detail-name">{{ selectedUser()!.fullName }}</h2>
                <div class="detail-badges">
                  @if (selectedUser()!.role === 'it') { <span class="role-badge role-badge--manager">MANAGER / IT</span> }
                  @else if (selectedUser()!.role === 'department_head') { <span class="role-badge role-badge--depthead">DEPT HEAD</span> }
                  @if (selectedUser()!.isSuperuser) { <span class="superuser-badge">SUPERUSER</span> }
                </div>
              </div>

              <div class="detail-section">
                <div class="detail-info-row"><lucide-icon name="mail" [size]="14" class="detail-info-icon" /><span>{{ selectedUser()!.email }}</span></div>
                <div class="detail-info-row"><lucide-icon name="building-2" [size]="14" class="detail-info-icon" /><span>{{ selectedUser()!.department ?? 'No department assigned' }}</span></div>
                <div class="detail-info-row"><lucide-icon name="shield-check" [size]="14" class="detail-info-icon" />
                  <span [class.text-warn]="selectedUser()!.mustChangePassword">
                    {{ selectedUser()!.mustChangePassword ? 'Pending password change' : 'Account active' }}
                  </span>
                </div>
              </div>

              <div class="detail-actions">
                <button class="detail-action-btn detail-action-btn--primary" (click)="editUser(selectedUser()!)">
                  <lucide-icon name="pencil" [size]="14" /> Edit User
                </button>
                <button class="detail-action-btn detail-action-btn--danger" (click)="confirmDelete(selectedUser()!)">
                  <lucide-icon name="trash-2" [size]="14" /> Delete
                </button>
              </div>
            </div>
          </div>
        }

      </div>
    </div>
  `,
  styles: [`
    .split-layout { display:flex; gap:16px; align-items:flex-start; }
    .split-layout__list { flex:1; min-width:0; }
    .split-layout__detail { width:0; overflow:hidden; flex-shrink:0; transition:width 0.3s cubic-bezier(0.4,0,0.2,1); }
    .split-layout--open .split-layout__detail { width:340px; overflow:visible; }

    .table-row--clickable { cursor:pointer; transition:background 0.15s; }
    .table-row--clickable:hover { background:rgba(43,62,198,0.04); }
    .table-row--selected { background:rgba(43,62,198,0.07) !important; border-left:3px solid #2B3EC6; }

    .detail-panel { background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:24px; position:relative; box-shadow:0 4px 24px rgba(15,23,42,0.08); }
    .detail-close { position:absolute; top:14px; right:14px; width:30px; height:30px; border-radius:8px; border:1px solid #e2e8f0; background:#f8fafc; color:#64748b; display:flex; align-items:center; justify-content:center; cursor:pointer; transition:all 0.15s; }
    .detail-close:hover { background:#fee2e2; border-color:#fca5a5; color:#ef4444; }

    .detail-hero { display:flex; flex-direction:column; align-items:center; gap:8px; margin-bottom:18px; padding-bottom:18px; border-bottom:1px solid #f1f5f9; }
    .detail-avatar { width:68px; height:68px; border-radius:50%; background:#2B3EC6; color:#fff; font-size:20px; font-weight:700; display:flex; align-items:center; justify-content:center; border:3px solid #e0e7ff; }
    .detail-avatar--pending { border-color:#f59e0b; background:#92400e; }
    .detail-name { font-size:16px; font-weight:700; color:#0f172a; text-align:center; margin:0; }
    .detail-badges { display:flex; gap:6px; flex-wrap:wrap; justify-content:center; }
    .superuser-badge { padding:3px 10px; border-radius:20px; font-size:10px; font-weight:700; background:#fef3c7; color:#92400e; }

    .detail-section { margin-bottom:16px; }
    .detail-info-row { display:flex; align-items:center; gap:8px; font-size:13px; color:#374151; padding:5px 0; }
    .detail-info-icon { color:#2B3EC6; flex-shrink:0; }
    .text-warn { color:#d97706; font-weight:600; }

    .detail-actions { display:flex; flex-direction:column; gap:8px; }
    .detail-action-btn { display:flex; align-items:center; justify-content:center; gap:7px; padding:10px; border-radius:10px; font-size:13px; font-weight:600; cursor:pointer; border:none; transition:all 0.15s; }
    .detail-action-btn--primary { background:#2B3EC6; color:#fff; box-shadow:0 2px 8px rgba(43,62,198,0.25); }
    .detail-action-btn--primary:hover { background:#1e2d9a; }
    .detail-action-btn--danger { background:#fef2f2; color:#ef4444; border:1px solid #fca5a5; }
    .detail-action-btn--danger:hover { background:#fee2e2; }

    .filter-bar { display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:16px; }
    .filter-count { font-size:12px; color:#64748b; font-weight:600; }
    .filter-select { min-width:160px; }
    :host ::ng-deep .sync-select .p-select { border-radius:10px; border:1.5px solid #e2e8f0; font-size:13px; transition:border-color 0.2s, box-shadow 0.2s; }
    :host ::ng-deep .sync-select .p-select:hover { border-color:#2B3EC6; }
    :host ::ng-deep .sync-select .p-select.p-focus { border-color:#2B3EC6; box-shadow:0 0 0 3px rgba(43,62,198,0.12); }
    :host ::ng-deep .p-select-overlay { border-radius:12px; box-shadow:0 8px 30px rgba(15,23,42,0.12); }
    :host ::ng-deep .p-select-option { padding:9px 14px; font-size:13px; }
    :host ::ng-deep .p-select-option:hover { background:rgba(43,62,198,0.06); }
    :host ::ng-deep .p-select-option.p-selected { background:rgba(43,62,198,0.1); color:#2B3EC6; font-weight:600; }
  `],
  styleUrl: './user-management.component.scss',
})
export class UserManagementComponent implements OnInit {
  readonly store     = inject(AdminStore);
  readonly searchSvc = inject(SearchService);
  private  svc       = inject(UserService);
  private  toast     = inject(MessageService);
  private  confirm   = inject(ConfirmationService);
  private  i18n      = inject(I18nService);
  readonly router    = inject(Router);

  currentPage  = signal(1);
  selectedUser = signal<AdminUser | null>(null);

  filterRole          = signal<string | null>(null);
  filterDept          = signal<string | null>(null);
  filterAccountStatus = signal<string | null>(null);

  readonly roleOptions = computed(() => [
    { label: this.i18n.t('seniorManager'),  value: 'it' },
    { label: this.i18n.t('departmentHead'), value: 'department_head' },
  ]);
 
  readonly statusOptions = computed(() => [
    { label: this.i18n.t('activeStatus'),         value: 'active' },
    { label: this.i18n.t('pending'), value: 'pending' },
  ]);
  readonly deptOptions = computed(() =>
    [...new Set(this.store.users().map(u => u.department).filter(Boolean))].sort() as string[]
  );

  readonly managerCount  = computed(() => this.store.users().filter(u => u.role === 'it').length);
  readonly deptHeadCount = computed(() => this.store.users().filter(u => u.role === 'department_head').length);
  readonly pendingCount  = computed(() => this.store.users().filter(u => u.mustChangePassword).length);

  readonly filteredUsers = computed(() => {
    const q = this.searchSvc.query().toLowerCase();
    const role = this.filterRole();
    const dept = this.filterDept();
    const status = this.filterAccountStatus();
    let list = this.store.users();

    if (q) {
      list = list.filter(u => 
        u.fullName.toLowerCase().includes(q) || 
        u.email.toLowerCase().includes(q) || 
        (u.department ?? '').toLowerCase().includes(q)
      );
    }
    
    if (role)   list = list.filter(u => u.role === role);
    if (dept)   list = list.filter(u => u.department === dept);
    
    if (status === 'active')  list = list.filter(u => !u.mustChangePassword);
    if (status === 'pending') list = list.filter(u => u.mustChangePassword);
    
    return list;
  });

  readonly paginatedUsers = computed(() => {
    const s = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filteredUsers().slice(s, s + PAGE_SIZE);
  });
  readonly pageEnd    = computed(() => Math.min(this.currentPage() * PAGE_SIZE, this.filteredUsers().length));
  readonly totalPages = computed(() => Math.ceil(this.filteredUsers().length / PAGE_SIZE));

  readonly visiblePages = computed((): number[] => {
    const total = this.totalPages(); const cur = this.currentPage();
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: number[] = [1]; if (cur > 3) pages.push(-1);
    for (let p = Math.max(2, cur-1); p <= Math.min(total-1, cur+1); p++) pages.push(p);
    if (cur < total - 2) pages.push(-1); pages.push(total); return pages;
  });

  ngOnInit(): void { this.load(); }
  load(): void {
    this.store.setUsersLoading(true); this.store.setUsersError(null);
    this.svc.list().subscribe({
      next:  res => { this.store.setUsers(res.results); this.store.setUsersLoading(false); },
      error: err => { this.store.setUsersError((err as Error).message ?? 'Failed.'); this.store.setUsersLoading(false); },
    });
  }

  selectUser(user: AdminUser): void { this.selectedUser.set(this.selectedUser()?.id === user.id ? null : user); }
  editUser(user: AdminUser): void { this.router.navigate(['/users/new'], { queryParams: { id: user.id } }); }
  applyFilters(): void { this.currentPage.set(1); this.selectedUser.set(null); }
  prevPage(): void { this.currentPage.update(p => Math.max(1, p - 1)); }
  nextPage(): void { this.currentPage.update(p => p + 1); }
  goToPage(p: number): void { this.currentPage.set(p); }

  confirmDelete(user: AdminUser): void {
    this.confirm.confirm({
      message: `Delete "${user.fullName}"?`, header: 'Confirm Delete', acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.svc.deleteUser(user.id).subscribe({
        next: () => { this.store.removeUser(user.id); if (this.selectedUser()?.id === user.id) this.selectedUser.set(null); this.toast.add({ severity:'success', summary:'Deleted', detail:user.fullName, life:3000 }); },
        error: err => this.toast.add({ severity:'error', summary:'Error', detail:(err as Error).message??'Delete failed.', life:4000 }),
      }),
    });
  }
}