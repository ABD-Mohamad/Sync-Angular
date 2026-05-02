// src/app/features/dashboard/components/task-table/task-table.component.ts
//
// FIX: Input type changed from MainTask[] to DashboardLatestTask[].
//
// The manager dashboard endpoint (/api/tasks/main-tasks/dashboard/) returns
// a simplified task projection with {id, title, priority, status, dueDate,
// deptName, headName} — NOT the full MainTask object.
//
// Using MainTask[] caused every field after camelCase conversion to be read
// correctly from the model, but the SHAPE was wrong: the dashboard response
// has deptName / headName (from .values() annotation) instead of
// assigned_to / department FK objects.
//
// FIX: All snake_case template bindings updated to camelCase:
//   task.is_overdue → task.isOverdue (if present — not in dashboard response)
//   task.due_date   → task.dueDate
//   task.assigned_to?.full_name → task.headName (manager dashboard)
//   task.assigned_to?.department → task.deptName
import { Component, Input } from '@angular/core';
import { CommonModule }     from '@angular/common';
import { RouterLink }       from '@angular/router';
import { trigger, style, animate, transition, stagger, query } from '@angular/animations';
import { SkeletonModule }  from 'primeng/skeleton';
import { TooltipModule }   from 'primeng/tooltip';
import { RippleModule }    from 'primeng/ripple';
import {
  LucideAngularModule,
  Clock, Filter, MoreHorizontal, ClipboardList, Plus,
  LUCIDE_ICONS, LucideIconProvider,
} from 'lucide-angular';

import { DashboardLatestTask } from '../../models/dh-dashboard.model';
import { DueDatePipe }         from '@shared/pipes/due-date.pipe';
import { PriorityLabelPipe }   from '@shared/pipes/priority-label.pipe';
import { TaskStatusLabelPipe } from '@shared/pipes/task-status-label.pipe';
import { TaskStatusClassPipe } from '@shared/pipes/task-status-class.pipe';

const STAGGER_ROWS = trigger('staggerRows', [
  transition('* => *', [
    query(':enter', [
      style({ opacity: 0, transform: 'translateY(14px)' }),
      stagger(55, [
        animate('380ms cubic-bezier(0.34,1.28,0.64,1)',
          style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ], { optional: true }),
  ]),
]);

@Component({
  selector: 'app-task-table',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    SkeletonModule, TooltipModule, RippleModule,
    LucideAngularModule,
    DueDatePipe, PriorityLabelPipe, TaskStatusLabelPipe, TaskStatusClassPipe,
  ],
  providers: [
    {
      provide: LUCIDE_ICONS, multi: true,
      useValue: new LucideIconProvider({
        Clock, Filter, MoreHorizontal, ClipboardList, Plus,
      }),
    },
  ],
  animations: [STAGGER_ROWS],
  template: `
    <div class="panel">
      <div class="panel-header">
        <h3 class="panel-title">Latest Main Tasks</h3>
        <div class="panel-actions">
          <button class="icon-btn" pTooltip="Filter" tooltipPosition="top">
            <lucide-icon name="filter" [size]="14" />
          </button>
          <button class="icon-btn" pTooltip="Options" tooltipPosition="top">
            <lucide-icon name="more-horizontal" [size]="14" />
          </button>
        </div>
      </div>

      <!-- Skeleton -->
      @if (loading) {
        <div class="skeleton-rows">
          @for (i of skeletons; track i) {
            <div class="skeleton-row">
              <div class="skeleton-row__main">
                <p-skeleton height="0.85rem" width="58%" borderRadius="5px" />
                <p-skeleton height="0.65rem" width="36%" styleClass="mt-1" borderRadius="5px" />
              </div>
              <p-skeleton shape="circle" size="1.9rem" />
              <p-skeleton height="1.5rem" width="50px" borderRadius="6px" />
              <p-skeleton height="1.4rem" width="74px" borderRadius="6px" />
            </div>
          }
        </div>

      <!-- Empty state -->
      } @else if (tasks.length === 0) {
        <div class="empty-state">
          <div class="empty-icon-wrap">
            <lucide-icon name="clipboard-list" [size]="34" />
          </div>
          <h4 class="empty-title">No tasks yet</h4>
          <p class="empty-desc">Create your first main task to get started.</p>
          <a routerLink="/main-tasks/new" class="empty-cta" pRipple>
            <lucide-icon name="plus" [size]="13" /> Create Task
          </a>
        </div>

      <!-- Data rows -->
      } @else {
        <div class="task-table">
          <div class="task-table-header">
            <span>TASK NAME</span>
            <span>DEPARTMENT</span>
            <span>PRIORITY</span>
            <span>STATUS</span>
          </div>

          <div [@staggerRows]="tasks.length">
            @for (task of tasks; track task.id) {
              <div class="task-row">

                <!--
                  FIX: DashboardLatestTask has deptName / headName instead
                  of assigned_to FK object. The manager dashboard endpoint
                  returns .values() projections, not full serialized objects.
                  Show deptName and dueDate in the meta row.
                -->
                <div class="task-name-cell">
                  <div class="task-title-wrap">
                    <p class="task-name">{{ task.title }}</p>
                  </div>
                  <p class="task-meta">
                    {{ task.deptName ?? 'Unassigned' }}
                    @if (task.dueDate) {
                      &nbsp;·&nbsp;{{ task.dueDate | dueDate }}
                    }
                  </p>
                </div>

                <!-- Head name from manager dashboard annotation -->
                <div class="task-head-cell">
                  @if (task.headName) {
                    <span class="head-name">{{ task.headName }}</span>
                  } @else {
                    <span class="no-head">—</span>
                  }
                </div>

                <div class="task-priority-cell">
                  <span class="priority-badge"
                        [ngClass]="'priority-badge--' + task.priority">
                    {{ task.priority | priorityLabel }}
                  </span>
                </div>

                <div class="task-status-cell">
                  <span class="status-dot"
                        [ngClass]="task.status | taskStatusClass:'dot'">
                  </span>
                  <span class="status-text"
                        [ngClass]="task.status | taskStatusClass:'text'">
                    {{ task.status | taskStatusLabel }}
                  </span>
                </div>

              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class TaskTableComponent {
  /** FIX: was MainTask[] — now DashboardLatestTask[] to match manager dashboard response shape. */
  @Input() tasks:   DashboardLatestTask[] = [];
  @Input() loading = true;

  readonly skeletons = [1, 2, 3, 4];
}