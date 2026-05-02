// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { authGuard }           from '@features/auth/guards/auth.guard';
import { roleGuard }           from '@features/auth/guards/role.guard';
import { passwordChangeGuard } from '@features/auth/guards/password-change.guard';

export const routes: Routes = [

  // ── 1. Public routes — NO guards ──────────────────────────────────────
  // Login must remain reachable by unauthenticated users.
  {
    path: 'auth',
    loadChildren: () =>
      import('./features/auth/auth.routes').then(m => m.AUTH_ROUTES),
  },

  // ── 2. Protected shell ─────────────────────────────────────────────────
  // All children inherit authGuard + passwordChangeGuard from the parent.
  // roleGuard is added individually only on role-restricted children.
  {
    path: '',
    loadComponent: () =>
      import('./layout/shell/shell.component').then(m => m.ShellComponent),
    canActivate: [authGuard, passwordChangeGuard],
    children: [

      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      // ── /dashboard — both roles ──────────────────────────────────────
      // No roleGuard — the component itself branches by role internally.
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/pages/dashboard.component').then(
            m => m.DashboardComponent
          ),
      },

      // ── IT only routes ───────────────────────────────────────────────

      {
        path: 'main-tasks',
        canActivate: [roleGuard],
        data: { roles: ['it'] },
        loadChildren: () =>
          import('./features/main-tasks/main-tasks.routes').then(
            m => m.MAIN_TASK_ROUTES
          ),
      },

      {
        path: 'departments',
        canActivate: [roleGuard],
        data: { roles: ['it'] },
        loadChildren: () =>
          import('./features/departments/departments.routes').then(
            m => m.DEPT_ROUTES
          ),
      },

      {
        path: 'users',
        canActivate: [roleGuard],
        data: { roles: ['it'] },
        loadChildren: () =>
          import('./features/admin/admin.routes').then(m => m.ADMIN_ROUTES),
      },

      {
        path: 'employees',
        canActivate: [roleGuard],
        data: { roles: ['it'] },
        loadChildren: () =>
          import('./features/admin/admin.routes').then(m => m.EMPLOYEE_ROUTES),
      },

      {
        path: 'reports',
        canActivate: [roleGuard],
        data: { roles: ['it'] },
        loadComponent: () =>
          import('./features/reports/pages/reports-page.component').then(
            m => m.ReportsPageComponent
          ),
      },

      // ── Department Head only routes ──────────────────────────────────

      {
        path: 'my-department',
        canActivate: [roleGuard],
        data: { roles: ['department_head'] },
        loadComponent: () =>
          import('./features/dashboard/pages/dh-dashboard/dh-dashboard.component').then(
            m => m.DhDashboardComponent
          ),
      },

      {
        path: 'sub-tasks',
        canActivate: [roleGuard],
        data: { roles: ['department_head'] },
        loadChildren: () =>
          import('./features/sub-tasks/sub-tasks.routes').then(
            m => m.SUBTASK_ROUTES
          ),
      },

      {
        path: 'requests',
        canActivate: [roleGuard],
        data: { roles: ['department_head'] },
        loadComponent: () =>
          import('./features/requests-management/requests-management.component').then(
            m => m.RequestsManagementComponent
          ),
      },

      // ── Both roles ───────────────────────────────────────────────────
      {
        path: 'settings',
        canActivate: [roleGuard],
        data: { roles: ['it', 'department_head'] },
        loadComponent: () =>
          import('./features/settings/pages/settings.component').then(
            m => m.SettingsComponent
          ),
      },

    ],
  },

  // ── 3. Employee portal ──────────────────────────────────────────────
  {
    path: 'employee',
    canActivate: [authGuard, passwordChangeGuard, roleGuard],
    data: { roles: ['employee'] },
    loadChildren: () =>
      import('./features/employee/employee.routes').then(m => m.EMPLOYEE_ROUTES),
  },

  // ── 3. Error pages — NO guards ────────────────────────────────────────
  // Must be reachable by anyone (including users who just got redirected here).
  {
    path: 'unauthorized',
    loadComponent: () =>
      import('./core/components/unauthorized/unauthorized.component').then(
        m => m.UnauthorizedComponent
      ),
  },

  { path: '**', redirectTo: 'dashboard' },
];