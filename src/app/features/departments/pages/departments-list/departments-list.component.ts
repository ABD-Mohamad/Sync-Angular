// src/app/features/departments/pages/departments-list/departments-list.component.ts
import {
  Component, OnInit, inject, signal, ChangeDetectionStrategy, computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule }  from '@angular/forms';
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';
import { ButtonModule }        from 'primeng/button';
import { SkeletonModule }      from 'primeng/skeleton';
import { TooltipModule }       from 'primeng/tooltip';
import { DialogModule }        from 'primeng/dialog';
import { InputTextModule }     from 'primeng/inputtext';
import { SelectModule }        from 'primeng/select';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ToastModule }         from 'primeng/toast';
import {
  LucideAngularModule, Plus, Building2, Pencil, Trash2,
  Users, ShieldOff, RefreshCw, AlertCircle, Code2, Megaphone,
  Calculator, Palette, Briefcase, UserCheck,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';
import { DepartmentService } from '../../services/department.service';
import { DepartmentStore }   from '../../store/department.store';
import { Department }        from '../../models/department.model';
import { UserService }       from '@features/admin/services/user.service';
import { AdminUser }         from '@features/admin/models/admin.model';
import { InitialsPipe }      from '@shared/pipes/initials.pipe';
import { SearchService }     from '@core/services/search.service';
import { TranslatePipe }     from '@shared/pipes/translate.pipe';
import { I18nService }       from '@core/services/i18n.service';

interface DeptCategory { label: string; color: string; bgTop: string; iconColor: string; }

@Component({
  selector: 'app-departments-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule, ButtonModule, SkeletonModule, TooltipModule,
    DialogModule, InputTextModule, SelectModule, ConfirmDialogModule, ToastModule,
    LucideAngularModule, InitialsPipe, TranslatePipe,
  ],
  providers: [
    ConfirmationService, MessageService,
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({
      Plus, Building2, Pencil, Trash2, Users, ShieldOff, RefreshCw, AlertCircle,
      Code2, Megaphone, Calculator, Palette, Briefcase, UserCheck,
    })},
  ],
  animations: [
    trigger('staggerCards', [
      transition('* => *', [
        query(':enter', [
          style({ opacity: 0, transform: 'translateY(16px)' }),
          stagger(60, [ animate('360ms cubic-bezier(0.34,1.2,0.64,1)', style({ opacity: 1, transform: 'translateY(0)' })) ]),
        ], { optional: true }),
      ]),
    ]),
  ],
  template: `
    <p-toast position="top-center" />
    <p-confirmDialog />
    <div class="page">

      <div class="page-header">
        <div>
          <h1 class="page-title">{{ 'deptManagement' | translate }}</h1>
          @if (searchSvc.query()) {
            <p class="page-sub">
              {{ 'showingResultsFor' | translate:{ n: filteredDepts().length } }}
              "<strong>{{ searchSvc.query() }}</strong>"
            </p>
          }
        </div>
        <button class="action-btn" (click)="openCreate()">
          <lucide-icon name="plus" [size]="15" /> {{ 'newDepartment' | translate }}
        </button>
      </div>

      @if (store.error()) {
        <div class="error-banner">
          <lucide-icon name="alert-circle" [size]="14" />{{ store.error() }}
          <button class="retry-btn" (click)="load()">
            <lucide-icon name="refresh-cw" [size]="13" /> {{ 'retry' | translate }}
          </button>
        </div>
      }

      @if (store.loading()) {
        <div class="dept-grid">
          @for (i of [1,2,3,4,5,6]; track i) {
            <div class="dept-card dept-card--skeleton">
              <div class="dept-card__top dept-card__top--skeleton"></div>
              <div class="dept-card__body">
                <p-skeleton height="1rem" width="60%" styleClass="mt-3" borderRadius="5px" />
                <p-skeleton height="0.7rem" width="40%" styleClass="mt-2" borderRadius="5px" />
              </div>
            </div>
          }
        </div>
      } @else if (filteredDepts().length === 0) {
        <div class="empty-state">
          <div class="empty-icon-wrap"><lucide-icon name="building-2" [size]="34" /></div>
          <h4 class="empty-title">{{ (searchSvc.query() ? 'noDeptsSearch' : 'noDeptsYet') | translate }}</h4>
          <p class="empty-desc">{{ (searchSvc.query() ? 'tryDifferentSearch' : 'createFirstDept') | translate }}</p>
          @if (!searchSvc.query()) {
            <button class="action-btn" (click)="openCreate()">
              <lucide-icon name="plus" [size]="14" /> {{ 'createDepartment' | translate }}
            </button>
          }
        </div>
      } @else {
        <div class="dept-grid" [@staggerCards]="filteredDepts().length">
          @for (dept of filteredDepts(); track dept.id) {
            <div class="dept-card"
                 [style.--cat-bg]="getCategory(dept.name).bgTop"
                 [style.--cat-icon]="getCategory(dept.name).iconColor">
              <div class="dept-card__top">
                <div class="dept-card__icon-wrap"><lucide-icon [name]="getCategoryIcon(dept.name)" [size]="28" /></div>
                <span class="dept-card__category-badge">{{ getCategory(dept.name).label }}</span>
              </div>
              <div class="dept-card__body">
                <h3 class="dept-name">{{ dept.name }}</h3>
                <div class="dept-head-row">
                  <div class="dept-head-avatar">{{ dept.headName | initials }}</div>
                  <div class="dept-head-info">
                    <span class="dept-head-label">{{ 'departmentHead' | translate }}</span>
                    <span class="dept-head-name">{{ dept.headName ?? ('noHeadAssigned' | translate) }}</span>
                  </div>
                </div>
                <div class="dept-stats-row">
                  <lucide-icon name="briefcase" [size]="13" class="stats-icon" />
                  <span class="stats-text"><strong>{{ dept.taskCount ?? 0 }}</strong> {{ 'activeTasks' | translate }}</span>
                  @if (dept.employeeCount && dept.employeeCount > 0) {
                    <div class="stats-avatars">
                      @for (n of getAvatarSlots(dept.employeeCount); track n.idx) {
                        <div class="mini-avatar" [class.mini-avatar--overflow]="n.isOverflow">{{ n.isOverflow ? '+' + n.extra : '' }}</div>
                      }
                    </div>
                  }
                </div>
                <div class="dept-card__actions">
                  <button class="card-action-btn card-action-btn--secondary" (click)="openEdit(dept)">
                    {{ 'editBtn' | translate }}
                  </button>
                  <button class="card-action-btn card-action-btn--primary" (click)="openAssignHead(dept)">
                    {{ 'assignHead' | translate }}
                  </button>
                  <button class="card-action-btn card-action-btn--danger"
                          [pTooltip]="'deleteDepartment' | translate" tooltipPosition="top"
                          (click)="confirmDelete(dept)">
                    <lucide-icon name="trash-2" [size]="13" />
                  </button>
                </div>
              </div>
            </div>
          }
          <div class="dept-card dept-card--ghost" (click)="openCreate()">
            <div class="ghost-inner">
              <div class="ghost-plus">+</div>
              <span class="ghost-label">{{ 'createNew' | translate }}</span>
              <span class="ghost-sub">{{ 'addNewDept' | translate }}</span>
            </div>
          </div>
        </div>
      }
    </div>

    <!-- Create / Edit / Assign dialog -->
    <p-dialog
      [(visible)]="dialogVisible"
      [header]="dialogHeader()"
      [modal]="true"
      [style]="{ width: '420px' }"
      [draggable]="false">
      <div class="dialog-form">
        @if (!assignHeadMode) {
          <div class="field">
            <label class="field-label">{{ 'deptNameLabel' | translate }}</label>
            <input pInputText [(ngModel)]="formName"
                   [placeholder]="'deptNamePlaceholder' | translate"
                   class="w-full" />
          </div>
        }
        <div class="field" [class.mt-0]="assignHeadMode">
          <label class="field-label">{{ 'deptHeadOptional' | translate }}</label>
          <p-select [options]="potentialHeads" [(ngModel)]="formHead"
                    optionLabel="fullName" optionValue="id"
                    [placeholder]="'selectDeptHead' | translate"
                    [showClear]="true" [filter]="true" filterBy="fullName"
                    styleClass="sync-select w-full" appendTo="body"
                    [emptyFilterMessage]="'noHeadsFound' | translate" />
        </div>
      </div>
      <ng-template pTemplate="footer">
        <button class="cancel-btn" (click)="dialogVisible = false">{{ 'cancel' | translate }}</button>
        <button class="save-btn" [disabled]="saving()" (click)="save()">
          {{ saving() ? ('savingBtn' | translate) : (editingDept ? ('updateBtn' | translate) : ('createBtn' | translate)) }}
        </button>
      </ng-template>
    </p-dialog>
  `,
  styles: [`
    .card-action-btn--danger {
      display:inline-flex; align-items:center; justify-content:center;
      padding:6px 10px; border:1.5px solid #fca5a5; background:#fff;
      color:#ef4444; border-radius:8px; cursor:pointer; font-size:12px;
      font-weight:600; transition:all 0.15s;
    }
    .card-action-btn--danger:hover { background:#fef2f2; border-color:#ef4444; }
    :host ::ng-deep .sync-select .p-select { border-radius:10px; border:1.5px solid #e2e8f0; font-size:13.5px; transition:border-color 0.2s, box-shadow 0.2s; }
    :host ::ng-deep .sync-select .p-select:hover { border-color:#2B3EC6; }
    :host ::ng-deep .sync-select .p-select.p-focus { border-color:#2B3EC6; box-shadow:0 0 0 3px rgba(43,62,198,0.12); }
    :host ::ng-deep .p-select-overlay { border-radius:12px; box-shadow:0 8px 30px rgba(15,23,42,0.12); }
    :host ::ng-deep .p-select-option:hover { background:rgba(43,62,198,0.06); }
    :host ::ng-deep .p-select-option.p-selected { background:rgba(43,62,198,0.1); color:#2B3EC6; font-weight:600; }
  `],
  styleUrl: './departments-list.component.scss',
})
export class DepartmentsListComponent implements OnInit {
  readonly store      = inject(DepartmentStore);
  readonly searchSvc  = inject(SearchService);
  private  svc        = inject(DepartmentService);
  private  confirm    = inject(ConfirmationService);
  private  toast      = inject(MessageService);
  private  userService = inject(UserService);
  private  i18n       = inject(I18nService);

