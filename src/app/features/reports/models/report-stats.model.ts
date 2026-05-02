// src/app/features/reports/models/report-stats.model.ts
//
// FIX — COMPLETE REWRITE.
// Mirrors apps/tasks/views.py → MainTaskViewSet.stats() response
// after caseInterceptor conversion.
//
// Django returns snake_case → caseInterceptor converts to camelCase:
//   total_tasks     → totalTasks
//   completed_tasks → completedTasks
//   success_rate    → successRate
//   avg_delay_days  → avgDelayDays
//   monthly_trend   → monthlyTrend
//   critical_tasks  → criticalTasks
//   due_date        → dueDate
//   days_until_due  → daysUntilDue
//   is_overdue      → isOverdue

export interface ReportKpi {
  totalTasks:     number;   // was total_tasks
  completedTasks: number;   // was completed_tasks
  successRate:    number;   // was success_rate  (0–100)
  avgDelayDays:   number;   // was avg_delay_days
}

export interface MonthlyTrend {
  month:     string;    // e.g. "Jan" — single word, caseInterceptor leaves unchanged
  completed: number;
}

export interface CriticalTask {
  id:           number;
  title:        string;
  priority:     string;
  dueDate:      string | null;    // was due_date
  daysUntilDue: number | null;    // was days_until_due
  isOverdue:    boolean;          // was is_overdue
}

export interface TaskMilestone {
  id:       number;
  title:    string;
  dept:     string;
  dueDate:  string;            // was due_date
  progress: number;            // 0–100
  status:   'on-track' | 'at-risk' | 'delayed';
}

export interface ReportStats {
  kpi:           ReportKpi;
  monthlyTrend:  MonthlyTrend[];   // was monthly_trend
  criticalTasks: CriticalTask[];   // was critical_tasks
  milestones:    TaskMilestone[];
}