// src/app/features/dashboard/components/warnings-panel/warnings-panel.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AvatarModule }  from 'primeng/avatar';
import { TooltipModule } from 'primeng/tooltip';
import {
  LucideAngularModule,
  AlertTriangle, Mail,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

export interface WarningEntry {
  name:      string;
  avatar:    string;
  delayRate: number;
}

@Component({
  selector: 'app-warnings-panel',
  standalone: true,
  imports: [CommonModule, AvatarModule, TooltipModule, LucideAngularModule],
  providers: [
    {
      provide: LUCIDE_ICONS,
      multi: true,
      useValue: new LucideIconProvider({ AlertTriangle, Mail }),
    },
  ],
  template: `
    <div class="panel panel--warning">
      <div class="panel-header">
        <lucide-icon name="alert-triangle" [size]="15" class="warn-icon" />
        <h3 class="panel-title">
          <span class="warn-ar">قائمة الإنذار</span>
          <span class="warn-en">(Warning)</span>
        </h3>
        <span class="alert-pill">{{ warnings.length }} Alerts</span>
      </div>

      <div class="warnings-list">
        @for (w of warnings; track w.name) {
          <div class="warning-item">
            <p-avatar [label]="w.avatar" shape="circle" styleClass="warn-avatar" />
            <div class="warn-info">
              <p class="warn-name">{{ w.name }}</p>
              <p class="warn-rate">{{ w.delayRate }}% Delay Rate</p>
            </div>
            <button class="mail-btn"
                    pTooltip="Send warning email" tooltipPosition="left">
              <lucide-icon name="mail" [size]="14" />
            </button>
          </div>
        }
      </div>

      <button class="view-all-btn">VIEW ALL WARNINGS</button>
    </div>
  `,
})
export class WarningsPanelComponent {
  @Input() warnings: WarningEntry[] = [];
}