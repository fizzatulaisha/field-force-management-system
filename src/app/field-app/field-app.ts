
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

  completedTodayCount = 0;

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
  private jobsRefreshTimer: ReturnType<typeof setInterval> | null = null;
  private isLoadingJobs = false;

  private readonly onVisibilityOrFocus = () => {
    if (document.visibilityState === 'visible') {
      this.loadAssignedJobs(true);
      this.loadCompletedTodayCount();
      void this.refreshQueueCount();
    }
  };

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
    this.loadDutyState();
    this.loadAssignedJobs(false);
    this.loadCompletedTodayCount();
    void this.refreshQueueCount();
    this.startJobsAutoRefresh();
  }

  ngOnDestroy(): void {
    this.stopJobsAutoRefresh();
    this.stopLocationPing();
  }

  private async saveStatus(
    job: FieldJob,
    status: 'Started' | 'Completed' | 'Failed',
    reason?: string
  ): Promise<boolean> {
    try {
      await firstValueFrom(
        this.apiService.changeStatus(
          this.parseNumericJobId(job.id),
          status.toUpperCase(),
          this.resolveSubmittedBy(),
          reason
        )
      );

      job.status = status;

      const currentJob = this.jobs.find(
        item => item.id === job.id
      );

      if (currentJob) {
        currentJob.status = status;
      }

      if (this.selectedJob?.id === job.id) {
        this.selectedJob.status = status;
      }

      if (status === 'Completed') {
        this.loadCompletedTodayCount();
      }

      this.cdr.detectChanges();

      return true;

    } catch (error: any) {
      const serverMessage =
        error?.error?.message ||
        error?.error ||
        'Could not update the job on the server.';

      this.showError(String(serverMessage));
      this.cdr.detectChanges();

      return false;
    }
  }

  private startJobsAutoRefresh(): void {
    this.stopJobsAutoRefresh();

    this.jobsRefreshTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.loadAssignedJobs(true);
        this.loadCompletedTodayCount();
      }
    }, 20000);

    document.addEventListener(
      'visibilitychange',
      this.onVisibilityOrFocus
    );

    window.addEventListener(
      'focus',
      this.onVisibilityOrFocus
    );
  }

  private stopJobsAutoRefresh(): void {
    if (this.jobsRefreshTimer) {
      clearInterval(this.jobsRefreshTimer);
      this.jobsRefreshTimer = null;
    }

    document.removeEventListener(
      'visibilitychange',
      this.onVisibilityOrFocus
    );

    window.removeEventListener(
      'focus',
      this.onVisibilityOrFocus
    );
  }

  private loadSessionProfile(): void {
    try {
      const saved = JSON.parse(
        localStorage.getItem('fieldflow_session') || 'null'
      );

      if (saved) {
        this.staffName = String(
          saved.fullName || saved.email || 'Field Staff'
        );

        this.staffRole = String(
          saved.role || 'Field Technician'
        );
      }
    } catch {
      // Ignore malformed session.
    }
  }

  private loadCompletedTodayCount(): void {
    const staffId = this.resolveSubmittedBy();

    this.apiService.getCompletedTodayCount(staffId).subscribe({
      next: (res: any) => {
        this.completedTodayCount = Number(res?.count ?? 0);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Completed Today count error:', err);
      }
    });
  }

  loadAssignedJobs(silent = false): void {
    console.log('loadAssignedJobs called');
    if (this.isLoadingJobs) return;

    this.isLoadingJobs = true;

    const hasModalOpen =
      this.showJobDetails ||
      this.showFailureModal ||
      this.showReportModal;

    const shouldShowLoadingState =
      !silent && !hasModalOpen;

    if (shouldShowLoadingState) {
      this.state = 'loading';
      this.loadError = '';
    }

    let role = '';
    let userId: number | string | undefined;

    try {
      const saved = JSON.parse(
        localStorage.getItem('fieldflow_session') || 'null'
      );

      role = String(
        saved?.role ?? localStorage.getItem('role') ?? ''
      ).trim();

      userId =
        saved?.userId ??
        saved?.id ??
        localStorage.getItem('userId') ??
        undefined;

    } catch {
      role = String(
        localStorage.getItem('role') ?? ''
      ).trim();

      userId =
        localStorage.getItem('userId') ?? undefined;
    }

    this.apiService
      .getJobs(
        role,
        userId,
        { date: new Date().toLocaleDateString('en-CA') }
      )
      .subscribe({
        next: (res) => {
          const list = Array.isArray(res)
            ? res
            : Array.isArray((res as any)?.items)
              ? (res as any).items
              : Array.isArray((res as any)?.data)
                ? (res as any).data
                : [];

          const previousFailureReasons = new Map(
            this.jobs
              .filter(j => j.failureReason)
              .map(j => [
                j.id,
                j.failureReason as string
              ])
          );

          const mappedJobs: FieldJob[] = list.map(
            (raw: any, idx: number) => {

              const statusVal = String(
                raw?.status ?? 'ASSIGNED'
              ).trim().toUpperCase();

              const statusMap: Record<
                string,
                FieldJob['status']
              > = {
                CREATED: 'Assigned',
                ASSIGNED: 'Assigned',
                STARTED: 'Started',
                COMPLETED: 'Completed',
                FAILED: 'Failed'
              };

              const normalizedStatus =
                statusMap[statusVal] ?? 'Assigned';

              const id = `J-${raw?.id ?? raw?.jobId ?? idx + 1}`;

              return {
                id,

                title: String(
                  raw?.title || 'Untitled job'
                ),

                customer: String(
                  raw?.customerName ??
                  raw?.customer?.name ??
                  raw?.customer ??
                  '—'
                ),

                address: String(
                  raw?.siteAddress ??
                  raw?.site?.address ??
                  raw?.address ??
                  '—'
                ),

                contact: String(
                  raw?.contactName ?? '—'
                ),

                phone: String(
                  raw?.contactPhone ?? '—'
                ),

                description: String(
                  raw?.description ??
                  'Assigned field task.'
                ),

                date: String(
                  raw?.date ?? 'Today'
                ),

                time: String(
                  raw?.timeSlot ??
                  raw?.time ??
                  '—'
                ),

                priority: String(
                  raw?.priority ?? 'Normal'
                ),

                status: normalizedStatus,

                failureReason:
                  raw?.failureReason ??
                  previousFailureReasons.get(id)
              };
            }
          );

          this.jobs = mappedJobs;

          if (this.selectedJob) {
            this.selectedJob =
              this.jobs.find(
                j => j.id === this.selectedJob?.id
              ) ?? this.selectedJob;
          }

          this.state =
            this.jobs.length > 0 ? 'ready' : 'empty';

          this.loadError = '';
          this.isLoadingJobs = false;

          this.cdr.detectChanges();
        },

        error: () => {
          this.isLoadingJobs = false;

          if (!silent && this.jobs.length === 0) {
            this.jobs = [];
            this.state = 'error';

            this.loadError =
              'Unable to load assigned jobs from backend.';
          }

          this.cdr.detectChanges();
        }
      });
  }

  async refreshQueueCount(): Promise<void> {
    try {
      const pending =
        await this.offlineQueue.getPendingRequests();

      this.pendingQueueCount =
        Array.isArray(pending) ? pending.length : 0;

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

      this.loadAssignedJobs(true);
      this.loadCompletedTodayCount();

      this.showSuccess(
        'Offline queue sync completed.'
      );

    } finally {
      this.isSyncingQueue = false;
      this.cdr.detectChanges();
    }
  }

  private loadDutyState(): void {
    this.apiService.getDutyState().subscribe({
      next: (state) => {
        this.isOnDuty = Boolean(state?.onDuty);
        if (this.isOnDuty) this.startLocationPing();
        else this.stopLocationPing();
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Duty state load error:', error);
        this.isOnDuty = false;
        this.stopLocationPing();
        this.cdr.detectChanges();
      }
    });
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
      this.showError(
        'Geolocation is not supported on this device.'
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      pos =>
        this.apiService
          .submitLocation({
            userId: this.resolveSubmittedBy(),
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            recordedAt: new Date().toISOString()
          })
          .subscribe({
            next: () => {
              this.lastLocationPing =
                new Date().toLocaleTimeString();

              this.cdr.markForCheck();
            },

            error: () =>
              this.showError('Location not sent.')
          }),

      () =>
        this.showError('Allow location access.')
    );
  }

  logoutUser(): void {
    this.stopJobsAutoRefresh();
    this.stopLocationPing();
    this.logout.emit();
  }

  get completedCount(): number {
    return this.jobs.filter(
      job => job.status === 'Completed'
    ).length;
  }

  get remainingCount(): number {
    return this.jobs.filter(
      job =>
        job.status === 'Assigned' ||
        job.status === 'Started'
    ).length;
  }

  get currentJob(): FieldJob | null {
    return this.jobs.find(
      job => job.status === 'Started'
    ) || null;
  }

  get currentJobs(): FieldJob[] {
    return this.jobs.filter(
      job => job.status === 'Started'
    );
  }

  getStatusClass(status: string): string {
    return status.toLowerCase().replace(/\s+/g, '-');
  }

  openJobDetails(job: FieldJob): void {
    this.selectedJob = job;
    this.showJobDetails = true;
    this.clearMessages();
  }

  closeJobDetails(): void {
    this.showJobDetails = false;
    this.selectedJob = null;
  }

  async startJob(job: FieldJob): Promise<void> {
    if (!this.isOnDuty) {
      this.showError(
        'Please go on duty before starting a job.'
      );
      return;
    }

    if (job.status !== 'Assigned') {
      this.showError(
        'This job cannot be started.'
      );
      return;
    }

    if (!(await this.saveStatus(job, 'Started'))) {
      return;
    }

    this.showSuccess(
      'Job started successfully.'
    );

    this.closeJobDetails();
  }

  completeJob(job: FieldJob): void {
    if (job.status !== 'Started') {
      this.showError(
        'Only a started job can be completed.'
      );
      return;
    }

    this.openReport(job);
  }

  openFailureModal(job: FieldJob): void {
    if (job.status !== 'Started') {
      this.showError(
        'Only a started job can be marked as failed.'
      );
      return;
    }

    this.selectedJob = job;
    this.failureReason = '';
    this.showFailureModal = true;
    this.clearMessages();
  }

  closeFailureModal(): void {
    this.showFailureModal = false;
    this.failureReason = '';
    this.selectedJob = null;
  }

  async submitFailure(): Promise<void> {
    if (
      !this.selectedJob ||
      this.selectedJob.status !== 'Started'
    ) {
      this.showError('Please select a started job first.');
      return;
    }

    const reason = this.failureReason.trim();

    if (!reason) {
      this.showError(
        'Please provide a reason for failure.'
      );
      return;
    }

    if (
      !(await this.saveStatus(
        this.selectedJob,
        'Failed',
        reason
      ))
    ) {
      return;
    }

    this.selectedJob.failureReason = reason;

    this.closeFailureModal();

    this.showSuccess(
      'Job marked as failed.'
    );
  }

  openReport(job: FieldJob): void {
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

    setTimeout(
      () => this.prepareSignatureCanvas(),
      100
    );
  }

  closeReportModal(): void {
    this.showReportModal = false;
    this.showJobDetails = false;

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

    this.cdr.detectChanges();
  }

  onPhotosSelected(event: Event): void {
    const input = event.target as HTMLInputElement;

    if (!input.files) return;

    const files = Array.from(input.files);

    this.selectedPhotos = [
      ...this.selectedPhotos,
      ...files.filter(file =>
        file.type.startsWith('image/')
      )
    ];

    if (this.selectedPhotos.length > 0) {
      this.reportErrors.photos = '';
    }

    input.value = '';
  }

  removePhoto(index: number): void {
    this.selectedPhotos.splice(index, 1);
  }

  prepareSignatureCanvas(): void {
    if (!this.signatureCanvas) return;

    const canvas =
      this.signatureCanvas.nativeElement;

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

  startDrawing(event: PointerEvent): void {
    if (!this.signatureCanvas) return;

    const canvas =
      this.signatureCanvas.nativeElement;

    const rect = canvas.getBoundingClientRect();

    this.isDrawing = true;

    this.lastX = event.clientX - rect.left;
    this.lastY = event.clientY - rect.top;

    canvas.setPointerCapture(event.pointerId);
  }

  drawSignature(event: PointerEvent): void {
    if (
      !this.isDrawing ||
      !this.signatureCanvas
    ) {
      return;
    }

    const canvas =
      this.signatureCanvas.nativeElement;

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

  stopDrawing(): void {
    this.isDrawing = false;
  }

  clearSignature(): void {
    if (!this.signatureCanvas) return;

    const canvas =
      this.signatureCanvas.nativeElement;

    const context = canvas.getContext('2d');

    if (!context) return;

    context.clearRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    this.signatureDrawn = false;
  }

  private parseNumericJobId(jobId: string): number {
    const parsed = Number(
      jobId.replace(/\D+/g, '')
    );

    return Number.isFinite(parsed) && parsed > 0
      ? parsed
      : 0;
  }

  private resolveSubmittedBy(): number {
    try {
      const saved = JSON.parse(
        localStorage.getItem('fieldflow_session') || 'null'
      );

      const id = Number(
        saved?.userId ?? saved?.id ?? 1
      );

      return Number.isFinite(id) && id > 0
        ? id
        : 1;

    } catch {
      return 1;
    }
  }

  private getSignatureDataUrl(): string {
    if (
      !this.signatureCanvas ||
      !this.signatureDrawn
    ) {
      return '';
    }

    return this.signatureCanvas.nativeElement.toDataURL(
      'image/png'
    );
  }

  private toDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () =>
        resolve((reader.result as string) || '');

      reader.onerror = () =>
        reject(new Error('Could not read selected photo.'));

      reader.readAsDataURL(file);
    });
  }

  async submitReport(): Promise<void> {

    if (this.isSubmittingReport) {
      this.showError('Report is already being submitted. Please wait.');
      return;
    }

    if (!this.selectedJob) {
      this.showError('No job selected. Please open the job again.');
      return;
    }

    if (this.selectedJob.status !== 'Started') {
      this.showError('Only a started job can be completed.');
      return;
    }

    this.reportErrors = {
      notes: this.reportNotes.trim()
        ? ''
        : 'Please enter your job report notes.',

      photos: this.selectedPhotos.length > 0
        ? ''
        : 'Please upload at least one photo.',

      signature: this.signatureDrawn
        ? ''
        : 'Please capture the customer signature.'
    };

    if (
      this.reportErrors.notes ||
      this.reportErrors.photos ||
      this.reportErrors.signature
    ) {
      this.showError(
        'Please complete all required fields: notes, photo and customer signature.'
      );
      this.cdr.detectChanges();
      return;
    }

    const job = this.selectedJob;

    this.isSubmittingReport = true;
    this.clearMessages();
    this.cdr.detectChanges();

    try {
      const photoUrl = await this.toDataUrl(
        this.selectedPhotos[0]
      );

      const payload: ReportPayload = {
        jobId: this.parseNumericJobId(job.id),
        submittedBy: this.resolveSubmittedBy(),
        notes: this.reportNotes.trim(),
        photoUrl,
        signatureUrl: this.getSignatureDataUrl()
      };

      const requestId =
        this.requestIdService.generateRequestId();

      if (!navigator.onLine) {
        await this.offlineQueue.saveRequest({
          requestId,
          payload,
          createdAt: Date.now()
        });

        await this.refreshQueueCount();

        this.closeReportModal();

        this.showSuccess(
          'Offline: report queued locally. Job will remain Started until synchronization.'
        );

        return;
      }

      const existingReports = await firstValueFrom(
        this.reportApi.getReports(payload.jobId)
      );

      if (!existingReports || existingReports.length === 0) {
        await firstValueFrom(
          this.reportApi.submitReport(payload, requestId)
        );
      }

      const updated =
        await this.saveStatus(job, 'Completed');

      if (!updated) {
        return;
      }

      this.closeReportModal();

      this.showSuccess(
        'Job completed and report submitted successfully.'
      );

      this.cdr.detectChanges();

    } catch (error: any) {
      console.error('REPORT SUBMISSION ERROR:', error);

      const statusCode = error?.status;

      if (
        statusCode === 0 ||
        !navigator.onLine
      ) {
        try {
          const payload: ReportPayload = {
            jobId: this.parseNumericJobId(job.id),
            submittedBy: this.resolveSubmittedBy(),
            notes: this.reportNotes.trim(),
            photoUrl: this.selectedPhotos[0]
              ? await this.toDataUrl(this.selectedPhotos[0])
              : '',
            signatureUrl: this.getSignatureDataUrl()
          };

          await this.offlineQueue.saveRequest({
            requestId:
              this.requestIdService.generateRequestId(),
            payload,
            createdAt: Date.now()
          });

          await this.refreshQueueCount();

          this.closeReportModal();

          this.showSuccess(
            'Server unreachable: report queued for retry. Job is not marked Completed yet.'
          );

        } catch (queueError) {
          console.error('OFFLINE QUEUE ERROR:', queueError);

          this.showError(
            'Could not save report offline. Please try again.'
          );
        }

      } else {
        this.showError(
          error?.error?.message ||
          error?.error ||
          'Report submission failed. Job status was not changed.'
        );
      }

    } finally {
      this.isSubmittingReport = false;
      this.cdr.detectChanges();
    }
  }

  async toggleDuty(): Promise<void> {
    const next = !this.isOnDuty;

    try {
      await firstValueFrom(
        this.apiService.setDuty(next)
      );

    } catch {
      this.showError(
        'Could not change duty status.'
      );

      this.cdr.markForCheck();
      return;
    }

    this.isOnDuty = next;

    if (next) {
      this.startLocationPing();

      this.showSuccess(
        'You are now on duty. Location updates active.'
      );

    } else {
      this.stopLocationPing();

      this.showSuccess(
        'You are now off duty. Location updates stopped.'
      );
    }

    this.cdr.markForCheck();
  }

  showSuccess(message: string): void {
    this.successMessage = message;
    this.errorMessage = '';

    setTimeout(() => {
      this.successMessage = '';
      this.cdr.detectChanges();
    }, 3500);
  }

  showError(message: string): void {
    this.errorMessage = message;
    this.successMessage = '';

    setTimeout(() => {
      this.errorMessage = '';
      this.cdr.detectChanges();
    }, 3500);
  }

  clearMessages(): void {
    this.successMessage = '';
    this.errorMessage = '';
  }
}