  dialogVisible  = false;
  assignHeadMode = false;
  editingDept: Department | null = null;
  formName = '';
  formHead: number | null = null;
  potentialHeads: AdminUser[] = [];
  saving = signal(false);

  readonly filteredDepts = computed(() => {
    const q = this.searchSvc.query().toLowerCase().trim();
    if (!q) return this.store.departments();
    return this.store.departments().filter(d =>
      d.name.toLowerCase().includes(q) || (d.headName ?? '').toLowerCase().includes(q)
    );
  });

  /**
   * Dialog header — a computed() that reads i18n.lang() so it re-evaluates
   * on language change just like the translate pipe does in the template.
   */
  readonly dialogHeader = computed((): string => {
    if (!this.editingDept) return this.i18n.t('newDepartment');
    return this.assignHeadMode
      ? this.i18n.t('assignDeptHead')
      : this.i18n.t('editDepartment');
  });

  // ── Category styling ──────────────────────────────────────────────────────
  private readonly categoryMap: { keywords: string[]; cat: DeptCategory; icon: string }[] = [
    { keywords: ['engineering','tech','it','software','dev'], cat: { label:'ENGINEERING', color:'#3b82f6', bgTop:'rgba(219,234,254,0.9)', iconColor:'#3b82f6' }, icon:'code-2' },
    { keywords: ['hr','human','people','talent','recruit'],   cat: { label:'PEOPLE',      color:'#10b981', bgTop:'rgba(209,250,229,0.9)', iconColor:'#10b981' }, icon:'user-check' },
    { keywords: ['finance','account','budget','treasury'],    cat: { label:'ACCOUNTING',  color:'#f59e0b', bgTop:'rgba(254,243,199,0.9)', iconColor:'#f59e0b' }, icon:'calculator' },
    { keywords: ['marketing','growth','brand','sales'],       cat: { label:'GROWTH',      color:'#8b5cf6', bgTop:'rgba(237,233,254,0.9)', iconColor:'#8b5cf6' }, icon:'megaphone' },
    { keywords: ['design','creative','ux','ui','art'],        cat: { label:'CREATIVE',    color:'#ec4899', bgTop:'rgba(252,231,243,0.9)', iconColor:'#ec4899' }, icon:'palette' },
  ];
  private readonly defaultCat: DeptCategory = { label:'DEPARTMENT', color:'#64748b', bgTop:'rgba(241,245,249,0.9)', iconColor:'#64748b' };

