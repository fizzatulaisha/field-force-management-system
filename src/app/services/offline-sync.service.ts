import { Injectable } from '@angular/core';
import { OfflineQueueService } from './offline-queue.service';
import { ReportApiService } from './report-api.service';

@Injectable({
  providedIn: 'root'
})
export class OfflineSyncService {

  private isSyncing = false;

  constructor(
    private offlineQueue: OfflineQueueService,
    private reportApi: ReportApiService
  ) {
    window.addEventListener('online', () => {
      this.syncPendingReports();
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

        try {
          await this.reportApi.submitReport(
            report.payload,
            report.requestId
          ).toPromise();

          await this.offlineQueue.removeRequest(
            report.requestId
          );

          console.log(
            'Pending report synced:',
            report.requestId
          );

        } catch (error) {
          console.error(
            'Report sync failed:',
            report.requestId,
            error
          );
        }
      }

    } catch (error) {
      console.error('Offline queue error:', error);

    } finally {
      this.isSyncing = false;
    }
  }
}