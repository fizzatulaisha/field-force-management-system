import { environment } from '../../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ReportPayload } from './offline-queue.service';



@Injectable({
  providedIn: 'root'
})
export class ReportApiService {
  private readonly apiUrl = `${environment.apiBaseUrl}/reports`;
  constructor(private http: HttpClient) {}

  getReports(jobId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/job/${jobId}`);
  }

  submitReport(
    payload: ReportPayload,
    requestId: string
  ): Observable<unknown> {
    const headers = new HttpHeaders({
      'Idempotency-Key': requestId
    });

    return this.http.post(this.apiUrl, payload, { headers });
  }
}