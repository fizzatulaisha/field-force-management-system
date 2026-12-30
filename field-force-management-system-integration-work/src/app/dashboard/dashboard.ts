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
  staffId?: number;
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
  statusNotice = 'Job progress and status history are saved through the FieldFlow API.';

  jobs: Job[] = [];
  activities: Activity[] = [];
  siteOptions: Array<{ id: number; name: string; address: string }> = [];
  staffOptions: Array<{ id: number; name: string }> = [];

  statusOrder = ['Created', 'Assigned', 'Started', 'Completed', 'Failed'];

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
    this.loadMasterData();
    this.loadDashboardJobs();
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
      if (s.includes('T')) {
        const parsed = new Date(s);
        if (!Number.isNaN(parsed.getTime())) {
          return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        }
      }
      return s.slice(0, 5);
    };

    const start = toHhMm(startRaw);
    const end = toHhMm(endRaw);
    if (start && end) return `${start}–${end}`;
    if (start) return start;
    return String(fallback ?? '—');
  }

  private displayJobStatus(statusRaw: unknown, scheduledEndRaw: unknown): string {
    const status = String(statusRaw ?? 'CREATED').toUpperCase();
    if (status === 'CREATED') return 'Created';
    if (status === 'ASSIGNED') return 'Assigned';
    if (status === 'STARTED') {
      const end = scheduledEndRaw ? new Date(String(scheduledEndRaw)).getTime() : 0;
      return end > 0 && end < Date.now() ? 'Overdue' : 'Started';
    }
    if (status === 'COMPLETED') return 'Completed';
    if (status === 'FAILED') return 'Failed';
    return status;
  }

  private loadMasterData(): void {
    this.apiService.getSites().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : [];
        this.siteOptions = list.map((site: any) => ({
          id: Number(site?.siteId ?? site?.id),
          name: String(site?.siteName ?? ''),
          address: String(site?.address ?? '')
        })).filter(site => site.id > 0);
      },
      error: () => { this.siteOptions = []; }
    });
    this.apiService.getUsers().subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : [];
        this.staffOptions = list
          .filter((user: any) => String(user?.role ?? '').toUpperCase() === 'FIELD_STAFF' && user?.isActive !== false)
          .map((user: any) => ({ id: Number(user?.userId ?? user?.id), name: String(user?.fullName ?? user?.name ?? '') }))
          .filter(staff => staff.id > 0 && staff.name.length > 0);
        this.loadDashboardJobs();
      },
      error: () => { this.staffOptions = []; }
    });
  }

  loadDashboardJobs(): void {
    this.state = 'loading';
    this.errorMessage = '';

    const { role, userId } = this.readSession();
    const normalizedRole = role.toUpperCase();

    if ((normalizedRole === 'FIELD_STAFF' || normalizedRole === 'STAFF' || normalizedRole === 'FIELD STAFF') && !userId) {
      this.jobs = [];
      this.activities = [];
      this.state = 'error';
      this.errorMessage = 'Missing userId in session. Please log in again.';
      this.cdr.detectChanges();
      return;
    }

    const today = new Date();
    const startDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const endDate = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;

    this.apiService.getPlannerJobs(startDate, endDate).subscribe({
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
          const staffId = Number(assignedTo?.userId ?? assignedTo?.id ?? assignedTo ?? NaN);
          const staffName =
            (assignedTo && typeof assignedTo === 'object'
              ? assignedTo?.fullName ?? assignedTo?.name ?? assignedTo?.email
              : '') ||
            raw?.assignedStaffName ||
            raw?.staffName ||
            raw?.staff?.fullName ||
            raw?.staff?.name ||
            this.staffOptions.find(staff => staff.id === staffId)?.name ||
            (Number.isFinite(staffId) ? `Staff #${staffId}` : 'Unassigned');

          return {
            id: `J-${rawId}`,
            rawId,
            staffId: Number.isFinite(staffId) ? staffId : undefined,
            title: String(raw?.title ?? 'Untitled job'),
            staff: String(staffName || 'Unassigned'),
            time: this.formatTimeRange(raw?.scheduledStart, raw?.scheduledEnd, raw?.timeSlot ?? raw?.time),
            status: this.displayJobStatus(raw?.status, raw?.scheduledEnd)
          };
        });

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
    this.loadMasterData();
    this.loadDashboardJobs();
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
      Overdue: 'status-overdue',
      Failed: 'status-failed'
    };
    return classes[status] || 'status-created';
  }

  advanceJobStatus(job: Job): void {
    if (job.status === 'Created') {
      this.statusNotice = 'Assign this job to a field staff member before it can be started.';
      return;
    }
    if (job.status === 'Assigned' && job.rawId !== undefined) {
      const actorId = this.readSession().userId;
      this.apiService.changeJobStatus(Number(job.rawId), 'STARTED', Number(actorId)).subscribe({
        next: () => { this.statusNotice = `${job.id} started.`; this.loadDashboardJobs(); },
        error: () => { this.statusNotice = 'The API rejected this status change. Field staff should start jobs from the field workspace.'; }
      });
      return;
    }
    this.statusNotice = 'Started jobs must be completed or failed from the field workspace with a job report.';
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
    const site = this.siteOptions[0];
    if (!site) {
      this.statusNotice = 'Create a customer site first, then create a job.';
      return;
    }
    const staff = this.staffOptions.find(item => item.name === this.newJobStaff);
    const [startText, endText] = (this.newJobTime || '09:00-11:00').split(/\s*(?:-|–|—|to)\s*/i);
    const toDate = (time: string, fallback: string) => {
      const value = /^\d{1,2}:\d{2}$/.test(time || '') ? time : fallback;
      const [hours, minutes] = value.split(':').map(Number);
      const date = new Date();
      date.setHours(hours, minutes, 0, 0);
      return date;
    };
    const start = toDate(startText, '09:00');
    const end = toDate(endText, '11:00');
    if (end <= start) end.setDate(end.getDate() + 1);
    const payload: Record<string, unknown> = {
      title,
      siteId: site.id,
      scheduledStart: start.toISOString(),
      scheduledEnd: end.toISOString(),
      assignedTo: staff?.id ?? null,
      priority: 'MEDIUM'
    };
    this.apiService.createJob(payload).subscribe({
      next: () => {
        this.statusNotice = `Created job ${title}.`;
        this.closeCreateModal();
        this.loadDashboardJobs();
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
    localStorage.removeItem('fieldflow_session');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    localStorage.removeItem('token');
    this.logoutEmitter.emit();
  }
}