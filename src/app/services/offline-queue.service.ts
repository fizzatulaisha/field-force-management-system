import { Injectable } from '@angular/core';

export interface ReportPayload {
  jobId: number;
  submittedBy: number;
  notes: string;
  photoUrl: string;
  signatureUrl: string;
}

export interface PendingReport {
  requestId: string;
  payload: ReportPayload;
  createdAt: number;
}

@Injectable({
  providedIn: 'root'
})
export class OfflineQueueService {

  private readonly dbName = 'FieldFlowOfflineDB';
  private readonly storeName = 'pendingReports';
  private readonly dbVersion = 1;

  private openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {

      const request = indexedDB.open(
        this.dbName,
        this.dbVersion
      );

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, {
            keyPath: 'requestId'
          });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error);
      };

    });
  }

  async saveRequest(report: PendingReport): Promise<void> {
    const db = await this.openDatabase();

    return new Promise((resolve, reject) => {

      const transaction = db.transaction(
        this.storeName,
        'readwrite'
      );

      const store = transaction.objectStore(this.storeName);

      store.put(report);

      transaction.oncomplete = () => {
        db.close();
        resolve();
      };

      transaction.onerror = () => {
        db.close();
        reject(transaction.error);
      };

      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };

    });
  }

  async getPendingRequests(): Promise<PendingReport[]> {
    const db = await this.openDatabase();

    return new Promise((resolve, reject) => {

      const transaction = db.transaction(
        this.storeName,
        'readonly'
      );

      const store = transaction.objectStore(this.storeName);
      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result as PendingReport[]);
      };

      request.onerror = () => {
        reject(request.error);
      };

      transaction.oncomplete = () => {
        db.close();
      };

      transaction.onerror = () => {
        db.close();
        reject(transaction.error);
      };

    });
  }

  async removeRequest(requestId: string): Promise<void> {
    const db = await this.openDatabase();

    return new Promise((resolve, reject) => {

      const transaction = db.transaction(
        this.storeName,
        'readwrite'
      );

      const store = transaction.objectStore(this.storeName);

      store.delete(requestId);

      transaction.oncomplete = () => {
        db.close();
        resolve();
      };

      transaction.onerror = () => {
        db.close();
        reject(transaction.error);
      };

    });
  }

}