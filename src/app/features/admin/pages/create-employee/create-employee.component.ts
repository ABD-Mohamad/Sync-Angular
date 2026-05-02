// src/app/features/admin/pages/create-employee/create-employee.component.ts

import {
  Component, OnInit, inject, signal, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule }  from '@angular/forms';
import { Router }       from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule }    from 'primeng/select';
import { ToastModule }     from 'primeng/toast';
import { MessageService }  from 'primeng/api';
import {
  LucideAngularModule,
  UserPlus, Phone, Mail, Building2, Calendar, X, Info,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';
import { EmployeeService }   from '../../services/employee.service';
import { DepartmentService } from '@features/departments/services/department.service';
import { Department }        from '@features/departments/models/department.model';

@Component({
  selector: 'app-create-employee',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule,
    InputTextModule, SelectModule, ToastModule,
    LucideAngularModule,
  ],
  providers: [
    MessageService,
    { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider({ UserPlus, Phone, Mail, Building2, Calendar, X, Info }) },
  ],
  template: `
    <p-toast position="top-center" />

    <div class="page">

      <div class="breadcrumb">
        <span class="breadcrumb__parent" (click)="router.navigate(['/employees'])">EMPLOYEES</span>
        <span class="breadcrumb__sep">›</span>
        <span class="breadcrumb__current">NEW EMPLOYEE</span>
      </div>

      <div class="page-title-row">
        <h1 class="page-title">Add New Employee <span class="page-title-ar">/ إضافة موظف جديد</span></h1>
        <span class="role-chip">SYSTEM ROLE: EMPLOYEE</span>
      </div>

      <!-- ✉️ Temp-password info banner -->
      <div class="info-banner info-banner--top">
        <lucide-icon name="info" [size]="15" class="info-banner__icon" />
        <p>A secure temporary password will be <strong>automatically generated and emailed</strong> to the new employee upon account creation.</p>
      </div>

      <div class="form-card">

        <!-- Personal Information -->
        <div class="section">
          <div class="section-header">
            <div class="section-icon"><lucide-icon name="user-plus" [size]="17" /></div>
            <div>
              <span class="section-label">PERSONAL INFORMATION</span>
              <span class="section-label-ar">/ المعلومات الشخصية</span>
            </div>
          </div>

          <div class="field-row-2">
            <div class="field">
              <label class="field-label">FULL NAME / الاسم الكامل <span class="required">*</span></label>
              <input pInputText [(ngModel)]="formFullName" placeholder="e.g. Johnathan Doe" class="field-input" />
              @if (submitted && !formFullName.trim()) {
                <span class="field-error">Full name is required.</span>
              }
            </div>
            <div class="field">
              <label class="field-label">PHONE NUMBER / رقم الهاتف <span class="optional">(optional)</span></label>
              <div class="input-with-icon">
                <lucide-icon name="phone" [size]="14" class="field-icon" />
                <input pInputText [(ngModel)]="formPhone" placeholder="+966 50 000 0000" class="field-input field-input--icon" />
              </div>
            </div>
          </div>

          <div class="field">
            <label class="field-label">EMAIL ADDRESS / البريد الإلكتروني <span class="required">*</span></label>
            <div class="input-with-icon">
              <lucide-icon name="mail" [size]="14" class="field-icon" />
              <input pInputText type="email" [(ngModel)]="formEmail" placeholder="john.doe@institution.com" class="field-input field-input--icon" />
            </div>
            @if (submitted && !formEmail.trim()) {
              <span class="field-error">Email is required.</span>
            }
          </div>
        </div>

        <!-- Employment Details -->
        <div class="section">
          <div class="section-header">
            <div class="section-icon"><lucide-icon name="building-2" [size]="17" /></div>
            <div>
              <span class="section-label">EMPLOYMENT DETAILS</span>
              <span class="section-label-ar">/ تفاصيل التوظيف</span>
            </div>
          </div>

          <div class="field-row-2">
            <div class="field">
              <label class="field-label">DEPARTMENT / القسم <span class="optional">(optional)</span></label>
              <!-- point 8: improved select -->
              <p-select [(ngModel)]="formDepartment" [options]="departmentOptions" optionLabel="name" optionValue="id"
                        placeholder="Select Department" [showClear]="true" [filter]="true" filterBy="name"
                        styleClass="sync-select field-select" appendTo="body" />
            </div>
            <div class="field">
              <label class="field-label">HIRE DATE / تاريخ التوظيف <span class="optional">(optional)</span></label>
              <div class="input-with-icon">
                <lucide-icon name="calendar" [size]="14" class="field-icon" />
                <!-- hiredAt → YYYY-MM-DD string that maps to hired_at in Django -->
                <input pInputText type="date" [(ngModel)]="formHiredAt" class="field-input field-input--icon" [max]="today" />
              </div>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="form-actions">
          <button class="submit-btn" [disabled]="saving()" (click)="save()">
            <lucide-icon name="user-plus" [size]="16" />
            {{ saving() ? 'Adding…' : 'Add Employee / إضافة موظف' }}
          </button>
          <button class="cancel-btn" (click)="router.navigate(['/employees'])">
            <lucide-icon name="x" [size]="15" /> Cancel / إلغاء
          </button>
        </div>

      </div>

    </div>
  `,
  styles: [`
    .info-banner--top {
      display:flex; align-items:flex-start; gap:10px;
      background:rgba(43,62,198,0.07); border:1px solid rgba(43,62,198,0.2);
      border-radius:10px; padding:12px 16px; margin-bottom:20px;
    }
    .info-banner--top .info-banner__icon { color:#2B3EC6; flex-shrink:0; margin-top:1px; }
    .info-banner--top p { font-size:13px; color:#1e2d9a; margin:0; line-height:1.5; }
    .required { color:#ef4444; font-size:10px; font-weight:700; margin-left:3px; }
    .optional { color:#94a3b8; font-size:10px; font-weight:500; }
    .field-error { color:#ef4444; font-size:11px; margin-top:3px; display:block; }
    :host ::ng-deep .sync-select .p-select { border-radius:10px; border:1.5px solid #e2e8f0; font-size:13.5px; transition:border-color 0.2s, box-shadow 0.2s; }
    :host ::ng-deep .sync-select .p-select:hover { border-color:#2B3EC6; }
    :host ::ng-deep .sync-select .p-select.p-focus { border-color:#2B3EC6; box-shadow:0 0 0 3px rgba(43,62,198,0.12); }
    :host ::ng-deep .p-select-overlay { border-radius:12px; box-shadow:0 8px 30px rgba(15,23,42,0.12); }
    :host ::ng-deep .p-select-option:hover { background:rgba(43,62,198,0.06); }
    :host ::ng-deep .p-select-option.p-selected { background:rgba(43,62,198,0.1); color:#2B3EC6; font-weight:600; }
  `],
  styleUrl: './create-employee.component.scss',
})
export class CreateEmployeeComponent implements OnInit {
  readonly router  = inject(Router);
  private  svc     = inject(EmployeeService);
  private  deptSvc = inject(DepartmentService);
  private  toast   = inject(MessageService);

