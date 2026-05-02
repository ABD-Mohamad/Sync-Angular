// src/app/features/sub-tasks/sub-tasks.routes.ts
import { Routes } from '@angular/router';

export const SUBTASK_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/sub-tasks-list/sub-tasks-list.component').then(
        m => m.SubTasksListComponent
      ),
  },
];