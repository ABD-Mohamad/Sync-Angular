// src/app/features/dashboard/components/top-performers/top-performers.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule,
  TrendingUp,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

export interface TopPerformer {
  rank:  number;
  name:  string;
  score: number;
}

@Component({
  selector: 'app-top-performers',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  providers: [
    {
      provide: LUCIDE_ICONS,
      multi: true,
      useValue: new LucideIconProvider({ TrendingUp }),
    },
  ],
  template: `
    <div class="panel">
      <div class="panel-header">
        <lucide-icon name="trending-up" [size]="15" class="trend-icon" />
        <h3 class="panel-title">Top Performance</h3>
      </div>

      <div class="performers-list">
        @for (p of performers; track p.rank) {
          <div class="performer-item">
            <span class="performer-rank">
              {{ p.rank < 10 ? '0' + p.rank : p.rank }}
            </span>
            <div class="performer-info">
              <p class="performer-name">{{ p.name }}</p>
              <div class="performer-bar-track">
                <div class="performer-bar" [style.width.%]="p.score"></div>
              </div>
            </div>
            <span class="performer-score">{{ p.score }}%</span>
          </div>
        }
      </div>
    </div>
  `,
})
export class TopPerformersComponent {
  @Input() performers: TopPerformer[] = [];
}