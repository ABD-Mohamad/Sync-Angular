// src/app/features/departments/services/department.service.ts
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseRepository } from '@core/repositories/base.repository';
import { Department, CreateDepartmentPayload } from '../models/department.model';
import { PaginatedResponse } from '@features/main-tasks/models/main-task.model';

@Injectable({ providedIn: 'root' })
export class DepartmentService extends BaseRepository<Department> {
  protected override path = 'accounts/departments';

  override list(): Observable<PaginatedResponse<Department>> {
    return this.http.get<PaginatedResponse<Department>>(`${this.baseUrl}/`);
  }

  createDepartment(payload: CreateDepartmentPayload): Observable<Department> {
    return this.create(payload);
  }

  updateDepartment(id: number, payload: Partial<CreateDepartmentPayload>): Observable<Department> {
    return this.update(id, payload);
  }

  deleteDepartment(id: number): Observable<void> {
    return this.delete(id);
  }
}