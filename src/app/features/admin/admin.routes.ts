// src/app/features/admin/admin.routes.ts
import { Routes } from '@angular/router';

/**
 * ADMIN_ROUTES   → loaded at /users     (IT system users: IT + DeptHead)
 * EMPLOYEE_ROUTES → loaded at /employees (field employees: mobile app users)
 */

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/user-management/user-management.component').then(
        m => m.UserManagementComponent
      ),
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./pages/create-user/create-user.component').then(
        m => m.CreateUserComponent
      ),
  },
];

export const EMPLOYEE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/employee-management/employee-management.component').then(
        m => m.EmployeeManagementComponent
      ),
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./pages/create-employee/create-employee.component').then(
        m => m.CreateEmployeeComponent
      ),
  },
];