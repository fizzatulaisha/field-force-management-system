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
    return this.http.post<LoginResponse>(`${this.baseUrl}/auth/login`, payload);
  }

  getJobs(role?: string, userId?: number | string): Observable<unknown> {
    const normalizedRole = (role ?? '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_');

    const staffId = String(userId ?? '').trim();

    if (
      normalizedRole === 'FIELD_STAFF' ||
      normalizedRole === 'STAFF' ||
      normalizedRole === 'FIELDSTAFF'
    ) {
      if (!staffId) {
        throw new Error('Missing userId for FIELD_STAFF jobs request.');
      }
      return this.http.get(`${this.baseUrl}/jobs/staff/${encodeURIComponent(staffId)}`);
    }

    if (normalizedRole === 'PLANNER') {
      return this.http.get(`${this.baseUrl}/jobs/planner`);
    }

    if (normalizedRole === 'ADMIN' || normalizedRole === 'ADMINISTRATOR') {
      return this.http.get(`${this.baseUrl}/jobs`);
    }

    throw new Error(`Unsupported or missing role for getJobs: ${role || '(empty)'}`);
  }

  getPlannerJobs(startDate: string, endDate: string): Observable<unknown> {
    const params = new HttpParams()
      .set('startDate', startDate)
      .set('endDate', endDate);
    return this.http.get(`${this.baseUrl}/jobs/planner`, { params });
  }

  assignJob(jobId: number | string, staffId: number | string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/jobs/${jobId}/assign`, { staffId });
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

  getLatestLocation(userId: number | string): Observable<LocationPingResponse> {
    return this.http.get<LocationPingResponse>(
      `${this.baseUrl}/location/${encodeURIComponent(String(userId))}/latest`
    );
  }

  submitReport(payload: ReportPayload, requestId: string): Observable<unknown> {
    const headers = new HttpHeaders({
      'Idempotency-Key': requestId
    });
    return this.http.post(`${this.baseUrl}/reports`, payload, { headers });
  }
}