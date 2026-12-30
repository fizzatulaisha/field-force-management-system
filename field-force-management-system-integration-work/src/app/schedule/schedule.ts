import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../services/api.service';

interface ScheduleJob {
  id: string;
  rawId: number | string;
  title: string;
  description: string;
  siteId: number;
  priority: string;
  staff: string;
  staffId: number | null;
  date: string;
  start: number;
  duration: number;
  status: string;
}

interface StaffRow {
  key: string;
  id: number | null;
  name: string;
  sub?: string;
  isUnassigned?: boolean;
}

@Component({
  selector: 'app-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './schedule.html',
  styleUrl: './schedule.css'
})
export class Schedule implements OnInit {
  hours = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

  staffRows: StaffRow[] = [
    {
      key: 'Unassigned',
      id: null,
      name: 'Unassigned',
      sub: 'Needs assigning',
      isUnassigned: true
    }
  ];

  currentDate = new Date();
  currentView: 'day' | 'week' = 'day';
  activeLegendStatus: string | null = null;
  draggedJobId: string | null = null;

  isLoading = false;
  errorMessage: string | null = null;

  showJobModal = false;
  editingJobId: string | null = null;
  modalTitle = 'Schedule new job';

  formJob = {
    title: '',
    staff: 'Unassigned',
    staffId: null as number | null,
    status: 'Created',
    start: 9,
    duration: 2
  };

  staffOptions: string[] = ['Unassigned'];
  statusOptions = ['Created', 'Assigned', 'Started', 'Completed', 'Failed'];

  jobs: ScheduleJob[] = [];

