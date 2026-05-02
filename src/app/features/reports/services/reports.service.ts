// src/app/features/reports/services/reports.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '@env/environment';
import { ReportStats } from '../models/report-stats.model';

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/tasks/main-tasks/stats/`;

  getStats(): Observable<ReportStats> {
    return this.http.get<ReportStats>(this.url);
  }
}
