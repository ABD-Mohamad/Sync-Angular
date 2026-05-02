// src/app/features/admin/pages/create-user/create-user.component.ts

import {
  Component, OnInit, inject, signal, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule }  from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { InputTextModule }    from 'primeng/inputtext';
import { SelectModule }       from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { ToastModule }        from 'primeng/toast';
import { MessageService }     from 'primeng/api';
import {
  LucideAngularModule,
  ArrowLeft, Shield, Building2, Mail, UserPlus, ShieldCheck, Bell, Info,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';
import { UserService }       from '../../services/user.service';
import { DepartmentService } from '@features/departments/services/department.service';
import { Department }        from '@features/departments/models/department.model';
import { UserRole }          from '@features/auth/models/user.model';

@Component({
  selector: 'app-create-user',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    InputTextModule, SelectModule, ToggleSwitchModule, ToastModule,
    LucideAngularModule,
  ],
  providers: [
    MessageService,
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({ ArrowLeft, Shield, Building2, Mail, UserPlus, ShieldCheck, Bell, Info }) },
  ],
  template: `
    <p-toast position="top-center" />

    <div class="page">

      <div class="breadcrumb">
        <span class="breadcrumb__parent" (click)="router.navigate(['/users'])">USERS</span>
        <span class="breadcrumb__sep">›</span>
        <span class="breadcrumb__current">ADD NEW USER</span>
      </div>

      <div class="page-title-row">
        <div>
          <h1 class="page-title">Create New User</h1>
          <p class="page-sub">Register a new institutional profile in the F.U Task ecosystem.</p>
        </div>
        <button class="back-btn" (click)="router.navigate(['/users'])">
          <lucide-icon name="arrow-left" [size]="14" /> BACK TO LIST
        </button>
      </div>

      <!-- ✉️ Temp-password info banner -->
      <div class="info-banner info-banner--top">
        <lucide-icon name="info" [size]="15" class="info-banner__icon" />
        <p>A secure temporary password will be <strong>automatically generated and emailed</strong> to the new user. They will be prompted to change it on first login.</p>
      </div>

      <!-- Enrollment banner -->
      <div class="enrollment-banner">
        <div class="enrollment-banner__left">
          <div class="enrollment-icon"><lucide-icon name="user-plus" [size]="22" /></div>
          <div>
            <div class="enrollment-label">USER ENROLLMENT</div>
            <h2 class="enrollment-title">Personal &amp; Professional Identity</h2>
          </div>
        </div>
        <div class="enrollment-right">
          <div class="enrollment-unit-label">INSTITUTIONAL UNIT</div>
          <div class="enrollment-unit-name">F.U TASK GLOBAL</div>
        </div>
      </div>

      <div class="form-card">
        <div class="form-grid">

          <!-- Full Name -->
          <div class="field">
            <label class="field-label">FULL NAME / الاسم بالكامل <span class="required">REQUIRED</span></label>
            <div class="input-wrap">
              <lucide-icon name="user-plus" [size]="15" class="input-icon" />
              <input pInputText [(ngModel)]="formFullName" placeholder="e.g. Abdullah Ahmed" class="field-input" />
            </div>
            @if (submitted && !formFullName.trim()) { <span class="field-error">Full name is required.</span> }
          </div>

          <!-- Email -->
          <div class="field">
            <label class="field-label">EMAIL ADDRESS / البريد الإلكتروني <span class="required">REQUIRED</span></label>
            <div class="input-wrap">
              <lucide-icon name="mail" [size]="15" class="input-icon" />
              <input pInputText type="email" [(ngModel)]="formEmail" placeholder="email@institution.com" class="field-input" />
            </div>
            @if (submitted && !formEmail.trim()) { <span class="field-error">Email is required.</span> }
          </div>

          <!-- Role — improved select (point 8) -->
          <div class="field">
            <label class="field-label">ROLE SELECTION / اختيار الدور</label>
            <div class="input-wrap">
              <lucide-icon name="shield" [size]="15" class="input-icon" />
              <p-select [(ngModel)]="formRole" [options]="roleOptions" optionLabel="label" optionValue="value"
                        placeholder="Select Role" styleClass="sync-select field-select" appendTo="body" />
            </div>
          </div>

          <!-- Department — improved select (point 8) -->
          <div class="field">
            <label class="field-label">DEPARTMENT / القسم <span class="optional">OPTIONAL</span></label>
            <div class="input-wrap">
              <lucide-icon name="building-2" [size]="15" class="input-icon" />
              <p-select [(ngModel)]="formDepartment" [options]="departmentOptions" optionLabel="name" optionValue="id"
                        placeholder="Select Department" [showClear]="true" [filter]="true" filterBy="name"
                        styleClass="sync-select field-select" appendTo="body" />
            </div>
          </div>

        </div>

        <!-- Account Status toggle -->
        <div class="status-section">
          <div class="status-section__icon"><lucide-icon name="shield-check" [size]="18" /></div>
          <div class="status-section__info">
            <p class="status-section__title">Account Status / حالة الحساب</p>
            <p class="status-section__sub">ACTIVE PROFILES CAN IMMEDIATELY ACCESS ASSIGNED MODULES</p>
          </div>
          <div class="status-toggle-wrap">
            <p-toggleswitch [(ngModel)]="isActive" />
            <span class="status-toggle-label" [class.status-toggle-label--on]="isActive">
              {{ isActive ? 'ACTIVE' : 'INACTIVE' }}
            </span>
          </div>
        </div>

        <div class="form-actions">
          <button class="cancel-btn" (click)="router.navigate(['/users'])">CANCEL</button>
          <button class="submit-btn" [disabled]="saving()" (click)="save()">
            <lucide-icon name="user-plus" [size]="16" />
            {{ saving() ? 'Creating…' : 'CREATE USER / إنشاء مستخدم' }}
          </button>
        </div>
      </div>

      <!-- Info cards -->
      <div class="info-cards">
        <div class="info-card">
          <div class="info-card__icon info-card__icon--blue"><lucide-icon name="shield-check" [size]="22" /></div>
          <div class="info-card__label">SECURITY AUDIT</div>
          <p class="info-card__text">All new accounts are logged for security and compliance audits.</p>
        </div>
        <div class="info-card">
          <div class="info-card__icon info-card__icon--orange"><lucide-icon name="bell" [size]="22" /></div>
          <div class="info-card__label">AUTO-NOTIFICATION</div>
          <p class="info-card__text">User will receive an invitation email with a temporary login password.</p>
        </div>
        <div class="info-card">
          <div class="info-card__icon info-card__icon--green"><lucide-icon name="info" [size]="22" /></div>
          <div class="info-card__label">FIRST LOGIN</div>
          <p class="info-card__text">The user must change their temporary password on first login.</p>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .info-banner--top { display:flex; align-items:flex-start; gap:10px; background:rgba(43,62,198,0.07); border:1px solid rgba(43,62,198,0.2); border-radius:10px; padding:12px 16px; margin-bottom:20px; }
    .info-banner--top .info-banner__icon { color:#2B3EC6; flex-shrink:0; margin-top:1px; }
    .info-banner--top p { font-size:13px; color:#1e2d9a; margin:0; line-height:1.5; }
    .required { color:#ef4444; font-size:10px; font-weight:700; }
    .optional { color:#94a3b8; font-size:10px; font-weight:500; }
    .field-error { color:#ef4444; font-size:11px; margin-top:3px; display:block; }
    :host ::ng-deep .sync-select .p-select { border-radius:10px; border:1.5px solid #e2e8f0; font-size:13.5px; transition:border-color 0.2s, box-shadow 0.2s; }
    :host ::ng-deep .sync-select .p-select:hover { border-color:#2B3EC6; }
    :host ::ng-deep .sync-select .p-select.p-focus { border-color:#2B3EC6; box-shadow:0 0 0 3px rgba(43,62,198,0.12); }
    :host ::ng-deep .p-select-overlay { border-radius:12px; box-shadow:0 8px 30px rgba(15,23,42,0.12); }
    :host ::ng-deep .p-select-option:hover { background:rgba(43,62,198,0.06); }
    :host ::ng-deep .p-select-option.p-selected { background:rgba(43,62,198,0.1); color:#2B3EC6; font-weight:600; }
  `],
  styleUrl: './create-user.component.scss',
})
export class CreateUserComponent implements OnInit {
  readonly router  = inject(Router);
  private  route   = inject(ActivatedRoute);
  private  svc     = inject(UserService);
  private  deptSvc = inject(DepartmentService);
  private  toast   = inject(MessageService);

