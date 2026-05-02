// src/app/features/departments/departments.routes.ts
import { Routes } from '@angular/router';

export const DEPT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/departments-list/departments-list.component').then(
        m => m.DepartmentsListComponent
      ),
  },
];