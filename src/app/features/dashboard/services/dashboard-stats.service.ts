// src/app/features/dashboard/services/dashboard-stats.service.ts
//
// HTTP service for the two read-only analytics endpoints.
//
// FIX: ManagerDashboard and TaskStats now import from the corrected
// dh-dashboard.model.ts which uses camelCase fields matching the
// caseInterceptor output.
import { Injectable, inject } from '@angular/core';
import { HttpClient }         from '@angular/common/http';
import { Observable }         from 'rxjs';
import { environment }        from '@env/environment';
import { ManagerDashboard, TaskStats } from '../models/dh-dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardStatsService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/tasks/main-tasks`;

  /**
   * GET /api/tasks/main-tasks/dashboard/
   * Requires IsManager permission (IT role or superuser).
   *
   * Returns pre-aggregated data from get_manager_dashboard() selector:
   *   kpi.totalActiveTasks, kpi.overallProgress, kpi.deptEfficiency,
   *   kpi.criticalDelays, latestTasks[], performanceScorecard,
   *   warningList[], topPerformers[]
   *
   * All keys arrive as camelCase (caseInterceptor applied).
   */
  getManagerDashboard(): Observable<ManagerDashboard> {
    return this.http.get<ManagerDashboard>(`${this.base}/dashboard/`);
  }

  /**
   * GET /api/tasks/main-tasks/stats/
   * Requires IsAuthenticated.
   *
   * Returns TaskStats — kpi, monthlyTrend, criticalTasks, milestones.
   * Used by the Reports page.
   */
  getTaskStats(): Observable<TaskStats> {
    return this.http.get<TaskStats>(`${this.base}/stats/`);
  }
}