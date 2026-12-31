
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ReportPayload } from './offline-queue.service';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  userId: number;
  fullName: string;
  email: string;
  role: string;
}

export interface LocationPingRequest {
  userId: number;
  latitude: number;
  longitude: number;
  recordedAt: string;
}

export interface LocationPingResponse {
  pingId: number;
  userId: number;
  latitude: number;
  longitude: number;
  recordedAt: string;
  receivedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(
      `${this.baseUrl}/auth/login`,
      payload
    );
  }

  save(path: string, body: object, id?: string | null): Observable<unknown> {
    return id
      ? this.http.put(`${this.baseUrl}/${path}/${id}`, body)
      : this.http.post(`${this.baseUrl}/${path}`, body);
  }

  deactivate(path: string, id: string): Observable<unknown> {
    return this.http.patch(
      `${this.baseUrl}/${path}/${id}/deactivate`,
      {}
    );
  }

  changeStatus(
    jobId: number,
    newStatus: string,
    changedBy: number,
    reason?: string
  ): Observable<unknown> {
    return this.http.put(`${this.baseUrl}/jobs/${jobId}/status`, {
      newStatus,
      changedBy,
      reason
    });
  }

  getDutyState(): Observable<{ userId: number; onDuty: boolean }> {
    return this.http.get<{ userId: number; onDuty: boolean }>(
      `${this.baseUrl}/location/duty`
    );
  }

  setDuty(onDuty: boolean): Observable<unknown> {
    return this.http.put(
      `${this.baseUrl}/location/duty`,
      { onDuty }
    );
  }

  getJobs(
    role?: string,
    userId?: number | string,
    options?: { date?: string; startDate?: string; endDate?: string }
  ): Observable<unknown> {
    const normalizedRole = (role ?? '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_');

    if (
      normalizedRole === 'FIELD_STAFF' ||
      normalizedRole === 'STAFF' ||
      normalizedRole === 'FIELDSTAFF'
    ) {
      const staffId = userId ?? '';

      if (!staffId) {
        throw new Error('Missing userId for FIELD_STAFF jobs request.');
      }

      const date = options?.date || new Date().toISOString().slice(0, 10);
      const params = new HttpParams().set('date', date);

      return this.http.get(
        `${this.baseUrl}/jobs/staff/${staffId}`,
        { params }
      );
    }

    if (normalizedRole === 'PLANNER') {
      const startDate =
        options?.startDate || new Date().toISOString().slice(0, 10);
      const endDate = options?.endDate || startDate;

      return this.getPlannerJobs(startDate, endDate);
    }

    if (
      normalizedRole === 'ADMIN' ||
      normalizedRole === 'ADMINISTRATOR'
    ) {
      return this.http.get(`${this.baseUrl}/jobs`);
    }

    throw new Error(
      `Unsupported or missing role for getJobs: ${role || '(empty)'}`
    );
  }

getCompletedTodayCount(staffId: number | string): Observable<any> {
  return this.http.get<any>(
    `${this.baseUrl}/jobs/staff/${staffId}/completed-today`
  );
}

  getPlannerJobs(startDate: string, endDate: string): Observable<unknown> {
    let effectiveEndDate = endDate;

    if (startDate && (!effectiveEndDate || effectiveEndDate <= startDate)) {
      const next = new Date(startDate + 'T00:00:00Z');
      next.setUTCDate(next.getUTCDate() + 1);
      effectiveEndDate = next.toISOString().slice(0, 10);
    }

    const params = new HttpParams()
      .set('startDate', startDate)
      .set('endDate', effectiveEndDate);

    return this.http.get(
      `${this.baseUrl}/jobs/planner`,
      { params }
    );
  }

  assignJob(
    jobId: number | string,
    staffId: number | string,
    changedBy: number | string
  ): Observable<unknown> {
    return this.http.put(
      `${this.baseUrl}/jobs/${encodeURIComponent(String(jobId))}/assign`,
      {
        staffId: Number(staffId),
        changedBy: Number(changedBy)
      },
      {
        responseType: 'text'
      }
    );
  }

  createJob(payload: Record<string, unknown>): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/jobs`, payload);
  }
    updateJob(
    jobId: number,
    payload: Record<string, unknown>
  ): Observable<unknown> {
    return this.http.put(
      `${this.baseUrl}/jobs/${jobId}`,
      payload
    );
  }

  getCustomers(): Observable<unknown> {
    return this.http.get(`${this.baseUrl}/customers`);
  }

  getSites(): Observable<unknown> {
    return this.http.get(`${this.baseUrl}/sites`);
  }

  getUsers(): Observable<unknown> {
    return this.http.get(`${this.baseUrl}/users`);
  }

  submitLocation(payload: LocationPingRequest): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/location`, payload);
  }

  getLatestLocation(
    userId: number | string
  ): Observable<LocationPingResponse> {
    return this.http.get<LocationPingResponse>(
      `${this.baseUrl}/location/${encodeURIComponent(String(userId))}/latest`
    );
  }

  submitReport(
    payload: ReportPayload,
    requestId: string
  ): Observable<unknown> {
    const headers = new HttpHeaders({
      'Idempotency-Key': requestId
    });

    return this.http.post(
      `${this.baseUrl}/reports`,
      payload,
      { headers }
    );
  }
}
