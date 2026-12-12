import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface ScheduleJob {
  id: string;
  title: string;
  staff: string;
  date: string;
  start: number;
  duration: number;
  status: string;
}

interface StaffRow {
  key: string;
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
export class Schedule {

  // TIME SLOTS
  hours = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];

  // STAFF ROWS
  staffRows: StaffRow[] = [
    {
      key: 'Unassigned',
      name: 'Unassigned',
      sub: 'Needs assigning',
      isUnassigned: true
    },
    { key: 'Maya Reed', name: 'Maya Reed' },
    { key: 'Daniel Okoye', name: 'Daniel Okoye' },
    { key: 'Sam Patel', name: 'Sam Patel' },
    { key: 'Lina Torres', name: 'Lina Torres' }
  ];

  // INITIAL DATE
  demoToday = '2026-12-06';

  currentDate = new Date(2026, 11, 6);

  currentView: 'day' | 'week' = 'day';

  activeLegendStatus: string | null = null;

  draggedJobId: string | null = null;

  nextJobNum = 1019;

  // MODAL
  showJobModal = false;

  editingJobId: string | null = null;

  modalTitle = 'Schedule new job';

  // FORM DATA
  formJob = {
    title: '',
    staff: 'Unassigned',
    status: 'Created',
    start: 9,
    duration: 2
  };

  // STAFF OPTIONS
  staffOptions = [
    'Unassigned',
    'Maya Reed',
    'Daniel Okoye',
    'Sam Patel',
    'Lina Torres'
  ];

  // STATUS OPTIONS
  statusOptions = [
    'Created',
    'Assigned',
    'Started',
    'Completed',
    'Failed'
  ];

  // INITIAL JOBS
  initialJobs: ScheduleJob[] = [

    // SUNDAY 6 DECEMBER

    {
      id: 'J-1018',
      title: 'Thermostat installation',
      staff: 'Unassigned',
      date: '2026-12-06',
      start: 12,
      duration: 2,
      status: 'Created'
    },
    {
      id: 'J-1007',
      title: 'Water pressure test',
      staff: 'Unassigned',
      date: '2026-12-06',
      start: 15,
      duration: 2,
      status: 'Created'
    },
    {
      id: 'J-1001',
      title: 'HVAC inspection',
      staff: 'Maya Reed',
      date: '2026-12-06',
      start: 8,
      duration: 2,
      status: 'Started'
    },
    {
      id: 'J-1011',
      title: 'Emergency lighting check',
      staff: 'Maya Reed',
      date: '2026-12-06',
      start: 11,
      duration: 2,
      status: 'Assigned'
    },
    {
      id: 'J-1017',
      title: 'Meter reading',
      staff: 'Daniel Okoye',
      date: '2026-12-06',
      start: 7,
      duration: 1,
      status: 'Completed'
    },
    {
      id: 'J-1003',
      title: 'Generator repair',
      staff: 'Daniel Okoye',
      date: '2026-12-06',
      start: 9,
      duration: 2,
      status: 'Started'
    },
    {
      id: 'J-1004',
      title: 'Fire panel maintenance',
      staff: 'Daniel Okoye',
      date: '2026-12-06',
      start: 13,
      duration: 2,
      status: 'Assigned'
    },
    {
      id: 'J-1005',
      title: 'Cooling unit diagnostics',
      staff: 'Sam Patel',
      date: '2026-12-06',
      start: 10,
      duration: 2,
      status: 'Completed'
    },
    {
      id: 'J-1006',
      title: 'Access control inspection',
      staff: 'Sam Patel',
      date: '2026-12-06',
      start: 14,
      duration: 2,
      status: 'Assigned'
    },

    // NEXT DAYS

    {
      id: 'J-1012',
      title: 'Pump inspection',
      staff: 'Maya Reed',
      date: '2026-12-07',
      start: 9,
      duration: 2,
      status: 'Assigned'
    },
    {
      id: 'J-1013',
      title: 'Ventilation check',
      staff: 'Lina Torres',
      date: '2026-12-07',
      start: 10,
      duration: 2,
      status: 'Assigned'
    },
    {
      id: 'J-1014',
      title: 'Signage lighting repair',
      staff: 'Unassigned',
      date: '2026-12-08',
      start: 9,
      duration: 1,
      status: 'Created'
    },
    {
      id: 'J-1015',
      title: 'Battery backup test',
      staff: 'Daniel Okoye',
      date: '2026-12-09',
      start: 8,
      duration: 2,
      status: 'Assigned'
    }

  ];

  jobs: ScheduleJob[] = this.initialJobs.map(
    job => ({ ...job })
  );

  // DATE HELPERS

  toISODate(date: Date): string {

    const year = date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, '0');

