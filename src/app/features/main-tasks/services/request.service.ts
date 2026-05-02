// src/app/features/main-tasks/services/request.service.ts

import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpParams } from '@angular/common/http';
import { BaseRepository } from '@core/repositories/base.repository';
import {
  TaskRequest, PaginatedRequests, ReviewRequestPayload,
  CreateRequestPayload, RequestType, RequestStatus,
} from '../models/request.model';

export interface RequestFilters {
  status?:      RequestStatus;
  requestType?: RequestType;
  subtask?:     number;
}

@Injectable({ providedIn: 'root' })
export class RequestService extends BaseRepository<TaskRequest> {
  protected override path = 'tasks/requests';

  listRequests(filters?: RequestFilters): Observable<PaginatedRequests> {
    let params = new HttpParams();
    if (filters?.status)      params = params.set('status',       filters.status);
    if (filters?.requestType) params = params.set('request_type', filters.requestType);
    if (filters?.subtask)     params = params.set('subtask',      String(filters.subtask));
    return this.http.get<PaginatedRequests>(`${this.baseUrl}/`, { params });
  }

  getRequest(id: number): Observable<TaskRequest> {
    return this.http.get<TaskRequest>(`${this.baseUrl}/${id}/`);
  }

  /** GET /api/tasks/requests/pending/ — DH: pending requests for their subtasks */
  getPendingRequests(): Observable<PaginatedRequests> {
    return this.http.get<PaginatedRequests>(`${this.baseUrl}/pending/`);
  }

  /** GET /api/tasks/requests/my-requests/ — Employee: their own requests */
  getMyRequests(): Observable<PaginatedRequests> {
    return this.http.get<PaginatedRequests>(`${this.baseUrl}/my-requests/`);
  }

  /**
   * POST /api/tasks/requests/
   * Employee creates an extension or exemption request.
   * caseInterceptor converts: requestType→request_type, extensionDays→extension_days
   */
  createRequest(payload: CreateRequestPayload): Observable<TaskRequest> {
    return this.http.post<TaskRequest>(`${this.baseUrl}/`, payload);
  }

  /**
   * PATCH /api/tasks/requests/{id}/review/
   * DH approves or rejects.
   * caseInterceptor converts: rejectionReason→rejection_reason
   */
  reviewRequest(id: number, payload: ReviewRequestPayload): Observable<TaskRequest> {
    return this.http.patch<TaskRequest>(`${this.baseUrl}/${id}/review/`, payload);
  }
}