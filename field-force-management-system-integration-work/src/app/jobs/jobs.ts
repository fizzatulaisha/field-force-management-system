import { Component, OnInit, ChangeDetectorRef, NgZone, ApplicationRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService } from '../services/api.service';

interface Job {
  id: string;
  rawId?: number | string;
  title: string;
  customer: string;
  site: string;
  staff: string;
  staffId?: number | string;
  isoDate: string;
  time: string;
  priority: string;
  status: string;
}

interface StaffOption {
  id: string;
  name: string;
}

@Component({
  selector: 'app-jobs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './jobs.html',
  styleUrl: './jobs.css'
})
export class Jobs implements OnInit {
  jobs: Job[] = [];
  nextJobNum = 1018;

  state: 'loading' | 'ready' | 'empty' | 'error' = 'loading';
  errorMessage = '';
  actionMessage = '';
  isSaving = false;

  searchText = '';
  scopeFilter = 'all';
  statusFilter = 'all';
  priorityFilter = 'all';
  staffFilter = 'all';
  dateFilter = '';

  showJobModal = false;
  showViewModal = false;
  showAssignModal = false;

  editingJobId = '';
  selectedJob: Job | null = null;
  selectedStaffId = '';

  newJob: Job = this.emptyJob();

  staffMembers: string[] = ['Unassigned'];
  staffOptions: StaffOption[] = [];
  siteOptions: Array<{ id: number; name: string; address: string; customerName: string }> = [];

  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private appRef: ApplicationRef
  ) {}

  ngOnInit(): void {
    this.loadJobs();
    this.loadUsers();
    this.loadSiteOptions();
  }

  emptyJob(): Job {
    return {
      id: '',
      title: '',
      customer: '',
      site: '',
      staff: 'Unassigned',
      isoDate: new Date().toISOString().slice(0, 10),
      time: '09:00–11:00',
      priority: 'Medium',
      status: 'Created'
    };
  }

  private getSessionRoleAndUserId(): { role: string; userId: string } {
    let role = (localStorage.getItem('role') ?? '').trim();
    let userId = (localStorage.getItem('userId') ?? '').trim();

    try {
      const raw = localStorage.getItem('fieldflow_session');
      const saved = raw ? JSON.parse(raw) : null;
      const userObj = saved?.user ?? saved;

      if (!role) {
        role = String(userObj?.role ?? userObj?.Role ?? saved?.role ?? saved?.Role ?? '').trim();
      }
      if (!userId) {
        const rawId = userObj?.userId ?? userObj?.id ?? userObj?.UserId ?? saved?.userId ?? saved?.id ?? saved?.UserId ?? '';
        userId = String(rawId).trim();
      }
    } catch {
      // Ignore malformed session JSON
    }

    return { role, userId };
  }

  loadJobs(): void {
    this.state = 'loading';
    this.errorMessage = '';

    const { role, userId } = this.getSessionRoleAndUserId();
    const normalizedRole = role.toUpperCase();

    if ((normalizedRole === 'FIELD_STAFF' || normalizedRole === 'STAFF') && !userId) {
      this.state = 'error';
      this.errorMessage = 'Missing userId in session. Please log in again.';
      this.cdr.detectChanges();
      return;
    }

    this.apiService.getJobs(role, userId, { date: new Date().toISOString().slice(0, 10), startDate: new Date().toISOString().slice(0, 10), endDate: new Date(Date.now() + 6 * 86400000).toISOString().slice(0, 10) }).subscribe({
      next: (res) => {
        const list = this.extractArray(res);
        this.jobs = list.map((item, idx) => this.mapJob(item, idx));
        this.state = this.jobs.length > 0 ? 'ready' : 'empty';
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.state = 'error';
        this.errorMessage =
          err.status === 0
            ? 'Cannot reach backend API (http://localhost:5052).'
            : 'Failed to load jobs from server.';
        this.cdr.detectChanges();
      }
    });
  }

  loadSiteOptions(): void {
    this.apiService.getSites().subscribe({
      next: (res) => {
        const list = this.extractArray(res);
        this.siteOptions = list.map((site: any) => ({
          id: Number(site?.siteId ?? site?.id),
          name: String(site?.siteName ?? site?.name ?? ''),
          address: String(site?.address ?? ''),
          customerName: String(site?.customerName ?? '')
        })).filter((site: { id: number }) => Number.isFinite(site.id) && site.id > 0);
      },
      error: () => { this.siteOptions = []; }
    });
  }

  loadUsers(): void {
    this.apiService.getUsers().subscribe({
      next: (res) => {
        const list = this.extractArray(res);
        const mapped: StaffOption[] = list
          .filter((u: any) => String(u?.role ?? '').toUpperCase() === 'FIELD_STAFF' && u?.isActive !== false)
          .map((u: any) => ({
            id: String(u?.userId ?? u?.id ?? ''),
            name: String(u?.fullName ?? u?.name ?? u?.email ?? '').trim()
          }))
          .filter(u => u.name.length > 0 && u.id.length > 0);

        this.staffOptions = mapped;
        this.staffMembers = ['Unassigned', ...mapped.map(m => m.name)];
        this.loadJobs();
        this.cdr.detectChanges();
      },
      error: () => {
        this.staffOptions = [];
        this.staffMembers = ['Unassigned'];
      }
    });
  }

  private extractArray(res: unknown): any[] {
    if (Array.isArray(res)) return res;
    if (res && typeof res === 'object') {
      const obj = res as Record<string, unknown>;
      for (const key of ['items', 'data', 'jobs', 'users', 'results']) {
        if (Array.isArray(obj[key])) return obj[key] as any[];
      }
    }
    return [];
  }

  private formatTimeRange(startRaw?: unknown, endRaw?: unknown, fallback?: unknown): string {
    const formatPart = (val: unknown): string => {
      if (!val) return '';
      const str = String(val);
      if (str.includes('T')) {
        const parsed = new Date(str);
        if (!Number.isNaN(parsed.getTime())) {
          return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        }
      }
      return str.slice(0, 5);
    };

    const start = formatPart(startRaw);
    const end = formatPart(endRaw);

    if (start && end) return `${start}–${end}`;
    if (start) return start;
    return String(fallback ?? '—');
  }

  private mapJob(raw: any, idx: number): Job {
    const rawId = raw?.jobId ?? raw?.id ?? idx + 1;
    const idStr = typeof rawId === 'string' && rawId.startsWith('J-') ? rawId : `J-${rawId}`;

    const assignedTo = raw?.assignedTo;
    const staffId =
      assignedTo && typeof assignedTo === 'object'
        ? assignedTo?.id ?? assignedTo?.userId ?? assignedTo?.staffId
        : assignedTo ?? raw?.assignedUserId ?? raw?.staffId;

    const staffName =
      (assignedTo && typeof assignedTo === 'object'
        ? assignedTo?.fullName ?? assignedTo?.name ?? assignedTo?.email
        : '') ||
      raw?.assignedStaffName ||
      raw?.staffName ||
      raw?.staff?.fullName ||
      raw?.staff?.name ||
      (typeof raw?.staff === 'string' ? raw.staff : '') ||
      (staffId ? `Staff #${staffId}` : 'Unassigned');

    const scheduledStart = raw?.scheduledStart ?? raw?.scheduledDate ?? raw?.isoDate ?? raw?.date ?? '';
    const scheduledEnd = raw?.scheduledEnd;
    const startStr = String(scheduledStart);
    const isoDate = startStr.includes('T') ? startStr.split('T')[0] : startStr;

    return {
      id: idStr,
      rawId,
      title: String(raw?.title ?? 'Untitled job'),
      customer: String(raw?.customerName ?? raw?.customer?.name ?? raw?.customer ?? '—'),
      site: String(raw?.siteName ?? raw?.site?.name ?? raw?.site ?? '—'),
      staff: String(staffName || 'Unassigned'),
      staffId,
      isoDate,
      time: this.formatTimeRange(scheduledStart, scheduledEnd, raw?.timeSlot ?? raw?.time),
      priority: String(raw?.priority ?? 'MEDIUM').toLowerCase().replace(/^./, c => c.toUpperCase()),
      status: String(raw?.status ?? 'CREATED').toLowerCase().replace(/^./, c => c.toUpperCase())
    };
  }

  get filteredJobs(): Job[] {
    const q = this.searchText.trim().toLowerCase();

    return this.jobs.filter(job => {
      const haystack =
        `${job.id} ${job.title} ${job.customer} ${job.site} ${job.staff}`.toLowerCase();

      if (q && !haystack.includes(q)) return false;
      if (this.scopeFilter === 'unassigned' && job.staff !== 'Unassigned') return false;
      if (this.scopeFilter === 'assigned' && job.staff === 'Unassigned') return false;
      if (this.scopeFilter === 'today' && job.isoDate !== '2026-12-06') return false;
      if (this.statusFilter !== 'all' && job.status !== this.statusFilter) return false;
      if (this.priorityFilter !== 'all' && job.priority !== this.priorityFilter) return false;
      if (this.staffFilter !== 'all' && job.staff !== this.staffFilter) return false;
      if (this.dateFilter && job.isoDate !== this.dateFilter) return false;

      return true;
    });
  }

  formatDisplayDate(isoDate: string): string {
    if (!isoDate) return '—';

    const [year, month, day] = isoDate.split('-').map(Number);
    if (!year || !month || !day) return isoDate;

    const date = new Date(year, month - 1, day);
    const weekday = date.toLocaleDateString('en-GB', { weekday: 'short' });
    const monthName = date.toLocaleDateString('en-GB', { month: 'short' });

    return `${weekday} ${day} ${monthName}`;
  }

  getPriorityDotClass(priority: string): string {
    return {
      Low: 'prio-low',
      Normal: 'prio-normal',
      High: 'prio-high',
      Urgent: 'prio-urgent'
    }[priority] || 'prio-normal';
  }

  getStatusClass(status: string): string {
    return {
      Assigned: 'status-assigned',
      Created: 'status-created',
      Started: 'status-started',
      Completed: 'status-completed',
      Failed: 'status-failed'
    }[status] || 'status-created';
  }

  openCreateModal(): void {
    this.editingJobId = '';
    this.newJob = this.emptyJob();
    this.showJobModal = true;
  }

  openEditModal(job: Job): void {
    this.editingJobId = job.id;
    this.newJob = { ...job };
    this.showJobModal = true;
  }

  closeJobModal(): void {
    this.showJobModal = false;
    this.editingJobId = '';
  }

  saveJob(): void {
    const title = (this.newJob.title || '').trim();
    if (!title) {
      this.actionMessage = 'Please enter a job title.';
      this.cdr.detectChanges();
      return;
    }
    const matchedStaff = this.staffOptions.find(s => s.name === this.newJob.staff);
    const scheduledDate = (this.newJob.isoDate || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const timeWindow = this.newJob.time || '09:00-11:00';
    const [rawStart, rawEnd] = timeWindow.split(/\s*(?:-|–|—|to)\s*/i);
    const toMinutes = (token: string | undefined, fallback: number): number => {
      if (!token) return fallback;
      const cleaned = token.trim().toUpperCase();
      const ampm = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/);
      if (ampm) {
        let h = Number(ampm[1]);
        const m = Number(ampm[2] ?? '0');
        if (ampm[3] === 'PM' && h < 12) h += 12;
        if (ampm[3] === 'AM' && h === 12) h = 0;
        return h * 60 + m;
      }
      const h24 = cleaned.match(/^(\d{1,2}):(\d{2})$/);
      return h24 ? Number(h24[1]) * 60 + Number(h24[2]) : fallback;
    };
    const startMin = toMinutes(rawStart, 9 * 60);
    const endMin = toMinutes(rawEnd, startMin + 120);
    const [y, mo, d] = scheduledDate.split('-').map(Number);
    const base = (y && mo && d) ? new Date(y, mo - 1, d, 0, 0, 0, 0) : new Date();
    const startDt = new Date(base.getTime() + startMin * 60000);
    let endDt = new Date(base.getTime() + endMin * 60000);
    if (endDt.getTime() <= startDt.getTime()) {
      endDt = new Date(endDt.getTime() + 24 * 60 * 60 * 1000);
    }
    const pad = (n: number) => String(n).padStart(2, '0');
    const toIso = (dt: Date) => dt.toISOString();
    const matchedSite = this.siteOptions.find(site =>
      site.address.trim().toLowerCase() === this.newJob.site.trim().toLowerCase() ||
      site.name.trim().toLowerCase() === this.newJob.site.trim().toLowerCase()
    );
    if (!matchedSite) {
      this.actionMessage = 'Select an existing site address/name from the Sites section before creating a job.';
      this.cdr.detectChanges();
      return;
    }
    const payload: Record<string, unknown> = {
      title,
      siteId: matchedSite.id,
      scheduledDate,
      timeWindow,
      scheduledStart: toIso(startDt),
      scheduledEnd: toIso(endDt),
      priority: ({ LOW: 'LOW', NORMAL: 'MEDIUM', MEDIUM: 'MEDIUM', HIGH: 'HIGH', URGENT: 'URGENT' }[String(this.newJob.priority || 'MEDIUM').trim().toUpperCase()] ?? 'MEDIUM'),
      status: this.newJob.status || 'Created',
      assignedTo: matchedStaff ? Number(matchedStaff.id) : null
    };
    this.isSaving = true;
    this.actionMessage = '';
    const wasEditing = Boolean(this.editingJobId);
    const request = wasEditing
      ? this.apiService.updateJob(Number(String(this.editingJobId).replace(/\D+/g, '')), payload)
      : this.apiService.createJob(payload);
    request.subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.isSaving = false;
          this.closeJobModal();
          this.actionMessage = wasEditing ? `Updated job "${title}".` : `Created job "${title}".`;
          this.cdr.detectChanges();
          this.loadJobs();
        });
      },
      error: (err: HttpErrorResponse) => {
        this.ngZone.run(() => {
          this.isSaving = false;
          this.actionMessage = err.status === 400
            ? 'Invalid job details (400). Please check required fields.'
            : wasEditing
              ? 'Failed to update job. Only created or assigned jobs can be edited.'
              : 'Failed to create job. Please try again.';
          this.cdr.detectChanges();
        });
      }
    });
  }

  openViewModal(job: Job): void {
    this.selectedJob = job;
    this.showViewModal = true;
  }

  openAssignModal(job: Job): void {
    this.selectedJob = job;
    this.selectedStaffId = job.staffId ? String(job.staffId) : '';
    this.showAssignModal = true;
  }

  confirmAssignment(newStaff: string): void {
    if (!this.selectedJob || this.isSaving) return;

    const matched = this.staffOptions.find(s => s.name === newStaff);
    const targetJob = this.selectedJob;
    if (newStaff === 'Unassigned' && targetJob.staff !== 'Unassigned') {
      this.actionMessage = 'An assigned job cannot be unassigned through this workflow. Create a new job or contact the planner administrator.';
      return;
    }
    const jobId = targetJob.rawId ?? (Number(String(targetJob.id).replace(/\D+/g, '')) || targetJob.id);

    if (!matched && newStaff !== 'Unassigned') {
      this.actionMessage = 'Please select a valid staff member from the backend list.';
      return;
    }

    this.isSaving = true;
    this.actionMessage = '';

    this.apiService.assignJob(jobId, matched ? matched.id : '', this.resolveSessionUserId()).subscribe({
      next: () => {
        this.ngZone.run(() => {
          const nextStaffId: string | number | undefined = matched ? matched.id : undefined;
          const nextStatus = matched ? 'Assigned' : 'Created';
          this.jobs = this.jobs.map(item =>
            (item.rawId ?? item.id) === jobId || item.id === targetJob.id
              ? { ...item, staff: newStaff, staffId: nextStaffId, status: nextStatus }
              : item
          );
          this.isSaving = false;
          this.showAssignModal = false;
          this.selectedJob = null;
          this.actionMessage = `Assigned ${targetJob.id} to ${newStaff}.`;
          this.cdr.markForCheck();
          this.cdr.detectChanges();
          const successBanner = this.actionMessage;
          this.loadJobs();
          this.actionMessage = successBanner;
          this.cdr.detectChanges();
        });
      },
      error: (err: HttpErrorResponse) => {
        this.ngZone.run(() => {
          this.isSaving = false;
          if (err.status === 409) {
            this.actionMessage = 'Conflict (409): job state or assignment conflicts on the server.';
          } else {
            this.actionMessage = 'Failed to assign job. Please try again.';
          }
          this.cdr.markForCheck();
          this.cdr.detectChanges();
        });
      }
    });
  }

  resetDemo(): void {
    this.clearFilters();
    this.actionMessage = '';
    this.loadJobs();
  }

  clearFilters(): void {
    this.searchText = '';
    this.scopeFilter = 'all';
    this.statusFilter = 'all';
    this.priorityFilter = 'all';
    this.staffFilter = 'all';
    this.dateFilter = '';
  }
  private resolveSessionUserId(): number {
    try {
      const raw = localStorage.getItem('fieldflow_session');
      const saved = raw ? JSON.parse(raw) : null;
      const u = saved?.user ?? saved;
      const id = Number(u?.userId ?? u?.id ?? 1);
      return Number.isFinite(id) && id > 0 ? id : 1;
    } catch {
      return 1;
    }
  }
}