  saving    = signal(false);
  submitted = false;

  // ── Form fields matching payload: { fullName, email, phone, department, hiredAt }
  formFullName  = '';
  formEmail     = '';
  formPhone     = '';
  formDepartment: number | null = null;
  formHiredAt   = '';  // YYYY-MM-DD string → sent as hiredAt → caseInterceptor → hired_at

  readonly today = new Date().toISOString().split('T')[0];

  departmentOptions: Department[] = [];

  ngOnInit(): void {
    this.deptSvc.list().subscribe({ next: res => { this.departmentOptions = res.results; } });
  }

  save(): void {
    this.submitted = true;
    if (!this.formFullName.trim() || !this.formEmail.trim()) return;

    this.saving.set(true);
    this.svc.createEmployee({
      fullName:   this.formFullName.trim(),
      email:      this.formEmail.trim(),
      phone:      this.formPhone.trim() || undefined,
      department: this.formDepartment,
      hiredAt:    this.formHiredAt || undefined,
    }).subscribe({
      next: (emp) => {
        this.toast.add({ severity:'success', summary:'Employee Added', detail:`${emp.fullName} created. A welcome email has been sent.`, life:4000 });
        setTimeout(() => this.router.navigate(['/employees']), 1400);
      },
      error: (err: Error) => {
        this.toast.add({ severity:'error', summary:'Error', detail: err.message || 'Failed to create employee.', life:4000 });
        this.saving.set(false);
      },
    });
  }
}