  private userNameById = new Map<number, string>();
  private userIdByName = new Map<string, number>();

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadStaffAndSchedule();
  }

  private extractArray(res: unknown): Record<string, unknown>[] {
    if (Array.isArray(res)) {
      return res as Record<string, unknown>[];
    }
    if (res && typeof res === 'object') {
      const obj = res as Record<string, unknown>;
      for (const key of ['items', 'data', 'jobs', 'users']) {
        if (Array.isArray(obj[key])) {
          return obj[key] as Record<string, unknown>[];
        }
      }
    }
    return [];
  }

  loadStaffAndSchedule(): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.api.getUsers().subscribe({
      next: (res) => {
        const users = this.extractArray(res);
        this.userNameById.clear();
        this.userIdByName.clear();

        const rows: StaffRow[] = [
          {
            key: 'Unassigned',
            id: null,
            name: 'Unassigned',
            sub: 'Needs assigning',
            isUnassigned: true
          }
        ];

        const options: string[] = ['Unassigned'];

        for (const u of users.filter((user) => String(user['role'] ?? '').toUpperCase() === 'FIELD_STAFF')) {
          const id = Number(u['userId'] ?? u['id'] ?? NaN);
          const name = String(u['fullName'] ?? u['name'] ?? u['email'] ?? '').trim();
          if (!Number.isNaN(id) && name) {
            this.userNameById.set(id, name);
            this.userIdByName.set(name, id);
            rows.push({ key: name, id, name });
            options.push(name);
          }
        }

        this.staffRows = rows;
        this.staffOptions = options;
        this.fetchScheduleJobs();
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'Failed to load staff list from backend.';
      }
    });
  }

  fetchScheduleJobs(): void {
    const rangeStart = this.currentView === 'day' ? this.currentDate : this.weekDates[0];
    const rangeEnd = this.currentView === 'day' ? this.currentDate : this.weekDates[6];
    const startDate = this.toISODate(rangeStart);
    const endExclusive = this.addDays(rangeEnd, 1);
    const endDate = this.toISODate(endExclusive);

    this.isLoading = true;
    this.errorMessage = null;

    this.api.getPlannerJobs(startDate, endDate).subscribe({
      next: (res) => {
        const rawJobs = this.extractArray(res);
        this.jobs = rawJobs.map((j, idx) => this.mapApiJob(j, idx, startDate));
        this.isLoading = false;
      },
      error: () => {
        this.jobs = [];
        this.isLoading = false;
        this.errorMessage = 'Failed to load planner jobs.';
      }
    });
  }

  private mapApiJob(
    j: Record<string, unknown>,
    idx: number,
    fallbackDate: string
  ): ScheduleJob {
    const rawId = (j['jobId'] ?? j['id'] ?? idx + 1) as number | string;
    const staffIdRaw = j['assignedTo'] ?? j['assignedUserId'] ?? j['staffId'] ?? j['userId'] ?? null;
    const staffId =
      staffIdRaw !== null && staffIdRaw !== undefined && !Number.isNaN(Number(staffIdRaw))
        ? Number(staffIdRaw)
        : null;

    const staffName =
      (staffId !== null ? this.userNameById.get(staffId) : undefined) ??
      String(j['assignedStaffName'] ?? j['staffName'] ?? j['staff'] ?? 'Unassigned');

    const startRaw = j['scheduledStart'] ?? j['scheduledDate'] ?? j['date'];
    const endRaw = j['scheduledEnd'];
    const startDate = startRaw ? new Date(String(startRaw)) : null;
    const endDate = endRaw ? new Date(String(endRaw)) : null;
    const dateVal = startDate && !Number.isNaN(startDate.getTime())
      ? this.toISODate(startDate)
      : String(j['date'] ?? fallbackDate).slice(0, 10);
    const startHour = startDate && !Number.isNaN(startDate.getTime())
      ? startDate.getHours()
      : Number(j['startHour'] ?? j['start'] ?? 9);
    const duration = startDate && endDate && !Number.isNaN(endDate.getTime())
      ? Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / 3600000))
      : Math.max(1, Number(j['durationHours'] ?? j['duration'] ?? 2));
    const rawStatus = String(j['status'] ?? 'CREATED').toUpperCase();
    const status = rawStatus.charAt(0) + rawStatus.slice(1).toLowerCase();

    return {
      id: String(j['jobCode'] ?? `J-${rawId}`),
      rawId,
      title: String(j['title'] ?? 'Untitled job'),
      description: String(j['description'] ?? ''),
      siteId: Number(j['siteId'] ?? 0),
      priority: String(j['priority'] ?? 'MEDIUM'),
      staff: staffId === null && staffName === 'Unassigned' ? 'Unassigned' : staffName,
      staffId,
      date: dateVal,
      start: Number.isNaN(startHour) ? 9 : startHour,
      duration: Number.isNaN(duration) ? 2 : duration,
      status
    };
  }

  // DATE HELPERS
  toISODate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  formatShortDate(date: Date): string {
    const weekday = date.toLocaleDateString('en-GB', { weekday: 'short' });
    const month = date.toLocaleDateString('en-GB', { month: 'short' });
    return `${weekday} ${date.getDate()} ${month}`;
  }

  formatHour(hour: number): string {
    return `${String(hour).padStart(2, '0')}:00`;
  }

  formatTimeRange(start: number, duration: number): string {
    return `${this.formatHour(start)}–${this.formatHour(start + duration)}`;
  }

  addDays(date: Date, days: number): Date {
    const copy = new Date(date);
    copy.setDate(copy.getDate() + days);
    return copy;
  }

  get currentDateLabel(): string {
    if (this.currentView === 'day') {
      return this.formatShortDate(this.currentDate);
    }
    const weekDates = this.weekDates;
    return `${this.formatShortDate(weekDates[0])} – ${this.formatShortDate(weekDates[6])}`;
  }

  get weekDates(): Date[] {
    return Array.from({ length: 7 }, (_, index) => this.addDays(this.currentDate, index));
  }

  get dayJobs(): ScheduleJob[] {
    const date = this.toISODate(this.currentDate);
    return this.jobs.filter((job) => job.date === date);
  }

  get weekJobs(): ScheduleJob[] {
    const dates = new Set(this.weekDates.map((date) => this.toISODate(date)));
    return this.jobs.filter((job) => dates.has(job.date));
  }

  get unassignedCount(): number {
    const visibleJobs = this.currentView === 'day' ? this.dayJobs : this.weekJobs;
    return visibleJobs.filter((job) => job.staff === 'Unassigned').length;
  }

  get visibleJobs(): ScheduleJob[] {
    const jobs = this.currentView === 'day' ? this.dayJobs : this.weekJobs;
    if (!this.activeLegendStatus) {
      return jobs;
    }
    return jobs.filter((job) => job.status === this.activeLegendStatus);
  }

  previousDate(): void {
    this.currentDate = this.addDays(this.currentDate, this.currentView === 'day' ? -1 : -7);
    this.fetchScheduleJobs();
  }

  nextDate(): void {
    this.currentDate = this.addDays(this.currentDate, this.currentView === 'day' ? 1 : 7);
    this.fetchScheduleJobs();
  }

  goToToday(): void {
    this.currentDate = new Date();
    this.fetchScheduleJobs();
  }

  setView(view: 'day' | 'week'): void {
    this.currentView = view;
    this.fetchScheduleJobs();
  }

  toggleStatusFilter(status: string): void {
    this.activeLegendStatus = this.activeLegendStatus === status ? null : status;
  }

  getJobsForStaff(staff: string): ScheduleJob[] {
    return this.dayJobs.filter((job) => job.staff === staff);
  }

  getJobsForStaffOnDate(staff: string, date: Date): ScheduleJob[] {
    return this.weekJobs
      .filter((job) => job.staff === staff && job.date === this.toISODate(date))
      .sort((a, b) => a.start - b.start);
  }

  getJobLeft(start: number): number {
    return ((start - 7) / 12) * 100;
  }

  getJobWidth(duration: number): number {
    return (duration / 12) * 100;
  }

  isJobDimmed(job: ScheduleJob): boolean {
    return !!(this.activeLegendStatus && job.status !== this.activeLegendStatus);
  }

  openCreateModal(staff = 'Unassigned', hour = 9): void {
    this.editingJobId = null;
    this.modalTitle = 'Schedule new job';
    this.formJob = {
      title: '',
      staff,
      staffId: this.userIdByName.get(staff) ?? null,
      status: staff === 'Unassigned' ? 'Created' : 'Assigned',
      start: hour,
      duration: 2
    };
    this.showJobModal = true;
  }

  openEditModal(job: ScheduleJob): void {
    this.editingJobId = job.id;
    this.modalTitle = `Edit ${job.id}`;
    this.formJob = {
      title: job.title,
      staff: job.staff,
      staffId: job.staffId ?? this.userIdByName.get(job.staff) ?? null,
      status: job.status,
      start: job.start,
      duration: job.duration
    };
    this.showJobModal = true;
  }

  closeJobModal(): void {
    this.showJobModal = false;
  }

  saveJob(): void {
    const title = this.formJob.title.trim();
    if (!title) {
      return;
    }

    const staff = this.formJob.staff;
    const staffId = this.userIdByName.get(staff) ?? null;

    if (this.editingJobId) {
      const job = this.jobs.find((item) => item.id === this.editingJobId);
      if (!job) {
        return;
      }

      if (job.siteId <= 0) {
        this.errorMessage = 'The selected job has no valid site ID and cannot be rescheduled.';
        return;
      }
      const start = new Date(`${job.date}T00:00:00`);
      start.setHours(this.formJob.start, 0, 0, 0);
      const end = new Date(start.getTime() + this.formJob.duration * 3600000);
      this.api.updateJob(Number(job.rawId), {
        siteId: job.siteId,
        title,
        description: job.description,
        assignedTo: staffId,
        scheduledStart: start.toISOString(),
        scheduledEnd: end.toISOString(),
        priority: job.priority
      }).subscribe({
        next: () => this.fetchScheduleJobs(),
        error: () => { this.errorMessage = 'Failed to save schedule changes on server.'; }
      });
    }

    this.closeJobModal();
  }

  startDrag(jobId: string): void {
    this.draggedJobId = jobId;
  }

  dropJob(staff: string, hour: number): void {
    if (!this.draggedJobId) {
      return;
    }

    const job = this.jobs.find((item) => item.id === this.draggedJobId);
    this.draggedJobId = null;

    if (!job) {
      return;
    }

    const staffId = this.userIdByName.get(staff) ?? null;
    if (staffId === null) {
      return;
    }

    const nextStart = Math.min(hour, 19 - job.duration);
    const start = new Date(`${job.date}T00:00:00`);
    start.setHours(nextStart, 0, 0, 0);
    const end = new Date(start.getTime() + job.duration * 3600000);

    this.api.updateJob(Number(job.rawId), {
      siteId: job.siteId,
      title: job.title,
      description: job.description,
      assignedTo: staffId,
      scheduledStart: start.toISOString(),
      scheduledEnd: end.toISOString(),
      priority: job.priority
    }).subscribe({
      next: () => this.fetchScheduleJobs(),
      error: () => {
        this.errorMessage = 'Failed to update job assignment or time on server.';
        this.fetchScheduleJobs();
      }
    });
  }

  resetDemo(): void {
    this.currentView = 'day';
    this.currentDate = new Date();
    this.activeLegendStatus = null;
    this.closeJobModal();
    this.loadStaffAndSchedule();
  }

}