    const day = String(
      date.getDate()
    ).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  formatShortDate(date: Date): string {

    const weekday = date.toLocaleDateString(
      'en-GB',
      { weekday: 'short' }
    );

    const month = date.toLocaleDateString(
      'en-GB',
      { month: 'short' }
    );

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

  // CURRENT DATE LABEL

  get currentDateLabel(): string {

    if (this.currentView === 'day') {
      return this.formatShortDate(this.currentDate);
    }

    const weekDates = this.weekDates;

    return `${this.formatShortDate(weekDates[0])} – ${this.formatShortDate(weekDates[6])}`;
  }

  // WEEK DATES

  get weekDates(): Date[] {

    return Array.from(
      { length: 7 },
      (_, index) => this.addDays(this.currentDate, index)
    );
  }

  // DAY JOBS

  get dayJobs(): ScheduleJob[] {

    const date = this.toISODate(this.currentDate);

    return this.jobs.filter(
      job => job.date === date
    );
  }

  // WEEK JOBS

  get weekJobs(): ScheduleJob[] {

    const dates = new Set(
      this.weekDates.map(date => this.toISODate(date))
    );

    return this.jobs.filter(
      job => dates.has(job.date)
    );
  }

  // UNASSIGNED COUNT

  get unassignedCount(): number {

    const visibleJobs =
      this.currentView === 'day'
        ? this.dayJobs
        : this.weekJobs;

    return visibleJobs.filter(
      job => job.staff === 'Unassigned'
    ).length;
  }

  // STATUS FILTER

  get visibleJobs(): ScheduleJob[] {

    const jobs =
      this.currentView === 'day'
        ? this.dayJobs
        : this.weekJobs;

    if (!this.activeLegendStatus) {
      return jobs;
    }

    return jobs.filter(
      job => job.status === this.activeLegendStatus
    );
  }

  // NAVIGATION

  previousDate(): void {

    this.currentDate = this.addDays(
      this.currentDate,
      this.currentView === 'day' ? -1 : -7
    );
  }

  nextDate(): void {

    this.currentDate = this.addDays(
      this.currentDate,
      this.currentView === 'day' ? 1 : 7
    );
  }

  goToToday(): void {

    this.currentDate = new Date(2026, 11, 6);
  }

  // VIEW TOGGLE

  setView(view: 'day' | 'week'): void {

    this.currentView = view;
  }

  // STATUS FILTER

  toggleStatusFilter(status: string): void {

    this.activeLegendStatus =
      this.activeLegendStatus === status
        ? null
        : status;
  }

  // DAY ROW JOBS

  getJobsForStaff(staff: string): ScheduleJob[] {

    return this.dayJobs.filter(
      job => job.staff === staff
    );
  }

  // WEEK ROW JOBS

  getJobsForStaffOnDate(
    staff: string,
    date: Date
  ): ScheduleJob[] {

    return this.weekJobs
      .filter(
        job =>
          job.staff === staff &&
          job.date === this.toISODate(date)
      )
      .sort(
        (a, b) => a.start - b.start
      );
  }

  // JOB POSITION

  getJobLeft(start: number): number {

    return ((start - 7) / 12) * 100;
  }

  getJobWidth(duration: number): number {

    return (duration / 12) * 100;
  }

  // JOB FILTER STYLE

  isJobDimmed(job: ScheduleJob): boolean {

    return !!(
      this.activeLegendStatus &&
      job.status !== this.activeLegendStatus
    );
  }

  // OPEN CREATE MODAL

  openCreateModal(
    staff = 'Unassigned',
    hour = 9
  ): void {

    this.editingJobId = null;

    this.modalTitle = 'Schedule new job';

    this.formJob = {
      title: '',
      staff,
      status: staff === 'Unassigned'
        ? 'Created'
        : 'Assigned',
      start: hour,
      duration: 2
    };

    this.showJobModal = true;
  }

  // OPEN EDIT MODAL

  openEditModal(job: ScheduleJob): void {

    this.editingJobId = job.id;

    this.modalTitle = `Edit ${job.id}`;

    this.formJob = {
      title: job.title,
      staff: job.staff,
      status: job.status,
      start: job.start,
      duration: job.duration
    };

    this.showJobModal = true;
  }

  // CLOSE MODAL

  closeJobModal(): void {

    this.showJobModal = false;
  }

  // SAVE JOB

  saveJob(): void {

    const title = this.formJob.title.trim();

    if (!title) {
      return;
    }

    const start = Number(this.formJob.start);

    const duration = Math.max(
      1,
      Math.min(
        Number(this.formJob.duration),
        19 - start
      )
    );

    const staff = this.formJob.staff;

    const status =
      staff === 'Unassigned'
        ? 'Created'
        : this.formJob.status;

    if (this.editingJobId) {

      const job = this.jobs.find(
        item => item.id === this.editingJobId
      );

      if (job) {

        job.title = title;
        job.staff = staff;
        job.status = status;
        job.start = start;
        job.duration = duration;
      }

    } else {

      this.jobs.push({

        id: `J-${this.nextJobNum++}`,

        title,

        staff,

        date: this.toISODate(this.currentDate),

        start,

        duration,

        status

      });

    }

    this.closeJobModal();
  }

  // DRAG START

  startDrag(jobId: string): void {

    this.draggedJobId = jobId;
  }

  // DROP JOB

  dropJob(staff: string, hour: number): void {

    if (!this.draggedJobId) {
      return;
    }

    const job = this.jobs.find(
      item => item.id === this.draggedJobId
    );

    if (job) {

      job.staff = staff;

      job.start = Math.min(
        hour,
        19 - job.duration
      );

      if (staff === 'Unassigned') {
        job.status = 'Created';
      }

      else if (job.status === 'Created') {
        job.status = 'Assigned';
      }

      job.date = this.toISODate(this.currentDate);
    }

    this.draggedJobId = null;
  }

  // RESET DEMO

  resetDemo(): void {

    this.jobs = this.initialJobs.map(
      job => ({ ...job })
    );

    this.currentView = 'day';

    this.currentDate = new Date(2026, 11, 6);

    this.activeLegendStatus = null;

    this.nextJobNum = 1019;

    this.closeJobModal();
  }

}