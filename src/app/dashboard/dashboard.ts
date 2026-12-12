import { Jobs } from '../jobs/jobs';
import { Schedule } from '../schedule/schedule';
import { LiveMap } from '../live-map/live-map';
import { Staff } from '../staff/staff';
import { Customers } from '../customers/customers';
import { Sites } from '../sites/sites';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Job {
  id: string;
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
  imports: [CommonModule, FormsModule, Jobs, Schedule, LiveMap,Staff,Customers,Sites],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {

  userName = 'Alex Morgan';
  firstName = 'Alex';
  userRole = 'Administrator';
  userAvatar = 'AM';

  activeTab = 'Dashboard';
  activeFilter: string | null = null;

  showDemoPopover = false;
  showCreateModal = false;

  newJobTitle = '';
  newJobStaff = 'Unassigned';
  newJobTime = '16:00–18:00';

  nextJobNumber = 1018;

  demoUsers: any = {
    admin: {
      name: 'Alex Morgan',
      firstName: 'Alex',
      initials: 'AM',
      role: 'Administrator'
    },
    planner: {
      name: 'Jordan Lee',
      firstName: 'Jordan',
      initials: 'JL',
      role: 'Planner'
    },
    staff: {
      name: 'Maya Reed',
      firstName: 'Maya',
      initials: 'MR',
      role: 'Field Staff'
    }
  };

  selectedDemoRole = 'admin';

  initialJobs: Job[] = [
    {
      id: 'J-1017',
      title: 'Meter reading',
      staff: 'Daniel Okoye',
      time: '07:00–08:00',
      status: 'Completed'
    },
    {
      id: 'J-1001',
      title: 'HVAC inspection',
      staff: 'Maya Reed',
      time: '08:00–10:00',
      status: 'Started'
    },
    {
      id: 'J-1003',
      title: 'Generator repair',
      staff: 'Daniel Okoye',
      time: '09:00–11:00',
      status: 'Started'
    },
    {
      id: 'J-1005',
      title: 'Cooling unit diagnostics',
      staff: 'Sam Patel',
      time: '10:00–12:00',
      status: 'Completed'
    },
    {
      id: 'J-1004',
      title: 'Fire panel maintenance',
      staff: 'Daniel Okoye',
      time: '13:00–15:00',
      status: 'Assigned'
    },
    {
      id: 'J-1006',
      title: 'Access control inspection',
      staff: 'Sam Patel',
      time: '14:00–16:00',
      status: 'Assigned'
    },
    {
      id: 'J-1007',
      title: 'Water pressure test',
      staff: 'Unassigned',
      time: '15:00–17:00',
      status: 'Created'
    }
  ];

  jobs: Job[] = [];

  initialActivities: Activity[] = [
    {
      title: 'Job completed',
      meta: 'J-1005 · Cooling unit diagnostics · Sam Patel',
      time: '6 Dec, 16:18'
    },
    {
      title: 'Job completed',
      meta: 'J-1016 · Filter replacement · Maya Reed',
      time: '6 Dec, 16:18'
    },
    {
      title: 'Job completed',
      meta: 'J-1017 · Meter reading · Daniel Okoye',
      time: '6 Dec, 16:18'
    },
    {
      title: 'Job marked as failed: Site access denied. Security desk had no authorisation.',
      meta: 'J-1010 · Sensor replacement · Sam Patel',
      time: '6 Dec, 15:48'
    },
    {
      title: 'Job started',
      meta: 'J-1001 · HVAC inspection · Maya Reed',
      time: '6 Dec, 13:48'
    },
    {
      title: 'Job started',
      meta: 'J-1003 · Generator repair · Daniel Okoye',
      time: '6 Dec, 13:48'
    }
  ];

  activities: Activity[] = [];

  statusOrder = [
    'Created',
    'Assigned',
    'Started',
    'Completed'
  ];

  // KPI COUNTS

  get completedCount(): number {
    return this.jobs.filter(
      job => job.status === 'Completed'
    ).length;
  }

  get inProgressCount(): number {
    return this.jobs.filter(
      job => job.status === 'Started'
    ).length;
  }

  get overdueCount(): number {
    return 2;
  }

  get unassignedCount(): number {
    return this.jobs.filter(
      job => job.staff === 'Unassigned'
    ).length + 2;
  }

  // FILTERED JOBS

  get filteredJobs(): Job[] {

    if (
      this.activeFilter === 'Completed' ||
      this.activeFilter === 'Started'
    ) {
      return this.jobs.filter(
        job => job.status === this.activeFilter
      );
    }

    if (this.activeFilter === 'Unassigned') {
      return this.jobs.filter(
        job => job.staff === 'Unassigned'
      );
    }

    if (this.activeFilter === 'Overdue') {
      return this.jobs.filter(
        job => job.status === 'Overdue'
      );
    }

    return this.jobs;
  }

  // INITIALIZATION

  ngOnInit(): void {

    this.resetData();

    try {

      const saved = JSON.parse(
        localStorage.getItem('fieldflow_session') || 'null'
      );

      if (saved) {

        if (saved.role === 'Planner') {
          this.applyUserProfile('planner');
        }

        else if (saved.role === 'Field Staff') {
          this.applyUserProfile('staff');
        }

      }

    } catch {
      // Invalid saved session
    }

  }

  // RESET DATA

  resetData(): void {

    this.jobs = this.initialJobs.map(
      job => ({ ...job })
    );

    this.activities = this.initialActivities.map(
      activity => ({ ...activity })
    );

    this.activeFilter = null;
    this.nextJobNumber = 1018;

  }

  // USER PROFILE

  applyUserProfile(role: string): void {

    const user = this.demoUsers[role] ||
      this.demoUsers.admin;

    this.selectedDemoRole = role;

    this.userName = user.name;
    this.firstName = user.firstName;
    this.userAvatar = user.initials;
    this.userRole = user.role;

  }

  changeDemoRole(role: string): void {
    this.applyUserProfile(role);
  }

  // DEMO POPOVER

  toggleDemoPopover(): void {
    this.showDemoPopover = !this.showDemoPopover;
  }

  // NAVIGATION

  selectTab(tab: string): void {
    this.activeTab = tab;
  }

  // FILTERS

  setFilter(filter: string): void {

    this.activeFilter =
      this.activeFilter === filter
        ? null
        : filter;

  }

  clearFilter(): void {
    this.activeFilter = null;
  }

  // STATUS COLORS

  getStatusClass(status: string): string {

    const classes: any = {

      Completed: 'status-completed',
      Started: 'status-started',
      Assigned: 'status-assigned',
      Created: 'status-created',
      Overdue: 'status-overdue'

    };

    return classes[status] || 'status-created';

  }

  // UPDATE JOB STATUS

  advanceJobStatus(job: Job): void {

    const currentIndex =
      this.statusOrder.indexOf(job.status);

    if (
      currentIndex === -1 ||
      currentIndex === this.statusOrder.length - 1
    ) {
      return;
    }

    const nextStatus =
      this.statusOrder[currentIndex + 1];

    job.status = nextStatus;

    const verbMap: any = {

      Created: 'Job created',
      Assigned: 'Job assigned',
      Started: 'Job started',
      Completed: 'Job completed'

    };

    this.activities.unshift({

      title: verbMap[nextStatus],

      meta: `${job.id} · ${job.title} · ${job.staff}`,

      time: this.getCurrentTimestamp()

    });

  }

  // CURRENT TIMESTAMP

  getCurrentTimestamp(): string {

    const now = new Date();

    const hours = String(
      now.getHours()
    ).padStart(2, '0');

    const minutes = String(
      now.getMinutes()
    ).padStart(2, '0');

    const day = now.getDate();

    const month = now.toLocaleString(
      'en-US',
      { month: 'short' }
    );

    return `${day} ${month}, ${hours}:${minutes}`;

  }

  // CREATE JOB MODAL

  openCreateModal(): void {
    this.showCreateModal = true;
  }

  closeCreateModal(): void {

    this.showCreateModal = false;

    this.newJobTitle = '';
    this.newJobStaff = 'Unassigned';
    this.newJobTime = '16:00–18:00';

  }

  // CREATE JOB

  createJob(): void {

    const title = this.newJobTitle.trim();
    const staff = this.newJobStaff;
    const time = this.newJobTime.trim();

    if (!title || !time) {
      return;
    }

    const newId =
      `J-${this.nextJobNumber++}`;

    const status =
      staff === 'Unassigned'
        ? 'Created'
        : 'Assigned';

    this.jobs.push({

      id: newId,
      title: title,
      staff: staff,
      time: time,
      status: status

    });

    this.activities.unshift({

      title: status === 'Assigned'
        ? 'Job assigned'
        : 'Job created',

      meta: `${newId} · ${title} · ${staff}`,

      time: this.getCurrentTimestamp()

    });

    this.closeCreateModal();

  }

  // RESET DEMONSTRATION

  resetDemo(): void {

    this.resetData();

    this.applyUserProfile('admin');

    this.showDemoPopover = false;

  }

  // LOGOUT

  logout(): void {

    localStorage.removeItem('fieldflow_session');

    window.location.reload();

  }

}
