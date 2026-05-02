// src/app/features/main-tasks/models/main-task.model.ts
//
// FIX — COMPLETE REWRITE.
// All response interface fields are now camelCase to match what
// caseInterceptor produces from Django's snake_case responses.
// All payload interface fields are camelCase so caseInterceptor
// converts them to snake_case before they reach Django.
//
// Django MainTask model field → Angular interface field:
//   is_overdue   → isOverdue    (serializer @property)
//   assigned_to  → assignedTo
//   start_date   → startDate
//   due_date     → dueDate
//   created_by   → createdBy
//   created_at   → createdAt
//   updated_at   → updatedAt
//   (title, description, priority, status, id — unchanged, no underscores)

// ── Status — matches MainTask.Status.choices exactly ─────────────────────
export type TaskStatus =
  | 'unassigned'
  | 'assigned'
  | 'in_progress'
  | 'completed';

// ── Priority — matches MainTask.Priority.choices exactly ──────────────────
export type TaskPriority =
  | 'low'
  | 'medium'
  | 'high'
  | 'urgent';

// ── Supporting types ──────────────────────────────────────────────────────

export interface TaskAttachment {
  id:         number;
  file:       string;
  filename:   string;
  uploadedBy: string;   // was uploaded_by
  uploadedAt: string;   // was uploaded_at
}

export interface AssignedTo {
  id:         number;
  fullName:   string;         // was full_name
  department: string | null;
}

// ── Main response shape (MainTaskSerializer) ──────────────────────────────

export interface MainTask {
  id:          number;
  title:       string;
  description: string;
  priority:    TaskPriority;
  status:      TaskStatus;

  createdBy:   string;             // was created_by  (StringRelatedField)
  assignedTo:  AssignedTo | null;  // was assigned_to
  department:  number | null;

  startDate:   string | null;      // was start_date
  dueDate:     string | null;      // was due_date
  attachments: TaskAttachment[];

  /**
   * Computed by the Django serializer (get_is_overdue).
   * True when dueDate < today AND status !== 'completed'.
   */
  isOverdue:   boolean;            // was is_overdue

  createdAt:   string;             // was created_at
  updatedAt:   string;             // was updated_at
}

// ── Write payloads ────────────────────────────────────────────────────────

/**
 * POST /api/tasks/main-tasks/
 * caseInterceptor converts outgoing camelCase → snake_case:
 *   startDate → start_date, dueDate → due_date
 */
export interface CreateMainTaskPayload {
  title:       string;
  description: string;
  priority:    TaskPriority;
  department?: number | null;
  startDate?:  string;   // → start_date
  dueDate?:    string;   // → due_date
}

export interface TaskFilters {
  status?:   TaskStatus;
  priority?: TaskPriority;
}

// ── Pagination envelope (Django REST Framework default) ───────────────────
export interface PaginatedResponse<T> {
  count:    number;
  next:     string | null;
  previous: string | null;
  results:  T[];
}