// src/app/features/dashboard/components/quick-actions/quick-actions.component.ts
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RippleModule } from 'primeng/ripple';
import {
  LucideAngularModule,
  Zap, Plus, Building2,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

@Component({
  selector: 'app-quick-actions',
  standalone: true,
  imports: [RouterLink, RippleModule, LucideAngularModule],
  providers: [
    {
      provide: LUCIDE_ICONS,
      multi: true,
      useValue: new LucideIconProvider({ Zap, Plus, Building2 }),
    },
  ],
  template: `
    <div class="panel">
      <div class="panel-header">
        <lucide-icon name="zap" [size]="15" class="zap-icon" />
        <h3 class="panel-title">Quick Actions</h3>
      </div>
      <div class="quick-actions">
        <a routerLink="/main-tasks/new" class="qa-primary" pRipple>
          <lucide-icon name="plus" [size]="15" />
          Create New Main Task
        </a>
        <a routerLink="/departments" class="qa-secondary" pRipple>
          <lucide-icon name="building-2" [size]="15" />
          Manage Departments
        </a>
      </div>
    </div>
  `,
})
export class QuickActionsComponent {}