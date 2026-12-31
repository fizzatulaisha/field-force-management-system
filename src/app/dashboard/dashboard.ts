import {
  Component,
  EventEmitter,
  OnInit,
  OnDestroy,
  Output,
  ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Jobs } from '../jobs/jobs';
import { Schedule } from '../schedule/schedule';
import { LiveMap } from '../live-map/live-map';
import { Staff } from '../staff/staff';
import { Customers } from '../customers/customers';
import { Sites } from '../sites/sites';
import { ApiService } from '../services/api.service';

interface Job {
  id: string;
  rawId?: number | string;
  title: string;
  staff: string;
  time: string;
  status: string;
  overdue?: boolean;
}

interface Activity {
  title: string;
  meta: string;
  time: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, Jobs, Schedule, LiveMap, Staff, Customers, Sites],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit, OnDestroy {
  @Output('logout') logoutEmitter = new EventEmitter<void>();

  userName = 'User';
  firstName = 'User';
  userRole = 'Administrator';
  userAvatar = 'U';

  activeTab = 'Dashboard';
  activeFilter: string | null = null;

  showDemoPopover = false;
  showCreateModal = false;

  newJobTitle = '';
  newJobStaff = 'Unassigned';
  newJobTime = '16:00–18:00';

  nextJobNumber = 1018;
  selectedDemoRole = 'admin';

  state: 'loading' | 'ready' | 'empty' | 'error' = 'loading';
  errorMessage = '';
  statusNotice = 'Job status updates (/api/jobs/{id}/status) and dashboard stats are pending on backend.';

  jobs: Job[] = [];
  activities: Activity[] = [];

  statusOrder = ['Created', 'Assigned', 'Started', 'Completed'];

  private refreshTimer: ReturnType<typeof setInterval> | null = null;
  private isLoadingJobs = false;

  private readonly onVisibilityOrFocus = () => {
    if (document.visibilityState === 'visible') {
      this.loadDashboardJobs(true);
    }
  };

  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef
  ) {}

 get completedCount(): number {
  return this.jobs.filter(
    job => String(job.status).trim().toUpperCase() === 'COMPLETED'
  ).length;
}
  get inProgressCount(): number {
    return this.jobs.filter(job => job.status === 'Started').length;
  }

  get overdueCount(): number {
    return this.jobs.filter(job => Boolean(job.overdue)).length;
  }

  get unassignedCount(): number {
    return this.jobs.filter(job => job.staff === 'Unassigned').length;
  }

  get filteredJobs(): Job[] {
    if (this.activeFilter === 'Completed' || this.activeFilter === 'Started') {
      return this.jobs.filter(job => job.status === this.activeFilter);
    }
    if (this.activeFilter === 'Unassigned') {
      return this.jobs.filter(job => job.staff === 'Unassigned');
    }
    if (this.activeFilter === 'Overdue') {
      return this.jobs.filter(job => Boolean(job.overdue));
    }
    return this.jobs;
  }

  ngOnInit(): void {
    this.loadSessionProfile();
    this.loadDashboardJobs(false);
    this.startAutoRefresh();
  }

  ngOnDestroy(): void {
    this.stopAutoRefresh();
  }

  private startAutoRefresh(): void {
    this.stopAutoRefresh();

    this.refreshTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.loadDashboardJobs(true);
      }
    }, 20000);

    document.addEventListener('visibilitychange', this.onVisibilityOrFocus);
    window.addEventListener('focus', this.onVisibilityOrFocus);
  }

  private stopAutoRefresh(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
    document.removeEventListener('visibilitychange', this.onVisibilityOrFocus);
    window.removeEventListener('focus', this.onVisibilityOrFocus);
  }

  private readSession(): { role: string; userId: string } {
    let role = (localStorage.getItem('role') ?? '').trim();
    let userId = (localStorage.getItem('userId') ?? '').trim();

    try {
      const saved = JSON.parse(localStorage.getItem('fieldflow_session') || 'null');
      if (saved) {
        if (!role) role = String(saved.role ?? '').trim();
        if (!userId) userId = String(saved.userId ?? saved.id ?? '').trim();
      }
    } catch {
      // Invalid saved session
    }

    return { role, userId };
  }

  private loadSessionProfile(): void {
    try {
      const saved = JSON.parse(localStorage.getItem('fieldflow_session') || 'null');
      if (saved) {
        const fullName = String(saved.fullName || saved.email || 'User').trim();
        const role = String(saved.role || 'Administrator');
        this.userName = fullName;
        this.firstName = fullName.split(' ')[0] || 'User';
        this.userRole = role;
        this.userAvatar = this.buildInitials(fullName);
        this.selectedDemoRole =
          role === 'Planner' ? 'planner' : role === 'Field Staff' ? 'staff' : 'admin';
      }
    } catch {
      // Invalid saved session
    }
  }

  private buildInitials(name: string): string {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase() || 'U';
  }

  private formatTimeRange(startRaw?: unknown, endRaw?: unknown, fallback?: unknown): string {
    const toHhMm = (val: unknown): string => {
      if (!val) return '';
      const s = String(val);
      if (s.includes('T')) return (s.split('T')[1] ?? '').slice(0, 5);
      return s.slice(0, 5);
    };

    const start = toHhMm(startRaw);
    const end = toHhMm(endRaw);
    if (start && end) return `${start}–${end}`;
    if (start) return start;
    return String(fallback ?? '—');
  }

  loadDashboardJobs(silent = false): void {
    if (this.isLoadingJobs) return;
    this.isLoadingJobs = true;

    const shouldShowLoadingState = !silent && !this.showCreateModal;
    if (shouldShowLoadingState) {
      this.state = 'loading';
      this.errorMessage = '';
    }

    const { role, userId } = this.readSession();
    const normalizedRole = role.toUpperCase();

    if ((normalizedRole === 'FIELD_STAFF' || normalizedRole === 'STAFF' || normalizedRole === 'FIELD STAFF') && !userId) {
      this.isLoadingJobs = false;
      this.jobs = [];
      this.activities = [];
      this.state = 'error';
      this.errorMessage = 'Missing userId in session. Please log in again.';
      this.cdr.detectChanges();
      return;
    }

    this.apiService.getJobs(role, userId, {
      date: new Date().toISOString().slice(0, 10),
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 6 * 86400000).toISOString().slice(0, 10)
    }).subscribe({
      next: (res) => {
        const list = Array.isArray(res)
          ? res
          : Array.isArray((res as any)?.items)
          ? (res as any).items
          : Array.isArray((res as any)?.data)
          ? (res as any).data
          : [];

        this.jobs = list.map((raw: any, idx: number) => {
          const rawId = raw?.jobId ?? raw?.id ?? idx + 1;
          const assignedTo = raw?.assignedTo;
          const staffName =
            (assignedTo && typeof assignedTo === 'object'
              ? assignedTo?.fullName ?? assignedTo?.name ?? assignedTo?.email
              : '') ||
            raw?.assignedStaffName ||
            raw?.staffName ||
            raw?.staff?.fullName ||
            raw?.staff?.name ||
            (assignedTo ? `Staff #${assignedTo}` : 'Unassigned');

          const status = String(raw?.status ?? 'Created');
          const scheduledEnd = raw?.scheduledEnd ? new Date(raw.scheduledEnd) : null;
          const isOverdue =
            scheduledEnd !== null &&
            !Number.isNaN(scheduledEnd.getTime()) &&
            scheduledEnd < new Date() &&
            !['Completed', 'Failed'].includes(status);

          return {
            id: `J-${rawId}`,
            rawId,
            title: String(raw?.title ?? 'Untitled job'),
            staff: String(staffName || 'Unassigned'),
            time: this.formatTimeRange(raw?.scheduledStart, raw?.scheduledEnd, raw?.timeSlot ?? raw?.time),
            status,
            overdue: isOverdue
          };
        });

        this.activities = this.jobs.slice(0, 6).map(j => ({
          title: `Job ${j.status.toLowerCase()}`,
          meta: `${j.id} · ${j.title} · ${j.staff}`,
          time: this.getCurrentTimestamp()
        }));

        this.state = this.jobs.length > 0 ? 'ready' : 'empty';
        this.errorMessage = '';
        this.isLoadingJobs = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.isLoadingJobs = false;
        if (!silent && this.jobs.length === 0) {
          this.jobs = [];
          this.activities = [];
          this.state = 'error';
          this.errorMessage =
            err.status === 0
              ? 'Cannot reach backend API (http://localhost:5052).'
              : 'Unable to load dashboard jobs.';
        }
        this.cdr.detectChanges();
      }
    });
  }

  resetData(): void {
    this.activeFilter = null;
    this.loadDashboardJobs(false);
  }

  changeDemoRole(roleKey: string): void {
    const profiles: Record<string, { role: string; fullName: string; email: string; userId: number }> = {
      admin: { role: 'Administrator', fullName: 'Test Admin', email: 'admin@fieldflow.demo', userId: 1 },
      planner: { role: 'Planner', fullName: 'Jordan Lee', email: 'planner@fieldflow.demo', userId: 3 },
      staff: { role: 'Field Staff', fullName: 'Maya Rivera', email: 'maya@fieldflow.demo', userId: 2 }
    };
    const key = (roleKey || '').toLowerCase();
    const profile = profiles[key] || profiles['admin'];

    try {
      const existing = JSON.parse(localStorage.getItem('fieldflow_session') || '{}') || {};
      const nextSession = { ...existing, ...profile };
      localStorage.setItem('fieldflow_session', JSON.stringify(nextSession));
      localStorage.setItem('role', profile.role);
      localStorage.setItem('userId', String(profile.userId));
    } catch {
      // ignore storage errors in restricted contexts
    }

    this.selectedDemoRole = key === 'planner' || key === 'staff' ? key : 'admin';
    this.showDemoPopover = false;
    this.loadSessionProfile();
    this.loadDashboardJobs(false);
  }

  toggleDemoPopover(): void {
    this.showDemoPopover = !this.showDemoPopover;
  }

  selectTab(tab: string): void {
    this.activeTab = tab;
  }

  setFilter(filter: string): void {
    this.activeFilter = this.activeFilter === filter ? null : filter;
  }

  clearFilter(): void {
    this.activeFilter = null;
  }

  getStatusClass(status: string): string {
    const classes: Record<string, string> = {
      Completed: 'status-completed',
      Started: 'status-started',
      Assigned: 'status-assigned',
      Created: 'status-created',
      Overdue: 'status-overdue'
    };
    return classes[status] || 'status-created';
  }

  advanceJobStatus(_job: Job): void {
    this.statusNotice = 'Status update endpoint (/api/jobs/{id}/status) is not available on backend yet.';
  }

  getCurrentTimestamp(): string {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const day = now.getDate();
    const month = now.toLocaleString('en-US', { month: 'short' });
    return `${day} ${month}, ${hours}:${minutes}`;
  }

  openCreateModal(): void {
    this.showCreateModal = true;
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
    this.newJobTitle = '';
    this.newJobStaff = 'Unassigned';
    this.newJobTime = '16:00–18:00';
  }

  createJob(): void {
    const title = (this.newJobTitle || '').trim();
    if (!title) {
      this.statusNotice = 'Please enter a job title.';
      return;
    }
    const payload: Record<string, unknown> = {
      title,
      siteId: 1,
      timeWindow: this.newJobTime || '09:00-11:00',
      staffName: this.newJobStaff || 'Unassigned',
      priority: 'MEDIUM',
      status: 'Created'
    };
    this.apiService.createJob(payload).subscribe({
      next: () => {
        this.statusNotice = `Created job ${title}.`;
        this.closeCreateModal();
        this.loadDashboardJobs(true);
      },
      error: () => {
        this.statusNotice = 'Failed to create job. Please try again.';
      }
    });
  }

  resetDemo(): void {
    this.showDemoPopover = false;
    this.resetData();
  }

  logout(): void {
    this.stopAutoRefresh();
    localStorage.removeItem('fieldflow_session');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    localStorage.removeItem('token');
    this.logoutEmitter.emit();
  }
}