import {
  Component,
  ElementRef,
  ViewChild,
  Output,
  EventEmitter,
  OnInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../services/api.service';
import { ReportApiService } from '../services/report-api.service';
import {
  OfflineQueueService,
  ReportPayload
} from '../services/offline-queue.service';
import { OfflineSyncService } from '../services/offline-sync.service';
import { RequestIdService } from '../services/request-id.service';

interface FieldJob {
  id: string;
  title: string;
  customer: string;
  address: string;
  contact: string;
  phone: string;
  description: string;
  date: string;
  time: string;
  priority: string;
  status: 'Assigned' | 'Started' | 'Completed' | 'Failed';
  failureReason?: string;
}

@Component({
  selector: 'app-field-app',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './field-app.html',
  styleUrl: './field-app.css'
})
export class FieldApp implements OnInit, OnDestroy {
  @Output() logout = new EventEmitter<void>();

  @ViewChild('signatureCanvas')
  signatureCanvas!: ElementRef<HTMLCanvasElement>;

  staffName = 'Field Staff';
  staffRole = 'Field Technician';

  isOnDuty = false;
  state: 'loading' | 'ready' | 'empty' | 'error' = 'loading';
  loadError = '';
  pendingQueueCount = 0;
  lastLocationPing: string | null = null;

  jobs: FieldJob[] = [];

  selectedJob: FieldJob | null = null;

  showJobDetails = false;
  showFailureModal = false;
  showReportModal = false;

  failureReason = '';
  reportNotes = '';

  reportErrors = {
    notes: '',
    photos: '',
    signature: ''
  };

  selectedPhotos: File[] = [];
  signatureDrawn = false;

  isDrawing = false;
  lastX = 0;
  lastY = 0;

  isSubmittingReport = false;
  isSyncingQueue = false;

  successMessage = '';
  errorMessage = '';

  private locationTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private apiService: ApiService,
    private reportApi: ReportApiService,
    private offlineQueue: OfflineQueueService,
    private offlineSync: OfflineSyncService,
    private requestIdService: RequestIdService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadSessionProfile();
    this.loadAssignedJobs();
    void this.refreshQueueCount();
  }

  ngOnDestroy(): void {
    this.stopLocationPing();
  }

  private loadSessionProfile(): void {
    try {
      const saved = JSON.parse(localStorage.getItem('fieldflow_session') || 'null');
      if (saved) {
        this.staffName = String(saved.fullName || saved.email || 'Field Staff');
        this.staffRole = String(saved.role || 'Field Technician');
      }
    } catch {
      // Ignore malformed session
    }
  }

  loadAssignedJobs(): void {
    this.state = 'loading';
    this.loadError = '';

    let role = '';
    let userId;
    try {
      const saved = JSON.parse(localStorage.getItem('fieldflow_session') || 'null');
      role = String(saved?.role ?? localStorage.getItem('role') ?? '').trim();
      userId = saved?.userId ?? saved?.id ?? localStorage.getItem('userId') ?? undefined;
    } catch {
      role = String(localStorage.getItem('role') ?? '').trim();
      userId = localStorage.getItem('userId') ?? undefined;
    }

    this.apiService.getJobs(role, userId, { date: new Date().toISOString().slice(0, 10) }).subscribe({
      next: (res) => {
        const list = Array.isArray(res)
          ? res
          : Array.isArray((res as any)?.items)
          ? (res as any).items
          : Array.isArray((res as any)?.data)
          ? (res as any).data
          : [];

        this.jobs = list.map((raw: any, idx: number) => {
          const statusVal = String(raw?.status || 'ASSIGNED').toUpperCase();
          const normalizedStatus: FieldJob['status'] =
            statusVal === 'STARTED' ? 'Started' :
            statusVal === 'COMPLETED' ? 'Completed' :
            statusVal === 'FAILED' ? 'Failed' : 'Assigned';

          return {
            id: String(raw?.jobId ?? raw?.id ?? idx + 1),
            title: String(raw?.title || 'Untitled job'),
            customer: String(raw?.customerName ?? raw?.customer?.name ?? raw?.customer ?? '—'),
            address: String(raw?.siteAddress ?? raw?.site?.address ?? raw?.address ?? '—'),
            contact: String(raw?.contactName ?? '—'),
            phone: String(raw?.contactPhone ?? '—'),
            description: String(raw?.description ?? 'Assigned field task.'),
            date: String(raw?.scheduledStart ?? raw?.date ?? 'Today'),
            time: raw?.scheduledStart ? new Date(raw.scheduledStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : String(raw?.timeSlot ?? raw?.time ?? '—'),
            priority: String(raw?.priority ?? 'Normal'),
            status: normalizedStatus
          };
        });

        this.state = this.jobs.length > 0 ? 'ready' : 'empty';
        this.cdr.detectChanges();
      },
      error: () => {
        this.jobs = [];
        this.state = 'error';
        this.loadError = 'Unable to load assigned jobs from backend.';
        this.cdr.detectChanges();
      }
    });
  }

  async refreshQueueCount(): Promise<void> {
    try {
      const pending = await this.offlineQueue.getPendingRequests();
      this.pendingQueueCount = Array.isArray(pending) ? pending.length : 0;
      this.cdr.detectChanges();
    } catch {
      this.pendingQueueCount = 0;
    }
  }

  async syncOfflineQueue(): Promise<void> {
    if (this.isSyncingQueue) return;
    this.isSyncingQueue = true;
    try {
      await this.offlineSync.syncPendingReports();
      await this.refreshQueueCount();
      this.showSuccess('Offline queue sync completed.');
    } finally {
      this.isSyncingQueue = false;
      this.cdr.detectChanges();
    }
  }

  private startLocationPing(): void {
    this.stopLocationPing();
    this.recordLocationPing();
    this.locationTimer = setInterval(() => {
      if (this.isOnDuty) {
        this.recordLocationPing();
      }
    }, 30000);
  }

  private stopLocationPing(): void {
    if (this.locationTimer) {
      clearInterval(this.locationTimer);
      this.locationTimer = null;
    }
  }

  private recordLocationPing(): void {
    if (!this.isOnDuty) return;
    if (!navigator.geolocation) {
      this.showError('Location services are not supported by this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!this.isOnDuty) return;
        this.apiService.submitLocation({
          userId: this.resolveSubmittedBy(),
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          recordedAt: new Date(position.timestamp).toISOString()
        }).subscribe({
          next: () => {
            this.lastLocationPing = new Date().toLocaleTimeString();
            this.cdr.detectChanges();
          },
          error: () => this.showError('Unable to send your location. Confirm that you are on duty.')
        });
      },
      () => this.showError('Location permission is required while on duty.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 }
    );
  }

  logoutUser(): void {
    this.stopLocationPing();
    this.logout.emit();
  }

  get completedCount(): number {
    return this.jobs.filter(job => job.status === 'Completed').length;
  }

  get remainingCount(): number {
    return this.jobs.filter(
      job => job.status === 'Assigned' || job.status === 'Started'
    ).length;
  }

  get currentJob(): FieldJob | null {
    return this.jobs.find(job => job.status === 'Started') || null;
  }

  getStatusClass(status: string): string {
    return status.toLowerCase().replace(/\s+/g, '-');
  }

  openJobDetails(job: FieldJob) {
    this.selectedJob = job;
    this.showJobDetails = true;
    this.clearMessages();
  }

  closeJobDetails() {
    this.showJobDetails = false;
    this.selectedJob = null;
  }

  startJob(job: FieldJob) {
    if (!this.isOnDuty) {
      this.showError('Please go on duty before starting a job.');
      return;
    }

    if (this.currentJob) {
      this.showError('Complete your current job before starting another.');
      return;
    }

    if (job.status !== 'Assigned') {
      this.showError('This job cannot be started.');
      return;
    }

    const jobId = this.parseNumericJobId(job.id);
    const changedBy = this.resolveSubmittedBy();
    this.apiService.changeJobStatus(jobId, 'STARTED', changedBy).subscribe({
      next: () => {
        job.status = 'Started';
        this.showSuccess('Job started successfully.');
        this.closeJobDetails();
      },
      error: (error) => this.showError(error?.error?.message || 'Unable to start this job. Please refresh and try again.')
    });
  }

  completeJob(job: FieldJob) {
    if (job.status !== 'Started') {
      this.showError('Only a started job can be completed.');
      return;
    }

    this.openReport(job);
  }

  openFailureModal(job: FieldJob) {
    if (job.status !== 'Started') {
      this.showError('Only a started job can be marked as failed.');
      return;
    }

    this.selectedJob = job;
    this.failureReason = '';
    this.showFailureModal = true;
    this.clearMessages();
  }

  closeFailureModal() {
    this.showFailureModal = false;
    this.failureReason = '';
    this.selectedJob = null;
  }

  submitFailure() {
    if (!this.selectedJob || this.selectedJob.status !== 'Started') {
      return;
    }

    if (!this.failureReason.trim()) {
      this.showError('Please provide a reason for failure.');
      return;
    }

    const job = this.selectedJob;
    this.apiService.changeJobStatus(
      this.parseNumericJobId(job.id), 'FAILED', this.resolveSubmittedBy(), this.failureReason.trim()
    ).subscribe({
      next: () => {
        job.status = 'Failed';
        job.failureReason = this.failureReason.trim();
        this.closeFailureModal();
        this.showSuccess('Job marked as failed.');
      },
      error: (error) => this.showError(error?.error?.message || 'Unable to mark this job as failed.')
    });
  }

  openReport(job: FieldJob) {
    this.selectedJob = job;
    this.reportNotes = '';
    this.selectedPhotos = [];
    this.signatureDrawn = false;

    this.reportErrors = {
      notes: '',
      photos: '',
      signature: ''
    };

    this.showReportModal = true;
    this.clearMessages();

    setTimeout(() => this.prepareSignatureCanvas(), 100);
  }

  closeReportModal() {
    this.showReportModal = false;
    this.selectedJob = null;
    this.reportNotes = '';
    this.selectedPhotos = [];
    this.signatureDrawn = false;
    this.isDrawing = false;

    this.reportErrors = {
      notes: '',
      photos: '',
      signature: ''
    };
  }

  onPhotosSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;

    const files = Array.from(input.files);
    this.selectedPhotos = [
      ...this.selectedPhotos,
      ...files.filter(file => file.type.startsWith('image/'))
    ];

    if (this.selectedPhotos.length > 0) {
      this.reportErrors.photos = '';
    }

    input.value = '';
  }

  removePhoto(index: number) {
    this.selectedPhotos.splice(index, 1);
  }

  prepareSignatureCanvas() {
    if (!this.signatureCanvas) return;

    const canvas = this.signatureCanvas.nativeElement;
    const context = canvas.getContext('2d');
    if (!context) return;

    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;

    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;

    context.scale(ratio, ratio);
    context.lineWidth = 2.5;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = '#176b5b';
  }

  startDrawing(event: PointerEvent) {
    if (!this.signatureCanvas) return;

    const canvas = this.signatureCanvas.nativeElement;
    const rect = canvas.getBoundingClientRect();

    this.isDrawing = true;
    this.lastX = event.clientX - rect.left;
    this.lastY = event.clientY - rect.top;

    canvas.setPointerCapture(event.pointerId);
  }

  drawSignature(event: PointerEvent) {
    if (!this.isDrawing || !this.signatureCanvas) return;

    const canvas = this.signatureCanvas.nativeElement;
    const context = canvas.getContext('2d');
    if (!context) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    context.beginPath();
    context.moveTo(this.lastX, this.lastY);
    context.lineTo(x, y);
    context.stroke();

    this.lastX = x;
    this.lastY = y;

    this.signatureDrawn = true;
    this.reportErrors.signature = '';
  }

  stopDrawing() {
    this.isDrawing = false;
  }

  clearSignature() {
    if (!this.signatureCanvas) return;

    const canvas = this.signatureCanvas.nativeElement;
    const context = canvas.getContext('2d');
    if (!context) return;

    context.clearRect(0, 0, canvas.width, canvas.height);
    this.signatureDrawn = false;
  }

  private parseNumericJobId(jobId: string): number {
    const parsed = Number(jobId.replace(/\D+/g, ''));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }

  private resolveSubmittedBy(): number {
    try {
      const saved = JSON.parse(localStorage.getItem('fieldflow_session') || 'null');
      const id = Number(saved?.userId ?? saved?.id ?? 0);
      return Number.isFinite(id) && id > 0 ? id : 1;
    } catch {
      return 1;
    }
  }

  private fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(reader.error ?? new Error('Unable to read selected photo.'));
      reader.readAsDataURL(file);
    });
  }

  private getSignatureDataUrl(): string {
    if (!this.signatureCanvas || !this.signatureDrawn) {
      return '';
    }
    return this.signatureCanvas.nativeElement.toDataURL('image/png');
  }

  async submitReport(): Promise<void> {
    if (!this.selectedJob || this.selectedJob.status !== 'Started' || this.isSubmittingReport) {
      return;
    }

    this.reportErrors = {
      notes: this.reportNotes.trim() ? '' : 'Please enter your job report notes.',
      photos: this.selectedPhotos.length > 0 ? '' : 'Please upload at least one photo.',
      signature: this.signatureDrawn ? '' : 'Please capture the customer signature.'
    };

    if (
      this.reportErrors.notes ||
      this.reportErrors.photos ||
      this.reportErrors.signature
    ) {
      return;
    }

    const job = this.selectedJob;
    const payload: ReportPayload = {
      jobId: this.parseNumericJobId(job.id),
      submittedBy: this.resolveSubmittedBy(),
      notes: this.reportNotes.trim(),
      photoUrl: this.selectedPhotos.length ? JSON.stringify(await Promise.all(this.selectedPhotos.map(file => this.fileToDataUrl(file)))) : '',
      signatureUrl: this.getSignatureDataUrl()
    };

    const requestId = this.requestIdService.generateRequestId();
    this.isSubmittingReport = true;

    try {
      if (!navigator.onLine) {
        await this.offlineQueue.saveRequest({
          requestId,
          payload,
          createdAt: Date.now()
        });
        await this.refreshQueueCount();

        this.closeReportModal();
        this.showSuccess('Offline: report queued locally and will sync on reconnect.');
        return;
      }

      await firstValueFrom(this.reportApi.submitReport(payload, requestId));
      job.status = 'Completed';
      this.closeReportModal();
      this.showSuccess('Job completed and report submitted successfully.');
    } catch {
      await this.offlineQueue.saveRequest({
        requestId,
        payload,
        createdAt: Date.now()
      });
      await this.refreshQueueCount();

      this.closeReportModal();
      this.showSuccess('Server unreachable: report queued in IndexedDB for retry.');
    } finally {
      this.isSubmittingReport = false;
      this.cdr.detectChanges();
    }
  }

  toggleDuty() {
    const nextDuty = !this.isOnDuty;
    const userId = this.resolveSubmittedBy();
    this.apiService.setDuty(userId, nextDuty).subscribe({
      next: () => {
        this.isOnDuty = nextDuty;
        if (this.isOnDuty) {
          this.startLocationPing();
          this.showSuccess('You are now on duty. Location updates active.');
        } else {
          this.stopLocationPing();
          this.showSuccess('You are now off duty. Location updates stopped.');
        }
      },
      error: (error) => this.showError(error?.error?.message || 'Unable to update duty status.')
    });
  }

  showSuccess(message: string) {
    this.successMessage = message;
    this.errorMessage = '';

    setTimeout(() => {
      this.successMessage = '';
      this.cdr.detectChanges();
    }, 3500);
  }

  showError(message: string) {
    this.errorMessage = message;
    this.successMessage = '';

    setTimeout(() => {
      this.errorMessage = '';
      this.cdr.detectChanges();
    }, 3500);
  }

  clearMessages() {
    this.successMessage = '';
    this.errorMessage = '';
  }
}