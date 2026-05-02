// src/app/features/dashboard/models/dh-dashboard.model.ts
//
// FIX — COMPLETE REWRITE.
//
// All interfaces are now camelCase to match what caseInterceptor produces
// from Django snake_case responses.
//
// Source of truth for field names:
//   apps/tasks/selectors.py → get_manager_dashboard()
//   apps/tasks/serializers.py → ManagerDashboardSerializer
//
// Django returns snake_case → caseInterceptor converts to camelCase.
// Every snake_case interface field was silently resolving to `undefined`.

import { TaskPriority, TaskStatus } from '@features/main-tasks/models/main-task.model';

// ── Manager Dashboard ────────────────────────────────────────────────────
//
// GET /api/tasks/main-tasks/dashboard/
// Returned by get_manager_dashboard() → ManagerDashboardSerializer
//
// Django output (before caseInterceptor):
// {
//   kpi: { total_active_tasks, overall_progress, dept_efficiency, critical_delays },
//   latest_tasks: [{ id, title, priority, status, due_date, dept_name, head_name }],
//   performance_scorecard: { avg_completion_rate, avg_delay_rate, quality_score, total_employees },
//   warning_list: [{ id, full_name, email, delay_rate, completion_rate, dept_name }],
//   top_performers: [{ id, full_name, completion_rate, delay_rate, performance_score, dept_name }]
// }
//
// After caseInterceptor:
// {
//   kpi: { totalActiveTasks, overallProgress, deptEfficiency, criticalDelays },
//   latestTasks: [{ id, title, priority, status, dueDate, deptName, headName }],
//   performanceScorecard: { avgCompletionRate, avgDelayRate, qualityScore, totalEmployees },
//   warningList: [...],
//   topPerformers: [...]
// }

export interface ManagerDashboardKpi {
  readonly totalActiveTasks: number;   // was total_active_tasks
  readonly overallProgress:  number;   // was overall_progress  (0–100 float)
  readonly deptEfficiency:   number;   // was dept_efficiency   (0–100 float)
  readonly criticalDelays:   number;   // was critical_delays
}

/**
 * Simplified task projection returned inside the manager dashboard response.
 * These are NOT full MainTask objects — they come from .values() queries.
 * Use DashboardLatestTask (not MainTask) wherever these are consumed.
 */
export interface DashboardLatestTask {
  readonly id:       number;
  readonly title:    string;
  readonly priority: TaskPriority;   // typed so PriorityLabelPipe accepts it
  readonly status:   TaskStatus;     // typed so TaskStatusLabelPipe/ClassPipe accept it
  readonly dueDate:  string | null;    // was due_date
  readonly deptName: string | null;    // was dept_name
  readonly headName: string | null;    // was head_name
}

export interface PerformanceScorecard {
  readonly avgCompletionRate: number;  // was avg_completion_rate
  readonly avgDelayRate:      number;  // was avg_delay_rate
  readonly qualityScore:      number;  // was quality_score
  readonly totalEmployees:    number;  // was total_employees
}

export interface WarningEntry {
  readonly id:             number;
  readonly fullName:       string;    // was full_name
  readonly email:          string;
  readonly delayRate:      number;    // was delay_rate
  readonly completionRate: number;    // was completion_rate
  readonly deptName:       string | null; // was dept_name
}

export interface TopPerformerEntry {
  readonly id:               number;
  readonly fullName:         string;    // was full_name
  readonly completionRate:   number;    // was completion_rate
  readonly delayRate:        number;    // was delay_rate
  readonly performanceScore: number;    // was performance_score
  readonly deptName:         string | null; // was dept_name
}

/** Full response shape of GET /api/tasks/main-tasks/dashboard/ */
export interface ManagerDashboard {
  readonly kpi:                 ManagerDashboardKpi;
  readonly latestTasks:         DashboardLatestTask[];   // was latest_tasks
  readonly performanceScorecard: PerformanceScorecard;   // was performance_scorecard
  readonly warningList:         WarningEntry[];          // was warning_list
  readonly topPerformers:       TopPerformerEntry[];     // was top_performers
}

// ── Stats Endpoint ────────────────────────────────────────────────────────
//
// GET /api/tasks/main-tasks/stats/
// Returned by MainTaskViewSet.stats action
//
// Django output (before caseInterceptor):
// { kpi: { total_tasks, completed_tasks, success_rate, avg_delay_days },
//   monthly_trend: [{ month, completed }],
//   critical_tasks: [{ id, title, priority, due_date, days_until_due, is_overdue }],
//   milestones: [{ id, title, dept, due_date, progress, status }] }

export interface StatsKpi {
  readonly totalTasks:     number;   // was total_tasks
  readonly completedTasks: number;   // was completed_tasks
  readonly successRate:    number;   // was success_rate
  readonly avgDelayDays:   number;   // was avg_delay_days
}

export interface MonthlyTrendPoint {
  readonly month:     string;
  readonly completed: number;
}

export interface CriticalTask {
  readonly id:           number;
  readonly title:        string;
  readonly priority:     string;
  readonly dueDate:      string | null;  // was due_date
  readonly daysUntilDue: number | null;  // was days_until_due
  readonly isOverdue:    boolean;        // was is_overdue
}

export type MilestoneStatus = 'on-track' | 'at-risk' | 'delayed';

export interface Milestone {
  readonly id:       number;
  readonly title:    string;
  readonly dept:     string;
  readonly dueDate:  string;  // was due_date
  readonly progress: number;
  readonly status:   MilestoneStatus;
}

export interface TaskStats {
  readonly kpi:           StatsKpi;
  readonly monthlyTrend:  MonthlyTrendPoint[];   // was monthly_trend
  readonly criticalTasks: CriticalTask[];         // was critical_tasks
  readonly milestones:    Milestone[];
}

// ── Department Head view ──────────────────────────────────────────────────
// Derived client-side from DH's assigned MainTasks + subtask aggregates.

export interface DhStatStrip {
  readonly totalTasks:      number;
  readonly pendingSubtasks: number;
  readonly pendingRequests: number;
}

/**
 * Employee row synthesised from MainTask.assignedTo data (camelCase).
 * Used only in dh-dashboard.component.ts — NOT a backend response shape.
 */
export interface DhEmployeeRow {
  readonly id:       number;
  readonly fullName: string;   // was full_name
  readonly title:    string;
  readonly subtasks: number;
  readonly progress: number;
  readonly status:   'active' | 'at_capacity' | 'inactive';
}