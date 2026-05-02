// src/app/features/admin/models/admin.model.ts
//
// FIX — COMPLETE REWRITE of field names.
//
// Root cause: the caseInterceptor converts ALL success-response keys to
// camelCase before Angular code sees them.  Every snake_case interface
// field (full_name, must_change_password, dept_name, etc.) resolved to
// `undefined` at runtime — no compile error, completely silent failure.
//
// Rules applied:
//   • Response interfaces  → camelCase (matches what caseInterceptor returns)
//   • Payload interfaces   → camelCase (caseInterceptor converts outgoing → snake_case)
//   • department in payloads → number | null  (FK PK, not the display name string)
//   • role in CreateUserPayload → UserRole | null (slug string, backend uses SlugRelatedField)

import { UserRole } from '@features/auth/models/user.model';

// ── User Types ────────────────────────────────────────────────────────────

/**
 * Mirrors UserResponseSerializer output (after caseInterceptor):
 *   full_name            → fullName
 *   must_change_password → mustChangePassword
 *   is_superuser         → isSuperuser
 *   role                 → role (SlugRelatedField returns the name string)
 *   department           → department (StringRelatedField returns the name string)
 */
export interface AdminUser {
  id:                 number;
  fullName:           string;
  email:              string;
  role:               UserRole | null;
  department:         string | null;   // department display name (read)
  mustChangePassword: boolean;
  isSuperuser?:       boolean;
}

/**
 * Payload for POST /api/accounts/users/.
 *
 * FIX: role now matches the backend SlugRelatedField (accepts 'it' |
 * 'department_head' strings).  Previously it was UserRole | null which
 * happened to be the right type, but the component was sending null
 * instead of the selected value — and the old PK-based field would have
 * rejected a string anyway.
 *
 * department is number | null (FK PK).  The form binds optionValue="id"
 * so formDepartment is already a number — the interface was wrong before
 * (string | null).
 */
export interface CreateUserPayload {
  fullName:   string;         // → full_name (caseInterceptor)
  email:      string;
  role:       UserRole | null; // slug accepted by SlugRelatedField
  department: number | null;   // Department PK
}

// ── Employee Types ─────────────────────────────────────────────────────────

/**
 * Mirrors EmployeeResponseSerializer output (after caseInterceptor):
 *   full_name            → fullName
 *   hired_at             → hiredAt
 *   must_change_password → mustChangePassword
 */
export interface AdminEmployee {
  id:                 number;
  fullName:           string;
  email:              string;
  phone:              string;
  department:         string | null;   // department display name (read)
  status:             EmployeeStatus;
  hiredAt:            string | null;   // was hired_at
  mustChangePassword: boolean;
}

export type EmployeeStatus   = 'active' | 'inactive';
export type PerformanceLabel = 'On Target' | 'Pending' | 'At Risk';

/**
 * Payload for POST /api/accounts/employees/.
 *
 * FIX: fullName / hiredAt → caseInterceptor converts to full_name / hired_at.
 *      department → number | null (FK PK, not the name string).
 */
export interface CreateEmployeePayload {
  fullName:   string;           // → full_name (caseInterceptor)
  email:      string;
  phone?:     string;
  department: number | null;    // Department PK (was string | null — wrong type)
  hiredAt?:   string;           // → hired_at (caseInterceptor)
}

// ── Employee Performance Types ────────────────────────────────────────────
//
// These match the output of get_employee_performance() in tasks/selectors.py,
// serialized through EmployeeDirectorySerializer in accounts/serializers.py,
// then converted to camelCase by caseInterceptor.

/**
 * Mirrors EmployeePerformanceSummarySerializer (after caseInterceptor):
 *   total_staff     → totalStaff
 *   avg_performance → avgPerformance
 *   avg_delay_rate  → avgDelayRate
 *   compliance_rate → complianceRate
 *   critical_delays → criticalDelays
 */
export interface EmployeePerformanceSummary {
  readonly totalStaff:      number;
  readonly avgPerformance:  number;  // 0–100 float
  readonly avgDelayRate:    number;  // 0–100 float
  readonly complianceRate:  number;  // 0–100 float
  readonly criticalDelays:  number;
}

/**
 * Mirrors EmployeePerformanceRowSerializer (after caseInterceptor):
 *   full_name         → fullName
 *   dept_name         → deptName
 *   total_sub         → totalSub
 *   completion_rate   → completionRate
 *   delay_rate        → delayRate
 *   performance_score → performanceScore
 *   performance_label → performanceLabel
 */
export interface EmployeePerformanceRow {
  readonly id:               number;
  readonly fullName:         string;
  readonly email:            string;
  readonly status:           EmployeeStatus;
  readonly totalSub:         number;
  readonly completionRate:   number;  // 0–100
  readonly delayRate:        number;  // 0–100
  readonly performanceScore: number;  // 0–100
  readonly deptName:         string | null;
  readonly performanceLabel: PerformanceLabel;
}

export interface EmployeePerformanceResponse {
  readonly summary:   EmployeePerformanceSummary;
  readonly employees: EmployeePerformanceRow[];
}

// ── Pagination ─────────────────────────────────────────────────────────────
// DRF pagination returns { count, next, previous, results } — all lowercase,
// so no case conversion is needed here.

export interface PaginatedResponse<T> {
  count:    number;
  next:     string | null;
  previous: string | null;
  results:  T[];
}