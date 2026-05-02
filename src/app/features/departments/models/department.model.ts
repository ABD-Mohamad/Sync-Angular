// src/app/features/departments/models/department.model.ts
//
// FIX: snake_case response fields renamed to camelCase.
// Django's DepartmentSerializer returns:
//   head_name      → headName       (caseInterceptor)
//   employee_count → employeeCount  (caseInterceptor)
//   task_count     → taskCount      (caseInterceptor)
//
// All these resolved to `undefined` before this fix.

export interface Department {
  id:            number;
  name:          string;
  head:          number | null;   // FK → User.id (unchanged — lowercase)
  headName:      string | null;   // was head_name
  employeeCount?: number;         // was employee_count
  taskCount?:     number;         // was task_count
}

/**
 * Payload for creating/updating a department.
 * caseInterceptor will convert outgoing camelCase to snake_case:
 *   head → head (already lowercase, no change needed)
 * The `name` field is also unchanged.
 */
export interface CreateDepartmentPayload {
  name: string;
  head: number | null;
}