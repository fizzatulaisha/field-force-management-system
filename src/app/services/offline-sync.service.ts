import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { OfflineQueueService } from './offline-queue.service';
import { ReportApiService } from './report-api.service';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class OfflineSyncService {

  private isSyncing = false;
  private readonly maxRetries = 3;
  private readonly baseRetryDelayMs = 1000;
  private readonly failureCounts = new Map<string, number>();

  constructor(
    private offlineQueue: OfflineQueueService,
    private reportApi: ReportApiService,
    private api: ApiService
  ) {
    window.addEventListener('online', () => {
      void this.syncPendingReports();
    });
  }

  async syncPendingReports(): Promise<void> {

    if (!navigator.onLine || this.isSyncing) {
      return;
    }

    this.isSyncing = true;

    try {
      const pendingReports =
        await this.offlineQueue.getPendingRequests();

      for (const report of pendingReports) {

        if (!navigator.onLine) {
          break;
        }

        const previousAttempts = this.failureCounts.get(report.requestId) ?? 0;
        if (previousAttempts >= this.maxRetries) {
          console.warn(
            'Skipping report after max retries:',
            report.requestId
          );
          continue;
        }

        try {
          await firstValueFrom(
            this.reportApi.submitReport(
              report.payload,
              report.requestId
            )
          );

          await firstValueFrom(
            this.api.changeStatus(
              report.payload.jobId,
              'COMPLETED',
              report.payload.submittedBy
            )
          ).catch((e: HttpErrorResponse) => {
            if (e.status !== 409) throw e;
          });

          await this.offlineQueue.removeRequest(report.requestId);
          this.failureCounts.delete(report.requestId);

          console.log('Pending report synced:', report.requestId);

        } catch (error) {
          const attempts = previousAttempts + 1;
          this.failureCounts.set(report.requestId, attempts);

          console.error(
            'Report sync failed:',
            report.requestId,
            `attempt ${attempts}/${this.maxRetries}`,
            error
          );

          // 4xx (except 408/429) are usually bad payloads/auth errors; don't backoff-loop them
          if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500) {
            if (error.status !== 408 && error.status !== 429) {
              this.failureCounts.set(report.requestId, this.maxRetries);
              continue;
            }
          }

          if (attempts < this.maxRetries && navigator.onLine) {
            const delayMs = this.baseRetryDelayMs * Math.pow(2, attempts - 1);
            await this.delay(delayMs);
          }
        }
      }

    } catch (error) {
      console.error('Offline queue error:', error);

    } finally {
      this.isSyncing = false;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}