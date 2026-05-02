// src/app/features/main-tasks/services/subtask.service.ts
//
// FIX: ALL write methods called this.signedRequest() which was removed
// from BaseRepository → NameError on every subtask create/update/assign/
// delete/status-change operation.
//
// Every write method is now plain this.http.*().
// caseInterceptor handles camelCase → snake_case conversion for Django.
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpParams } from '@angular/common/http';
import { environment } from '@env/environment';

import { BaseRepository } from '@core/repositories/base.repository';
import {
  SubTask,
  SubTaskStatus,
  PaginatedSubTasks,
  CreateSubTaskPayload,
  AssignSubTaskPayload,
  UpdateSubTaskStatusPayload,
} from '../models/subtask.model';
import { PaginatedResponse } from '../models/main-task.model';

@Injectable({ providedIn: 'root' })
export class SubTaskService extends BaseRepository<SubTask> {

  protected override path = 'tasks/main-tasks';

  private subtaskBase(mainTaskId: number): string {
    return `${environment.apiUrl}/${this.path}/${mainTaskId}/subtasks`;
  }

  // ── Read ─────────────────────────────────────────────────────────────────

  listSubTasks(
    mainTaskId: number,
    statusFilter?: SubTaskStatus,
  ): Observable<PaginatedSubTasks> {
    let params = new HttpParams();
    if (statusFilter) params = params.set('status', statusFilter);
    return this.http.get<PaginatedSubTasks>(
      `${this.subtaskBase(mainTaskId)}/`,
      { params },
    );
  }

  getSubTask(mainTaskId: number, subtaskId: number): Observable<SubTask> {
    return this.http.get<SubTask>(
      `${this.subtaskBase(mainTaskId)}/${subtaskId}/`,
    );
  }

  getMySubTasks(): Observable<PaginatedResponse<SubTask>> {
    return this.http.get<PaginatedResponse<SubTask>>(
      `${environment.apiUrl}/tasks/subtasks/my-subtasks/`,
    );
  }

  // ── Write ─────────────────────────────────────────────────────────────────
  // All plain http.* — signing removed (not required for task endpoints).
  // caseInterceptor converts camelCase payload → snake_case for Django.

  /**
   * POST /api/tasks/main-tasks/{mainTaskId}/subtasks/
   * FIX: was this.signedRequest('POST', ...)
   * CreateSubTaskPayload now has estimatedHours/dueDate (camelCase).
   */
  createSubTask(
    mainTaskId: number,
    payload: CreateSubTaskPayload,
  ): Observable<SubTask> {
    return this.http.post<SubTask>(
      `${this.subtaskBase(mainTaskId)}/`,
      payload,
    );
  }

  /**
   * PATCH /api/tasks/main-tasks/{mainTaskId}/subtasks/{subtaskId}/
   * FIX: was this.signedRequest('PATCH', ...)
   */
  updateSubTask(
    mainTaskId: number,
    subtaskId: number,
    payload: Partial<CreateSubTaskPayload>,
  ): Observable<SubTask> {
    return this.http.patch<SubTask>(
      `${this.subtaskBase(mainTaskId)}/${subtaskId}/`,
      payload,
    );
  }

  /**
   * PATCH /api/tasks/main-tasks/{mainTaskId}/subtasks/{subtaskId}/assign/
   * FIX: was this.signedRequest('PATCH', ...)
   * AssignSubTaskPayload now has assignedTo (camelCase) →
   * caseInterceptor converts → assigned_to for Django.
   */
  assignSubTask(
    mainTaskId: number,
    subtaskId: number,
    payload: AssignSubTaskPayload,
  ): Observable<SubTask> {
    return this.http.patch<SubTask>(
      `${this.subtaskBase(mainTaskId)}/${subtaskId}/assign/`,
      payload,
    );
  }

  /**
   * PATCH /api/tasks/main-tasks/{mainTaskId}/subtasks/{subtaskId}/status/
   * FIX: was this.signedRequest('PATCH', ...)
   */
  updateSubTaskStatus(
    mainTaskId: number,
    subtaskId: number,
    payload: UpdateSubTaskStatusPayload,
  ): Observable<SubTask> {
    return this.http.patch<SubTask>(
      `${this.subtaskBase(mainTaskId)}/${subtaskId}/status/`,
      payload,
    );
  }

  /**
   * DELETE /api/tasks/main-tasks/{mainTaskId}/subtasks/{subtaskId}/
   * FIX: was this.signedRequest('DELETE', ..., {})
   */
  deleteSubTask(mainTaskId: number, subtaskId: number): Observable<void> {
    return this.http.delete<void>(
      `${this.subtaskBase(mainTaskId)}/${subtaskId}/`,
    );
  }
}