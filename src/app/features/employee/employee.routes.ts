// src/app/features/employee/employee.routes.ts
//
// Route configuration for the Employee portal.
// Guards: EmployeeAuthGuard (checks EmployeeAuthStore.isEmployee())
//
// URL structure:
//   /employee/dashboard  → EmployeeDashboardComponent
//   /employee/my-tasks   → MySubtasksComponent
//   /employee/requests   → EmployeeRequestCenterComponent
//   /employee/settings   → (placeholder)
//   /employee/support    → (placeholder)
import { Routes } from '@angular/router';

export const EMPLOYEE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout/employee-shell/employee-shell.component').then(
        m => m.EmployeeShellComponent,
      ),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/employee-dashboard/employee-dashboard.component').then(
            m => m.EmployeeDashboardComponent,
          ),
        title: 'Dashboard | Sync',
      },
      {
        path: 'my-tasks',
        loadComponent: () =>
          import('./pages/my-subtasks/my-subtasks.component').then(
            m => m.MySubtasksComponent,
          ),
        title: 'My Tasks | Sync',
      },
      {
        path: 'requests',
        loadComponent: () =>
          import('./pages/employee-request-center/employee-request-center.component').then(
            m => m.EmployeeRequestCenterComponent,
          ),
        title: 'Request Center | Sync',
      },
      // Placeholder routes — implement when ready
      { path: 'settings', redirectTo: 'dashboard' },
      { path: 'support',  redirectTo: 'dashboard' },
    ],
  },
];