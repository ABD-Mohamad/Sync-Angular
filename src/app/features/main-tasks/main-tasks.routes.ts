// src/app/features/main-tasks/main-tasks.routes.ts
import { Routes } from '@angular/router';

export const MAIN_TASK_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/main-tasks-list/main-tasks-list.component').then(
        m => m.MainTasksListComponent
      ),
  },
];