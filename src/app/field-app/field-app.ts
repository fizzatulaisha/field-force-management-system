import {
  Component,
  ElementRef,
  ViewChild,
  Output,
  EventEmitter
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ReportApiService } from '../services/report-api.service';
import {
  OfflineQueueService,
  ReportPayload
} from '../services/offline-queue.service';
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
export class FieldApp {

  @Output() logout = new EventEmitter<void>();

  @ViewChild('signatureCanvas')
  signatureCanvas!: ElementRef<HTMLCanvasElement>;

  staffName = 'Maya Reed';
  staffRole = 'Field Technician';

  isOnDuty = false;

  jobs: FieldJob[] = [
    {
      id: 'J-1001',
      title: 'HVAC Inspection',
      customer: 'Westbridge Properties',
      address: '14 Canal Road, Westbridge Tower',
      contact: 'Hannah Cole',
      phone: '+00 555 0201',
      description: 'Inspect the HVAC system and check cooling performance.',
      date: 'Today',
      time: '08:00 – 10:00',
      priority: 'High',
      status: 'Assigned'
    },
    {
      id: 'J-1004',
      title: 'Fire Panel Maintenance',
      customer: 'Harbor Medical Group',
      address: '90 Garden Avenue, Harbor Medical Centre',
      contact: 'Dr. Irfan Malik',
      phone: '+00 555 0202',
      description: 'Inspect the fire panel and verify its operational status.',
      date: 'Today',
      time: '11:00 – 13:00',
      priority: 'Medium',
      status: 'Assigned'
    },
    {
      id: 'J-1006',
      title: 'Access Control Inspection',
      customer: 'Meridian Retail',
      address: '72 Ring Road, Meridian Outlet',
      contact: 'Sofia Alvarez',
      phone: '+00 555 0203',
      description: 'Check access control equipment and report any issues.',
      date: 'Today',
      time: '14:00 – 16:00',
      priority: 'Low',
      status: 'Assigned'
    }
  ];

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

  successMessage = '';
  errorMessage = '';

  constructor(
    private reportApi: ReportApiService,
    private offlineQueue: OfflineQueueService,
    private requestIdService: RequestIdService
  ) {}

  // LOGOUT METHOD
  logoutUser(): void {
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

    job.status = 'Started';
    this.showSuccess('Job started successfully.');
    this.closeJobDetails();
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

    this.selectedJob.status = 'Failed';
    this.selectedJob.failureReason = this.failureReason.trim();

    this.closeFailureModal();
    this.showSuccess('Job marked as failed.');
  }

  // OPEN REPORT MODAL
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

  // CLOSE REPORT MODAL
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

  // PHOTO UPLOAD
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

  // PREPARE SIGNATURE CANVAS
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

  // START SIGNATURE DRAWING
  startDrawing(event: PointerEvent) {
    if (!this.signatureCanvas) return;

    const canvas = this.signatureCanvas.nativeElement;
    const rect = canvas.getBoundingClientRect();

    this.isDrawing = true;
    this.lastX = event.clientX - rect.left;
    this.lastY = event.clientY - rect.top;

    canvas.setPointerCapture(event.pointerId);
  }

  // DRAW SIGNATURE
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

  // CLEAR SIGNATURE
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
      const saved = JSON.parse(
        localStorage.getItem('fieldflow_session') || 'null'
      );
      const id = Number(saved?.userId ?? saved?.id ?? 1);
      return Number.isFinite(id) && id > 0 ? id : 1;
    } catch {
      return 1;
    }
  }

  private getSignatureDataUrl(): string {
    if (!this.signatureCanvas || !this.signatureDrawn) {
      return '';
    }
    return this.signatureCanvas.nativeElement.toDataURL('image/png');
  }

  // SUBMIT REPORT WITH VALIDATION + OFFLINE QUEUE
  async submitReport(): Promise<void> {
    if (!this.selectedJob || this.selectedJob.status !== 'Started' || this.isSubmittingReport) {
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
      return;
    }

    const job = this.selectedJob;
    const payload: ReportPayload = {
      jobId: this.parseNumericJobId(job.id),
      submittedBy: this.resolveSubmittedBy(),
      notes: this.reportNotes.trim(),
      photoUrl: this.selectedPhotos[0]?.name || '',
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

        job.status = 'Completed';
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

      job.status = 'Completed';
      this.closeReportModal();
      this.showSuccess('Server unreachable: report queued in IndexedDB for retry.');
    } finally {
      this.isSubmittingReport = false;
    }
  }

  // DUTY TOGGLE
  toggleDuty() {
    this.isOnDuty = !this.isOnDuty;

    if (this.isOnDuty) {
      this.showSuccess('You are now on duty.');
    } else {
      this.showSuccess('You are now off duty. Location updates stopped.');
    }
  }

  showSuccess(message: string) {
    this.successMessage = message;
    this.errorMessage = '';

    setTimeout(() => {
      this.successMessage = '';
    }, 3500);
  }

  showError(message: string) {
    this.errorMessage = message;
    this.successMessage = '';

    setTimeout(() => {
      this.errorMessage = '';
    }, 3500);
  }

  clearMessages() {
    this.successMessage = '';
    this.errorMessage = '';
  }
}