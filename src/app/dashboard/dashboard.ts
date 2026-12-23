import { Component, EventEmitter, OnInit, Output, ChangeDetectorRef } from '@angular/core';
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
export class Dashboard implements OnInit {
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

  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef
  ) {}

  get completedCount(): number {
    return this.jobs.filter(job => job.status === 'Completed').length;
  }

  get inProgressCount(): number {
    return this.jobs.filter(job => job.status === 'Started').length;
  }

  get overdueCount(): number {
    return this.jobs.filter(job => job.status === 'Overdue').length;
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
      return this.jobs.filter(job => job.status === 'Overdue');
    }
    return this.jobs;
  }

  ngOnInit(): void {
    this.loadSessionProfile();
    this.loadDashboardJobs();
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

  loadDashboardJobs(): void {
    this.state = 'loading';
    this.errorMessage = '';

    this.apiService.getJobs().subscribe({
      next: (res) => {
        const list = Array.isArray(res)
          ? res
          : Array.isArray((res as any)?.items)
          ? (res as any).items
          : Array.isArray((res as any)?.data)
          ? (res as any).data
          : [];

        this.jobs = list.map((raw: any, idx: number) => ({
          id: `J-${raw?.id ?? raw?.jobId ?? idx + 1}`,
          rawId: raw?.id ?? raw?.jobId,
          title: String(raw?.title ?? 'Untitled job'),
          staff: String(
            raw?.assignedStaffName ??
              raw?.staffName ??
              raw?.staff?.fullName ??
              raw?.staff?.name ??
              'Unassigned'
          ),
          time: String(raw?.timeSlot ?? raw?.time ?? '—'),
          status: String(raw?.status ?? 'Created')
        }));

        this.activities = this.jobs.slice(0, 6).map(j => ({
          title: `Job ${j.status.toLowerCase()}`,
          meta: `${j.id} · ${j.title} · ${j.staff}`,
          time: this.getCurrentTimestamp()
        }));

        this.state = this.jobs.length > 0 ? 'ready' : 'empty';
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.jobs = [];
        this.activities = [];
        this.state = 'error';
        this.errorMessage =
          err.status === 0
            ? 'Cannot reach backend API (http://localhost:5052).'
            : 'Unable to load dashboard jobs.';
        this.cdr.detectChanges();
      }
    });
  }

  resetData(): void {
    this.activeFilter = null;
    this.loadDashboardJobs();
  }

  changeDemoRole(_role: string): void {
    this.loadSessionProfile();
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
    this.statusNotice = 'Create job endpoint is not wired yet; refreshing live jobs.';
    this.closeCreateModal();
    this.loadDashboardJobs();
  }

  resetDemo(): void {
    this.showDemoPopover = false;
    this.resetData();
  }

  logout(): void {
    localStorage.removeItem('fieldflow_session');
    localStorage.removeItem('token');
    this.logoutEmitter.emit();
  }
}