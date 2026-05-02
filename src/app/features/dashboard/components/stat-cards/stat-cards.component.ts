// src/app/features/dashboard/components/stat-cards/stat-cards.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SkeletonModule } from 'primeng/skeleton';
import { ProgressBarModule } from 'primeng/progressbar';

/**
 * Displays the 3 top stat cards:
 *   - Total Active Projects
 *   - Dept. Efficiency
 *   - Overall System Progress (progress bar)
 *
 * Receives all values as @Input() so it stays purely presentational
 * and can be tested / reused independently.
 */
@Component({
  selector: 'app-stat-cards',
  standalone: true,
  imports: [CommonModule, SkeletonModule, ProgressBarModule],
  template: `
    <div class="stats-row">

      <!-- Total active -->
      <div class="stat-card">
        <p class="stat-label">TOTAL ACTIVE PROJECTS</p>
        @if (loading) {
          <p-skeleton height="2.6rem" borderRadius="8px" />
        } @else {
          <div class="stat-value-row">
            <span class="stat-value">{{ totalActive }}</span>
            <span class="stat-delta stat-delta--up">+14%</span>
          </div>
        }
      </div>

      <!-- Dept efficiency -->
      <div class="stat-card">
        <p class="stat-label">DEPT. EFFICIENCY</p>
        @if (loading) {
          <p-skeleton height="2.6rem" borderRadius="8px" />
        } @else {
          <div class="stat-value-row">
            <span class="stat-value">{{ deptEfficiency }}%</span>
            <span class="stat-chip"
                  [class.stat-chip--green]="deptEfficiency >= 80"
                  [class.stat-chip--warn]="deptEfficiency < 80">
              {{ deptEfficiency >= 80 ? 'Optimal' : 'At Risk' }}
            </span>
          </div>
        }
      </div>

      <!-- Overall progress -->
      <div class="stat-card stat-card--wide">
        <div class="stat-label-row">
          <p class="stat-label">OVERALL SYSTEM PROGRESS</p>
          <span class="stat-pct">{{ completionRate }}% Completion</span>
        </div>
        @if (loading) {
          <p-skeleton height="0.75rem" borderRadius="4px" />
          <p-skeleton height="0.6rem" width="50%" styleClass="mt-2" borderRadius="4px" />
        } @else {
          <p-progressBar
            [value]="completionRate"
            [showValue]="false"
            styleClass="dash-progress"
          />
          <div class="progress-labels">
            <span>0% Starting</span>
            <span>100% Target</span>
          </div>
        }
      </div>

    </div>
  `,
})
export class StatCardsComponent {
  @Input() loading       = true;
  @Input() totalActive   = 0;
  @Input() deptEfficiency = 0;
  @Input() completionRate = 0;
}