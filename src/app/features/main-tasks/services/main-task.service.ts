// src/app/features/main-tasks/services/main-task.service.ts
//
// FIX: Removed all this.signedRequest() calls.
// signedRequest() was removed from BaseRepository in a previous session.
// All write operations now use plain this.http.*() or BaseRepository
// helpers (action(), collectionGet()).  The global signingInterceptor
// handles HMAC signing for the two auth endpoints; all other endpoints
// do not require manual signing.
//
// FIX: assign() payload changed from { assigned_to: id } to
// { assignedTo: id } — caseInterceptor converts → assigned_to for Django.
import { Injectable } from '@angular/core';
import { Observable }  from 'rxjs';
import { HttpParams }  from '@angular/common/http';

import { BaseRepository }        from '@core/repositories/base.repository';
import {
  MainTask,
  CreateMainTaskPayload,
  PaginatedResponse,
  TaskFilters,
} from '../models/main-task.model';

@Injectable({ providedIn: 'root' })
export class MainTaskService extends BaseRepository<MainTask> {

  protected override path = 'tasks/main-tasks';

  // ── Read ─────────────────────────────────────────────────────────────────

  override list(filters?: TaskFilters): Observable<PaginatedResponse<MainTask>> {
    let params = new HttpParams();
    if (filters?.status)   params = params.set('status',   filters.status);
    if (filters?.priority) params = params.set('priority', filters.priority);

    return this.http.get<PaginatedResponse<MainTask>>(
      `${this.baseUrl}/`,
      { params },
    );
  }

  getMyTasks(): Observable<PaginatedResponse<MainTask>> {
    return this.http.get<PaginatedResponse<MainTask>>(`${this.baseUrl}/my-tasks/`);
  }

  // ── Write ─────────────────────────────────────────────────────────────────

  createTask(payload: CreateMainTaskPayload): Observable<MainTask> {
    // Plain POST — signing not required for task endpoints.
    // caseInterceptor converts camelCase payload → snake_case for Django.
    return this.http.post<MainTask>(`${this.baseUrl}/`, payload);
  }

  updateTask(id: number, payload: Partial<CreateMainTaskPayload>): Observable<MainTask> {
    return this.http.patch<MainTask>(`${this.baseUrl}/${id}/`, payload);
  }

  /**
   * Assigns the task to a Department Head.
   * PATCH /api/tasks/main-tasks/{id}/assign/
   *
   * FIX: payload was { assigned_to: id } (snake_case) — the caseInterceptor
   * converts camelCase → snake_case for outgoing requests, so the payload
   * must be camelCase: { assignedTo: id } → Django receives { assigned_to: id }.
   */
  assign(id: number, assignedToId: number): Observable<MainTask> {
    return this.http.patch<MainTask>(
      `${this.baseUrl}/${id}/assign/`,
      { assignedTo: assignedToId },  // FIX: was { assigned_to: assignedToId }
    );
  }

  /**
   * Advances the task through the state machine.
   * PATCH /api/tasks/main-tasks/{id}/status/
   */
  updateStatus(id: number, newStatus: string): Observable<MainTask> {
    return this.http.patch<MainTask>(
      `${this.baseUrl}/${id}/status/`,
      { status: newStatus },
    );
  }

  deleteTask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/`);
  }
}