  getCategory(n: string): DeptCategory {
    const l = n.toLowerCase();
    return this.categoryMap.find(m => m.keywords.some(k => l.includes(k)))?.cat ?? this.defaultCat;
  }
  getCategoryIcon(n: string): string {
    const l = n.toLowerCase();
    return this.categoryMap.find(m => m.keywords.some(k => l.includes(k)))?.icon ?? 'building-2';
  }
  getAvatarSlots(count: number): { idx: number; isOverflow: boolean; extra: number }[] {
    const MAX = 3;
    if (count <= MAX) return Array.from({ length: count }, (_, i) => ({ idx: i, isOverflow: false, extra: 0 }));
    const slots = Array.from({ length: MAX }, (_, i) => ({ idx: i, isOverflow: false, extra: 0 }));
    slots[MAX - 1] = { idx: MAX - 1, isOverflow: true, extra: count - (MAX - 1) };
    return slots;
  }

  ngOnInit(): void { this.load(); this.loadHeads(); }

  load(): void {
    this.store.setLoading(true); this.store.setError(null);
    this.svc.list().subscribe({
      next:  res => { this.store.setDepartments(res.results); this.store.setLoading(false); },
      error: err => { this.store.setError((err as any).error?.detail ?? 'Failed.'); this.store.setLoading(false); },
    });
  }
  loadHeads(): void {
    this.userService.list().subscribe({
      next: res => { this.potentialHeads = res.results.filter(u => u.role === 'department_head'); },
    });
  }

