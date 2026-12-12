import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Job {
  id: string;
  title: string;
  customer: string;
  site: string;
  staff: string;
  isoDate: string;
  time: string;
  priority: string;
  status: string;
}

@Component({
  selector: 'app-jobs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './jobs.html',
  styleUrl: './jobs.css'
})
export class Jobs {

  initialJobs: Job[] = [
    { id: 'J-1015', title: 'Battery backup test', customer: 'Northline Logistics', site: '3 Freight Lane, Northline Depot', staff: 'Daniel Okoye', isoDate: '2026-12-09', time: '08:00–10:00', priority: 'Normal', status: 'Assigned' },
    { id: 'J-1014', title: 'Signage lighting repair', customer: 'Meridian Retail', site: '72 Ring Road, Meridian Outlet', staff: 'Unassigned', isoDate: '2026-12-08', time: '09:00–10:00', priority: 'Low', status: 'Created' },
    { id: 'J-1012', title: 'Pump inspection', customer: 'Harbor Medical Group', site: '90 Garden Avenue, Harbor Medical Centre', staff: 'Maya Reed', isoDate: '2026-12-07', time: '09:00–11:00', priority: 'Normal', status: 'Assigned' },
    { id: 'J-1013', title: 'Ventilation check', customer: 'Harbor Medical Group', site: '28 Park Street, Harbor Clinic North', staff: 'Lina Torres', isoDate: '2026-12-07', time: '10:00–12:00', priority: 'Normal', status: 'Assigned' },
    { id: 'J-1017', title: 'Meter reading', customer: 'Meridian Retail', site: '5 Market Street, Meridian Central', staff: 'Daniel Okoye', isoDate: '2026-12-06', time: '07:00–08:00', priority: 'Low', status: 'Completed' },
    { id: 'J-1001', title: 'HVAC inspection', customer: 'Harbor Medical Group', site: '90 Garden Avenue, Harbor Medical Centre', staff: 'Maya Reed', isoDate: '2026-12-06', time: '08:00–10:00', priority: 'High', status: 'Started' },
    { id: 'J-1003', title: 'Generator repair', customer: 'Northline Logistics', site: '3 Freight Lane, Northline Depot', staff: 'Daniel Okoye', isoDate: '2026-12-06', time: '09:00–11:00', priority: 'Urgent', status: 'Started' },
    { id: 'J-1005', title: 'Cooling unit diagnostics', customer: 'Apex Cold Storage', site: '14 Dockside Road, Unit B', staff: 'Sam Patel', isoDate: '2026-12-06', time: '10:00–12:00', priority: 'Normal', status: 'Completed' },
    { id: 'J-1016', title: 'Filter replacement', customer: 'Harbor Medical Group', site: '28 Park Street, Harbor Clinic North', staff: 'Maya Reed', isoDate: '2026-12-06', time: '11:00–12:30', priority: 'Low', status: 'Completed' },
    { id: 'J-1010', title: 'Sensor replacement', customer: 'Apex Cold Storage', site: '14 Dockside Road, Unit B', staff: 'Sam Patel', isoDate: '2026-12-06', time: '12:00–14:00', priority: 'High', status: 'Failed' },
    { id: 'J-1004', title: 'Fire panel maintenance', customer: 'Meridian Retail', site: '5 Market Street, Meridian Central', staff: 'Daniel Okoye', isoDate: '2026-12-06', time: '13:00–15:00', priority: 'Normal', status: 'Assigned' },
    { id: 'J-1006', title: 'Access control inspection', customer: 'Northline Logistics', site: '88 Port Way, Gatehouse', staff: 'Sam Patel', isoDate: '2026-12-06', time: '14:00–16:00', priority: 'Normal', status: 'Assigned' },
    { id: 'J-1007', title: 'Water pressure test', customer: 'Meridian Retail', site: '72 Ring Road, Meridian Outlet', staff: 'Unassigned', isoDate: '2026-12-06', time: '15:00–17:00', priority: 'Normal', status: 'Created' },
    { id: 'J-1011', title: 'Emergency lighting audit', customer: 'Civic Arts Centre', site: '12 Bridge Street, Main Hall', staff: 'Unassigned', isoDate: '2026-12-08', time: '11:00–13:00', priority: 'High', status: 'Created' },
    { id: 'J-1009', title: 'Thermostat calibration', customer: 'Harbor Medical Group', site: '90 Garden Avenue, Ward 3', staff: 'Lina Torres', isoDate: '2026-12-07', time: '13:30–15:00', priority: 'Low', status: 'Assigned' },
    { id: 'J-1008', title: 'Boiler pressure check', customer: 'Civic Arts Centre', site: '12 Bridge Street, Plant Room', staff: 'Maya Reed', isoDate: '2026-12-05', time: '09:00–11:00', priority: 'Normal', status: 'Completed' },
    { id: 'J-1002', title: 'Compressor seal replacement', customer: 'Apex Cold Storage', site: '14 Dockside Road, Unit A', staff: 'Sam Patel', isoDate: '2026-12-05', time: '14:00–16:00', priority: 'High', status: 'Completed' }
  ];

  jobs: Job[] = [];
  nextJobNum = 1018;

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

  newJob: Job = this.emptyJob();

  staffMembers = [
    'Unassigned',
    'Daniel Okoye',
    'Maya Reed',
    'Lina Torres',
    'Sam Patel'
  ];

  constructor() {
    this.resetDemo();
  }

  emptyJob(): Job {
    return {
      id: '',
      title: '',
      customer: '',
      site: '',
      staff: 'Unassigned',
      isoDate: '2026-12-09',
      time: '09:00–11:00',
      priority: 'Normal',
      status: 'Created'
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
    if (
      !this.newJob.title.trim() ||
      !this.newJob.customer.trim() ||
      !this.newJob.site.trim() ||
      !this.newJob.isoDate ||
      !this.newJob.time.trim()
    ) {
      return;
    }

    if (this.editingJobId) {
      const index = this.jobs.findIndex(job => job.id === this.editingJobId);

      if (index !== -1) {
        this.jobs[index] = {
          ...this.newJob,
          title: this.newJob.title.trim(),
          customer: this.newJob.customer.trim(),
          site: this.newJob.site.trim(),
          time: this.newJob.time.trim()
        };
      }
    } else {
      const staff = this.newJob.staff;

      this.jobs.unshift({
        ...this.newJob,
        id: `J-${this.nextJobNum++}`,
        title: this.newJob.title.trim(),
        customer: this.newJob.customer.trim(),
        site: this.newJob.site.trim(),
        time: this.newJob.time.trim(),
        status: staff === 'Unassigned' ? 'Created' : 'Assigned'
      });
    }

    this.closeJobModal();
  }

  openViewModal(job: Job): void {
    this.selectedJob = job;
    this.showViewModal = true;
  }

  openAssignModal(job: Job): void {
    this.selectedJob = job;
    this.showAssignModal = true;
  }

  confirmAssignment(newStaff: string): void {
    if (!this.selectedJob) return;

    this.selectedJob.staff = newStaff;

    if (newStaff === 'Unassigned') {
      this.selectedJob.status = 'Created';
    } else if (this.selectedJob.status === 'Created') {
      this.selectedJob.status = 'Assigned';
    }

    this.showAssignModal = false;
    this.selectedJob = null;
  }

  resetDemo(): void {
    this.jobs = this.initialJobs.map(job => ({ ...job }));
    this.nextJobNum = 1018;
    this.clearFilters();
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