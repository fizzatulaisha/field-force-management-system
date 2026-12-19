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
  role?: string;
  userId?: number;
  name?: string;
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

  getDashboardStats(): Observable<unknown> {
    return this.http.get(`${this.baseUrl}/dashboard/stats`);
  }

  getJobs(): Observable<unknown> {
    return this.http.get(`${this.baseUrl}/jobs`);
  }

  assignJob(jobId: number | string, staffId: number | string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/jobs/${jobId}/assign`, { staffId });
  }

  updateJobStatus(jobId: number | string, status: string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/jobs/${jobId}/status`, { status });
  }

  getCustomers(): Observable<unknown> {
    return this.http.get(`${this.baseUrl}/customers`);
  }

  getSites(): Observable<unknown> {
    return this.http.get(`${this.baseUrl}/sites`);
  }

  getStaff(): Observable<unknown> {
    return this.http.get(`${this.baseUrl}/staff`);
  }

  submitReport(payload: ReportPayload, requestId: string): Observable<unknown> {
    const headers = new HttpHeaders({
      'Idempotency-Key': requestId
    });

    return this.http.post(`${this.baseUrl}/reports`, payload, { headers });
  }
}