  openCreate(): void {
    this.editingDept = null; this.assignHeadMode = false;
    this.formName = ''; this.formHead = null; this.dialogVisible = true;
  }
  openEdit(d: Department): void {
    this.editingDept = d; this.assignHeadMode = false;
    this.formName = d.name; this.formHead = d.head; this.dialogVisible = true;
  }
  openAssignHead(d: Department): void {
    this.editingDept = d; this.assignHeadMode = true;
    this.formName = d.name; this.formHead = d.head; this.dialogVisible = true;
  }

  save(): void {
    if (!this.formName.trim() && !this.assignHeadMode) return;
    this.saving.set(true);
    const obs$ = this.editingDept
      ? this.svc.updateDepartment(this.editingDept.id, { name: this.formName.trim() || this.editingDept.name, head: this.formHead })
      : this.svc.createDepartment({ name: this.formName.trim(), head: this.formHead });
    obs$.subscribe({
      next: d => {
        this.editingDept ? this.store.update(d) : this.store.add(d);
        this.toast.add({ severity:'success', summary: this.editingDept ? this.i18n.t('updateBtn') : this.i18n.t('createBtn'), detail:`${d.name} saved.`, life:3000 });
        this.saving.set(false); this.dialogVisible = false;
      },
      error: err => {
        this.toast.add({ severity:'error', summary: this.i18n.t('error'), detail:(err as any).error?.detail ?? 'Failed.', life:4000 });
        this.saving.set(false);
      },
    });
  }

  confirmDelete(dept: Department): void {
    const linked = (dept.employeeCount ?? 0) > 0 || (dept.taskCount ?? 0) > 0;
    if (linked) {
      this.confirm.confirm({
        message: `${dept.name} has ${dept.employeeCount ?? 0} employees & ${dept.taskCount ?? 0} tasks. Proceeding will unassign them. Continue?`,
        header: 'Linked Data Warning', icon: 'pi pi-exclamation-circle',
        acceptButtonStyleClass: 'p-button-warning',
        accept: () => setTimeout(() => this.execDelete(dept), 300),
      });
    } else { this.execDelete(dept); }
  }

  private execDelete(dept: Department): void {
    this.confirm.confirm({
      message: `Permanently delete "${dept.name}"?`,
      header: 'Confirm Delete', icon: 'pi pi-exclamation-triangle',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => this.svc.deleteDepartment(dept.id).subscribe({
        next:  () => { this.store.remove(dept.id); this.toast.add({ severity:'success', summary:'Deleted', detail:`${dept.name} deleted.`, life:3000 }); },
        error: err => this.toast.add({ severity:'error', summary:'Error', detail:(err as any).error?.detail ?? 'Delete failed.', life:4000 }),
      }),
    });
  }
}