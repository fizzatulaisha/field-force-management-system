import { environment } from '../../environments/environment';
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map, concatMap } from 'rxjs';
import { ReportPayload } from './offline-queue.service';



@Injectable({
  providedIn: 'root'
})
export class ReportApiService {
  private readonly apiUrl = `${environment.apiBaseUrl}/reports`;
  constructor(private http: HttpClient) {}

  submitReport(
    payload: ReportPayload,
    requestId: string
  ): Observable<unknown> {
    const headers = new HttpHeaders({
      'Idempotency-Key': requestId
    });

    return this.http.post(this.apiUrl, payload, { headers }).pipe(
      concatMap((reportResult) => this.http.put(
        `${environment.apiBaseUrl}/jobs/${payload.jobId}/status`,
        { newStatus: 'COMPLETED', changedBy: payload.submittedBy }
      ).pipe(map(() => reportResult)))
    );
  }
}