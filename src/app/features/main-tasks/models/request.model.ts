// src/app/features/main-tasks/models/request.model.ts


import { PaginatedResponse } from './main-task.model';

export type RequestType   = 'extension' | 'exemption';
export type RequestStatus = 'pending'   | 'approved'  | 'rejected';

export interface RequestSubTaskRef {
  readonly id:       number;
  readonly title:    string;
  readonly mainTask: number;
}

export interface RequestEmployee {
  readonly id:       number;
  readonly fullName: string;
  readonly email:    string;
}

export interface RequestReviewer {
  readonly id:       number;
  readonly fullName: string;
}

export interface TaskRequest {
  readonly id:              number;
  readonly requestType:     RequestType;
  readonly status:          RequestStatus;
  readonly subtask:         RequestSubTaskRef;
  readonly employee:        RequestEmployee;
  readonly reviewedBy:      RequestReviewer | null;
  readonly extensionDays:   number | null;
  readonly reason:          string;
  readonly rejectionReason: string;
  readonly submittedAt:     string;
  readonly reviewedAt:      string | null;
}

export type PaginatedRequests = PaginatedResponse<TaskRequest>;

// ── Employee creates a request ────────────────────────────────────────────
/** POST /api/tasks/requests/ — caseInterceptor: requestType→request_type, extensionDays→extension_days */
export interface CreateRequestPayload {
  subtask:        number;
  requestType:    RequestType;
  reason:         string;
  extensionDays?: number;
}

// ── DH reviews a request ─────────────────────────────────────────────────
/** PATCH /api/tasks/requests/{id}/review/ — caseInterceptor: rejectionReason→rejection_reason */
export interface ReviewRequestPayload {
  status:            'approved' | 'rejected';
  rejectionReason?:  string;
}

// ── Display helpers ───────────────────────────────────────────────────────
export const REQUEST_TYPE_LABELS: Record<RequestType, string> = {
  extension: 'Extension Request',
  exemption: 'Exemption Request',
} as const;

export const REQUEST_TYPE_LABELS_AR: Record<RequestType, string> = {
  extension: 'طلب تمديد',
  exemption: 'طلب استثناء',
} as const;

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  pending:  'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
} as const;

export const REQUEST_STATUS_LABELS_AR: Record<RequestStatus, string> = {
  pending:  'معلق',
  approved: 'مُعتمد',
  rejected: 'مرفوض',
} as const;