  saving    = signal(false);
  submitted = false;
  isActive  = true;

  // ── Form fields matching payload: { fullName, email, role, department }
  formFullName   = '';
  formEmail      = '';
  formRole: UserRole | null = null;
  formDepartment: number | null = null;

  departmentOptions: Department[] = [];

  readonly roleOptions = [
    { label: 'IT / Manager',    value: 'it'              as UserRole },
    { label: 'Department Head', value: 'department_head' as UserRole },
  ];

  ngOnInit(): void {
    this.deptSvc.list().subscribe({ next: res => { this.departmentOptions = res.results; } });
  }

  save(): void {
    this.submitted = true;
    if (!this.formFullName.trim() || !this.formEmail.trim()) return;

    this.saving.set(true);
    this.svc.createUser({
      fullName:   this.formFullName.trim(),
      email:      this.formEmail.trim(),
      role:       this.formRole,
      department: this.formDepartment,
    }).subscribe({
      next: () => {
        this.toast.add({ severity:'success', summary:'User Created', detail:`${this.formFullName} added. A welcome email has been sent.`, life:4000 });
        setTimeout(() => this.router.navigate(['/users']), 1400);
      },
      error: (err: Error) => {
        this.toast.add({ severity:'error', summary:'Error', detail: err.message || 'Failed to create user.', life:4000 });
        this.saving.set(false);
      },
    });
  }
}