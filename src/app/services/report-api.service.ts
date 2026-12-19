import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ReportPayload } from './offline-queue.service';

@Injectable({
  providedIn: 'root'
})
export class ReportApiService {

  private readonly apiUrl = 'https://localhost:7001/api/reports';

  constructor(private http: HttpClient) {}

  submitReport(
    payload: ReportPayload,
    requestId: string
  ): Observable<any> {

    const headers = new HttpHeaders({
      'Idempotency-Key': requestId
    });

    return this.http.post(
      this.apiUrl,
      payload,
      { headers }
    );
  }
}