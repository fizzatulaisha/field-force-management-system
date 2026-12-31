
import {
  Component,
  OnInit,
  ChangeDetectorRef,
  NgZone,
  ApplicationRef
} from '@angular/core';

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
  siteId?: number;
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
  sites: any[] = [];

  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private appRef: ApplicationRef
  ) {}

  ngOnInit(): void {
    this.loadJobs();
    this.loadUsers();

    this.apiService.getSites().subscribe({
      next: (res: any) => {
        this.sites = this.extractArray(res);
        this.cdr.detectChanges();
      },
      error: () => {
        this.sites = [];
        this.cdr.detectChanges();
      }
    });
  }

  emptyJob(): Job {
    return {
      id: '',
      title: '',
      customer: '',
      site: '',
      staff: 'Unassigned',
      isoDate: this.getLocalDate(),
      time: '09:00–11:00',
      priority: 'Medium',
      status: 'Created'
    };
  }

  private getLocalDate(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private getSessionRoleAndUserId(): {
    role: string;
    userId: string;
  } {
    let role = (localStorage.getItem('role') ?? '').trim();
    let userId = (localStorage.getItem('userId') ?? '').trim();

    try {
      const raw = localStorage.getItem('fieldflow_session');
      const saved = raw ? JSON.parse(raw) : null;
      const user = saved?.user ?? saved;

      if (!role) {
        role = String(
          user?.role ??
          user?.Role ??
          saved?.role ??
          saved?.Role ??
          ''
        ).trim();
      }

      if (!userId) {
        userId = String(
          user?.userId ??
          user?.id ??
          user?.UserId ??
          saved?.userId ??
          saved?.id ??
          saved?.UserId ??
          ''
        ).trim();
      }
    } catch {
      // Invalid session data
    }

    return { role, userId };
  }

  private resolveSessionUserId(): number {
    const { userId } = this.getSessionRoleAndUserId();
    const id = Number(userId);

    return Number.isInteger(id) && id > 0 ? id : 0;
  }

  private extractArray(res: unknown): any[] {
    if (Array.isArray(res)) {
      return res;
    }

    if (res && typeof res === 'object') {
      const obj = res as Record<string, unknown>;

      for (const key of [
        'items',
        'data',
        'jobs',
        'sites',
        'users',
        'results'
      ]) {
        if (Array.isArray(obj[key])) {
          return obj[key] as any[];
        }
      }
    }

    return [];
  }

  loadJobs(): void {
    this.state = 'loading';
    this.errorMessage = '';

    const { role, userId } = this.getSessionRoleAndUserId();
    const normalizedRole = role.toUpperCase();

    if (
      (normalizedRole === 'FIELD_STAFF' ||
       normalizedRole === 'STAFF') &&
      !userId
    ) {
      this.state = 'error';
      this.errorMessage = 'Missing user ID. Please log in again.';
      this.cdr.detectChanges();
      return;
    }

    const today = this.getLocalDate();

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 6);

    const endDateString =
      `${endDate.getFullYear()}-` +
      `${String(endDate.getMonth() + 1).padStart(2, '0')}-` +
      `${String(endDate.getDate()).padStart(2, '0')}`;

    this.apiService.getJobs(role, userId, {
      date: today,
      startDate: today,
      endDate: endDateString
    }).subscribe({
      next: (res) => {
        const list = this.extractArray(res);

        this.jobs = list.map((item, index) =>
          this.mapJob(item, index)
        );

        this.state = this.jobs.length ? 'ready' : 'empty';
        this.cdr.detectChanges();
      },

      error: (err: HttpErrorResponse) => {
        this.state = 'error';

        this.errorMessage = err.status === 0
          ? 'Cannot reach backend API at http://localhost:5052.'
          : `Failed to load jobs. Server returned ${err.status}.`;

        this.cdr.detectChanges();
      }
    });
  }

  loadUsers(): void {
    this.apiService.getUsers().subscribe({
      next: (res) => {
        const list = this.extractArray(res);

        const mapped: StaffOption[] = list
          .filter((user: any) => {
            const role = String(
              user?.role ??
              user?.Role ??
              ''
            ).toUpperCase();

            return role === 'FIELD_STAFF';
          })
          .map((user: any) => ({
            id: String(
              user?.userId ??
              user?.UserId ??
              user?.id ??
              user?.ID ??
              ''
            ),
            name: String(
              user?.fullName ??
              user?.FullName ??
              user?.name ??
              user?.email ??
              ''
            ).trim()
          }))
          .filter(user =>
            user.id !== '' &&
            Number(user.id) > 0 &&
            user.name !== ''
          );

        this.staffOptions = mapped;
        this.staffMembers = [
          'Unassigned',
          ...mapped.map(user => user.name)
        ];

        this.cdr.detectChanges();
      },

      error: () => {
        this.staffOptions = [];
        this.staffMembers = ['Unassigned'];
        this.cdr.detectChanges();
      }
    });
  }

  private formatTimeRange(
    startRaw?: unknown,
    endRaw?: unknown,
    fallback?: unknown
  ): string {
    const formatPart = (value: unknown): string => {
      if (!value) return '';

      const str = String(value);

      if (str.includes('T')) {
        return str.split('T')[1]?.slice(0, 5) ?? '';
      }

      return str.slice(0, 5);
    };

    const start = formatPart(startRaw);
    const end = formatPart(endRaw);

    if (start && end) return `${start}–${end}`;
    if (start) return start;

    return String(fallback ?? '—');
  }

  private normalizeStatus(status: unknown): string {
    const value = String(status ?? 'CREATED')
      .trim()
      .toUpperCase();

    const statuses: Record<string, string> = {
      CREATED: 'Created',
      ASSIGNED: 'Assigned',
      STARTED: 'Started',
      IN_PROGRESS: 'Started',
      COMPLETED: 'Completed',
      FAILED: 'Failed',
      CANCELLED: 'Cancelled'
    };

    return statuses[value] ?? value;
  }

  private normalizePriority(priority: unknown): string {
    const value = String(priority ?? 'MEDIUM')
      .trim()
      .toUpperCase();

    const priorities: Record<string, string> = {
      LOW: 'Low',
      NORMAL: 'Normal',
      MEDIUM: 'Medium',
      HIGH: 'High',
      URGENT: 'Urgent'
    };

    return priorities[value] ?? value;
  }

  private mapJob(raw: any, index: number): Job {
    const rawId =
      raw?.jobId ??
      raw?.JobId ??
      raw?.id ??
      raw?.Id ??
      index + 1;

    const idString = String(rawId);

    const id = idString.startsWith('J-')
      ? idString
      : `J-${idString}`;

    const assignedTo =
      raw?.assignedTo ??
      raw?.AssignedTo;

    const staffId =
      assignedTo && typeof assignedTo === 'object'
        ? assignedTo?.userId ??
          assignedTo?.UserId ??
          assignedTo?.id ??
          assignedTo?.staffId
        : assignedTo ??
          raw?.assignedUserId ??
          raw?.AssignedUserId ??
          raw?.staffId;

    const staffName =
      (assignedTo && typeof assignedTo === 'object'
        ? assignedTo?.fullName ??
          assignedTo?.FullName ??
          assignedTo?.name ??
          assignedTo?.email
        : '') ||
      raw?.assignedStaffName ||
      raw?.AssignedStaffName ||
      raw?.staffName ||
      raw?.StaffName ||
      raw?.staff?.fullName ||
      raw?.staff?.name ||
      (typeof raw?.staff === 'string' ? raw.staff : '') ||
      (staffId ? `Staff #${staffId}` : 'Unassigned');

    const scheduledStart =
      raw?.scheduledStart ??
      raw?.ScheduledStart ??
      raw?.scheduledDate ??
      raw?.ScheduledDate ??
      raw?.isoDate ??
      raw?.date ??
      '';

    const scheduledEnd =
      raw?.scheduledEnd ??
      raw?.ScheduledEnd;

    const startString = String(scheduledStart);
    const isoDate = startString.includes('T')
      ? startString.split('T')[0]
      : startString.slice(0, 10);

    return {
      id,
      rawId,
      title: String(raw?.title ?? raw?.Title ?? 'Untitled job'),
      customer: String(
        raw?.customerName ??
        raw?.CustomerName ??
        raw?.customer?.name ??
        raw?.customer ??
        '—'
      ),
      site: String(
        raw?.siteName ??
        raw?.SiteName ??
        raw?.site?.name ??
        raw?.site ??
        '—'
      ),
      siteId: raw?.siteId != null
        ? Number(raw.siteId)
        : raw?.SiteId != null
          ? Number(raw.SiteId)
          : undefined,
      staff: String(staffName || 'Unassigned'),
      staffId,
      isoDate,
      time: this.formatTimeRange(
        scheduledStart,
        scheduledEnd,
        raw?.timeSlot ?? raw?.time
      ),
      priority: this.normalizePriority(
        raw?.priority ?? raw?.Priority
      ),
      status: this.normalizeStatus(
        raw?.status ?? raw?.Status
      )
    };
  }

  get filteredJobs(): Job[] {
    const query = this.searchText.trim().toLowerCase();
    const today = this.getLocalDate();

    return this.jobs.filter(job => {
      const searchable =
        `${job.id} ${job.title} ${job.customer} ` +
        `${job.site} ${job.staff}`.toLowerCase();

      if (query && !searchable.includes(query)) {
        return false;
      }

      if (
        this.scopeFilter === 'unassigned' &&
        job.staff !== 'Unassigned'
      ) {
        return false;
      }

      if (
        this.scopeFilter === 'assigned' &&
        job.staff === 'Unassigned'
      ) {
        return false;
      }

      if (
        this.scopeFilter === 'today' &&
        job.isoDate !== today
      ) {
        return false;
      }

      if (
        this.statusFilter !== 'all' &&
        job.status.toLowerCase() !== this.statusFilter.toLowerCase()
      ) {
        return false;
      }

      if (
        this.priorityFilter !== 'all' &&
        job.priority.toLowerCase() !== this.priorityFilter.toLowerCase()
      ) {
        return false;
      }

      if (
        this.staffFilter !== 'all' &&
        job.staff !== this.staffFilter
      ) {
        return false;
      }

      if (
        this.dateFilter &&
        job.isoDate !== this.dateFilter
      ) {
        return false;
      }

      return true;
    });
  }

  formatDisplayDate(isoDate: string): string {
    if (!isoDate) return '—';

    const [year, month, day] = isoDate.split('-').map(Number);

    if (!year || !month || !day) {
      return isoDate;
    }

    const date = new Date(year, month - 1, day);

    const weekday = date.toLocaleDateString('en-GB', {
      weekday: 'short'
    });

    const monthName = date.toLocaleDateString('en-GB', {
      month: 'short'
    });

    return `${weekday} ${day} ${monthName}`;
  }

  getPriorityDotClass(priority: string): string {
    return {
      Low: 'prio-low',
      Normal: 'prio-normal',
      Medium: 'prio-normal',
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
      Failed: 'status-failed',
      Cancelled: 'status-failed'
    }[status] || 'status-created';
  }

  openCreateModal(): void {
    this.editingJobId = '';
    this.newJob = this.emptyJob();
    this.actionMessage = '';
    this.showJobModal = true;
  }

  openEditModal(job: Job): void {
    
    const actualId = Number(job.rawId ?? job.id.replace(/\D+/g, ''));

    if (!Number.isInteger(actualId) || actualId <= 0) {
      this.actionMessage = 'Cannot edit job: invalid job ID.';
      return;
    }

    this.editingJobId = String(actualId);
    this.newJob = { ...job };
    this.actionMessage = '';
    this.showJobModal = true;
  }

  closeJobModal(): void {
    this.showJobModal = false;
    this.editingJobId = '';
  }

  saveJob(): void {
    if (this.isSaving) return;

    const title = (this.newJob.title || '').trim();

    if (!title) {
      this.actionMessage = 'Please enter a job title.';
      return;
    }

    const siteId = Number(this.newJob.siteId);

    if (!Number.isInteger(siteId) || siteId <= 0) {
      this.actionMessage =
        'Please select a valid existing site.';
      return;
    }

    const matchedStaff = this.newJob.staff === 'Unassigned'
      ? undefined
      : this.staffOptions.find(
          staff => staff.name === this.newJob.staff
        );

    if (
      this.newJob.staff !== 'Unassigned' &&
      !matchedStaff
    ) {
      this.actionMessage =
        'Please select a valid staff member.';
      return;
    }

    const scheduledDate =
      (this.newJob.isoDate || this.getLocalDate()).slice(0, 10);

    const timeWindow = this.newJob.time || '09:00-11:00';

    const [rawStart, rawEnd] = timeWindow.split(
      /\s*(?:-|–|—|to)\s*/i
    );

    const toMinutes = (
      token: string | undefined,
      fallback: number
    ): number => {
      if (!token) return fallback;

      const cleaned = token.trim().toUpperCase();

      const ampm = cleaned.match(
        /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/
      );

      if (ampm) {
        let hour = Number(ampm[1]);
        const minute = Number(ampm[2] ?? '0');

        if (minute > 59 || hour < 1 || hour > 12) {
          return fallback;
        }

        if (ampm[3] === 'PM' && hour < 12) hour += 12;
        if (ampm[3] === 'AM' && hour === 12) hour = 0;

        return hour * 60 + minute;
      }

      const twentyFourHour = cleaned.match(
        /^(\d{1,2}):(\d{2})$/
      );

      if (twentyFourHour) {
        const hour = Number(twentyFourHour[1]);
        const minute = Number(twentyFourHour[2]);

        if (hour > 23 || minute > 59) {
          return fallback;
        }

        return hour * 60 + minute;
      }

      return fallback;
    };

    const startMinutes = toMinutes(rawStart, 9 * 60);
    const endMinutes = toMinutes(
      rawEnd,
      startMinutes + 120
    );

    const [year, month, day] = scheduledDate.split('-').map(Number);

    if (!year || !month || !day) {
      this.actionMessage = 'Please select a valid job date.';
      return;
    }

    const baseDate = new Date(
      year,
      month - 1,
      day,
      0,
      0,
      0,
      0
    );

    const startDate = new Date(
      baseDate.getTime() + startMinutes * 60000
    );

    let endDate = new Date(
      baseDate.getTime() + endMinutes * 60000
    );

    if (endDate.getTime() <= startDate.getTime()) {
      endDate = new Date(
        endDate.getTime() + 24 * 60 * 60 * 1000
      );
    }

    const pad = (value: number) =>
      String(value).padStart(2, '0');

    const toSqlDateTime = (date: Date): string => {
      return (
        `${date.getFullYear()}-` +
        `${pad(date.getMonth() + 1)}-` +
        `${pad(date.getDate())}T` +
        `${pad(date.getHours())}:` +
        `${pad(date.getMinutes())}:00`
      );
    };

    const priorityMap: Record<string, string> = {
      LOW: 'LOW',
      NORMAL: 'MEDIUM',
      MEDIUM: 'MEDIUM',
      HIGH: 'HIGH',
      URGENT: 'URGENT'
    };

    const priority =
      priorityMap[
        String(this.newJob.priority || 'MEDIUM')
          .trim()
          .toUpperCase()
      ] ?? 'MEDIUM';

    const payload = {
      title,
      siteId,
      assignedTo: matchedStaff
        ? Number(matchedStaff.id)
        : null,
      scheduledStart: toSqlDateTime(startDate),
      scheduledEnd: toSqlDateTime(endDate),
      priority
    };

    const isEditing = !!this.editingJobId;

    const request = isEditing
      ? this.apiService.updateJob(
          Number(this.editingJobId),
          payload
        )
      : this.apiService.createJob(payload);

    this.isSaving = true;
    this.actionMessage = '';

    request.subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.isSaving = false;
          this.closeJobModal();

          this.actionMessage = isEditing
            ? `Updated job "${title}" successfully.`
            : `Created job "${title}".`;

          this.loadJobs();
          this.cdr.detectChanges();
        });
      },

      error: (err: HttpErrorResponse) => {
        this.ngZone.run(() => {
          this.isSaving = false;

          this.actionMessage =
            err.status === 400
              ? 'Invalid job details. Check the selected site, staff and date.'
              : err.status === 401
                ? 'Your session has expired. Please log in again.'
                : err.status === 403
                  ? 'You are not authorized to modify jobs.'
                  : err.status === 404
                    ? 'Job not found. It may have been deleted.'
                    : `Failed to ${isEditing ? 'update' : 'create'} job. Error: ${err.status}`;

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
    this.selectedStaffId = job.staffId
      ? String(job.staffId)
      : '';

    this.showAssignModal = true;
  }

  confirmAssignment(newStaff: string): void {
    if (!this.selectedJob || this.isSaving) {
      return;
    }

    if (newStaff === 'Unassigned') {
      this.actionMessage =
        'Unassign is not supported by the current backend endpoint.';
      return;
    }

    const matched = this.staffOptions.find(
      staff => staff.name === newStaff
    );

    if (!matched) {
      this.actionMessage =
        'Please select a valid staff member.';
      return;
    }

    const changedBy = this.resolveSessionUserId();

    if (!changedBy) {
      this.actionMessage =
        'Your user session is missing. Please log in again.';
      return;
    }

    const targetJob = this.selectedJob;

    const jobId =
      targetJob.rawId ??
      Number(String(targetJob.id).replace(/\D+/g, ''));

    if (!jobId || Number(jobId) <= 0) {
      this.actionMessage = 'Invalid job ID.';
      return;
    }

    this.isSaving = true;
    this.actionMessage = '';

    this.apiService.assignJob(
      jobId,
      matched.id,
      changedBy
    ).subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.isSaving = false;
          this.showAssignModal = false;
          this.selectedJob = null;

          this.actionMessage =
            `Assigned ${targetJob.id} to ${matched.name}.`;

          this.loadJobs();
          this.cdr.detectChanges();
        });
      },

      error: (err: HttpErrorResponse) => {
        this.ngZone.run(() => {
          this.isSaving = false;

          this.actionMessage =
            err.status === 409
              ? 'Assignment conflict. The job may already have changed.'
              : err.status === 400
                ? 'Invalid job or staff information.'
                : err.status === 401
                  ? 'Please log in again.'
                  : `Failed to assign job. Error: ${err.status}`;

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
}
