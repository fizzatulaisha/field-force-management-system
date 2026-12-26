import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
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
    const normalizedRole = (role ?? '').trim().toUpperCase();

    if (normalizedRole === 'FIELD_STAFF' || normalizedRole === 'STAFF') {
      const staffId = userId ?? '';
      return this.http.get(`${this.baseUrl}/jobs/staff/${staffId}`);
    }

    if (normalizedRole === 'PLANNER') {
      return this.http.get(`${this.baseUrl}/jobs/planner`);
    }

    // Fallback for Admin or unknown roles
    return this.http.get(`${this.baseUrl}/jobs`);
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

  submitReport(payload: ReportPayload, requestId: string): Observable<unknown> {
    const headers = new HttpHeaders({
      'Idempotency-Key': requestId
    });
    return this.http.post(`${this.baseUrl}/reports`, payload, { headers });
  }
}