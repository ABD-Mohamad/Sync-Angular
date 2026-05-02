// src/app/features/main-tasks/models/subtask.model.ts
//
// FIX — COMPLETE REWRITE.
// All response fields are camelCase (caseInterceptor output).
// All payload fields are camelCase (caseInterceptor converts outgoing).
//
// Django SubTask model field → Angular interface field:
//   main_task        → mainTask
//   created_by       → createdBy
//   assigned_to      → assignedTo
//   estimated_hours  → estimatedHours
//   actual_hours     → actualHours
//   due_date         → dueDate
//   is_overdue       → isOverdue
//   created_at       → createdAt
//   updated_at       → updatedAt
//   full_name        → fullName  (on SubTaskAssignee)

import { PaginatedResponse } from './main-task.model';

// ── Status — mirrors SubTask.Status.choices exactly ───────────────────────
export type SubTaskStatus =
  | 'not_started'
  | 'in_progress'
  | 'awaiting_review'
  | 'completed';

// ── Nested shapes ─────────────────────────────────────────────────────────

/**
 * Employee assigned to the subtask.
 * SubTask.assigned_to → SubTaskAssignee (after caseInterceptor → assignedTo).
 */
export interface SubTaskAssignee {
  readonly id:         number;
  readonly fullName:   string;        // was full_name
  readonly email:      string;
  readonly department: string | null;
}

/** Minimal MainTask reference embedded inside a SubTask response. */
export interface SubTaskMainTaskRef {
  readonly id:     number;
  readonly title:  string;
  readonly status: string;
}

// ── Full SubTask response shape (SubTaskResponseSerializer) ───────────────

export interface SubTask {
  readonly id:             number;
  readonly title:          string;
  readonly description:    string;
  readonly notes:          string;
  readonly status:         SubTaskStatus;

  readonly mainTask:       SubTaskMainTaskRef;  // was main_task
  readonly createdBy:      string;              // was created_by (StringRelatedField)
  readonly assignedTo:     SubTaskAssignee | null; // was assigned_to

  readonly estimatedHours: number | null;       // was estimated_hours
  readonly actualHours:    number | null;       // was actual_hours
  readonly dueDate:        string | null;       // was due_date
  readonly isOverdue:      boolean;             // was is_overdue

  readonly createdAt:      string;              // was created_at
  readonly updatedAt:      string;              // was updated_at
}

// ── Paginated envelope ────────────────────────────────────────────────────
export type PaginatedSubTasks = PaginatedResponse<SubTask>;

// ── Write payloads ────────────────────────────────────────────────────────

/**
 * POST /api/tasks/main-tasks/{id}/subtasks/
 * caseInterceptor converts outgoing:
 *   estimatedHours → estimated_hours
 *   dueDate        → due_date
 */
export interface CreateSubTaskPayload {
  title:            string;
  description?:     string;
  estimatedHours?:  number;   // was estimated_hours
  dueDate?:         string;   // was due_date  (YYYY-MM-DD)
}

/**
 * PATCH /api/tasks/main-tasks/{id}/subtasks/{id}/assign/
 * caseInterceptor converts: assignedTo → assigned_to
 */
export interface AssignSubTaskPayload {
  assignedTo: number;   // was assigned_to — Employee PK
}

/**
 * PATCH /api/tasks/main-tasks/{id}/subtasks/{id}/status/
 * caseInterceptor converts: actualHours → actual_hours
 */
export interface UpdateSubTaskStatusPayload {
  status:        SubTaskStatus;
  actualHours?:  number;   // was actual_hours
  notes?:        string;
}

// ── State machine: valid transitions ─────────────────────────────────────
// Mirrors apps/tasks/state_machine.py validate_subtask_transition()
export const SUBTASK_TRANSITIONS: Record<SubTaskStatus, SubTaskStatus[]> = {
  not_started:     ['in_progress'],
  in_progress:     ['awaiting_review'],
  awaiting_review: ['completed', 'in_progress'],
  completed:       [],
} as const;