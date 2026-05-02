// src/app/features/dashboard/components/performance-scorecard/performance-scorecard.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SkeletonModule } from 'primeng/skeleton';

interface DonutConfig {
  value:     number;
  dasharray: string;
  color:     string;
  label:     string;
}

@Component({
  selector: 'app-performance-scorecard',
  standalone: true,
  imports: [CommonModule, SkeletonModule],
  template: `
    <div class="panel">
      <div class="panel-header">
        <h3 class="panel-title">Employee Performance Scorecard</h3>
      </div>

      @if (loading) {
        <div class="scorecard-skeleton">
          @for (i of [1,2,3]; track i) {
            <div class="donut-skeleton">
              <p-skeleton shape="circle" size="108px" />
              <p-skeleton height="0.6rem" width="75px" styleClass="mt-3" borderRadius="4px" />
            </div>
          }
        </div>
      } @else {
        <div class="scorecard-row">
          @for (d of donuts; track d.label) {
            <div class="donut-wrap">
              <svg class="donut" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" fill="none"
                  stroke="#eef0f8" stroke-width="9"/>
                <circle cx="50" cy="50" r="40" fill="none"
                  [attr.stroke]="d.color"
                  stroke-width="9"
                  [attr.stroke-dasharray]="d.dasharray"
                  stroke-dashoffset="62.8"
                  stroke-linecap="round"/>
                <text x="50" y="54" text-anchor="middle"
                  font-family="DM Sans" font-size="17"
                  font-weight="700" fill="#0f172a">
                  {{ d.value }}%
                </text>
              </svg>
              <p class="donut-label">{{ d.label }}</p>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class PerformanceScorecardComponent {
  @Input() loading         = true;
  @Input() completionRate  = 0;
  @Input() delayRate       = 0;
  /** Quality score comes from a future real endpoint — hardcoded for now */
  @Input() qualityScore    = 96;

  get donuts(): DonutConfig[] {
    return [
      {
        value:     this.completionRate,
        dasharray: `${(this.completionRate / 100 * 251.2).toFixed(1)} 251.2`,
        color:     '#2B3EC6',
        label:     'TASK COMPLETION',
      },
      {
        value:     this.delayRate,
        dasharray: `${(this.delayRate / 100 * 251.2).toFixed(1)} 251.2`,
        color:     '#ef4444',
        label:     'DELAY RATE',
      },
      {
        value:     this.qualityScore,
        dasharray: `${(this.qualityScore / 100 * 251.2).toFixed(1)} 251.2`,
        color:     '#10b981',
        label:     'QUALITY SCORE',
      },
    ];
  }
}