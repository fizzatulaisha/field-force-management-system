import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

interface StaffMember {
  id: string;
  name: string;
  shortName: string;
  initials: string;
  onDuty: boolean;
  x: number | null;
  y: number | null;
  coords: string;
  currentJob: string;
  jobStatus: string;
  siteName: string;
  lastUpdated: string;
}

interface Site {
  id: string;
  name: string;
  customer: string;
  address: string;
  x: number;
  y: number;
  coords: string;
  activeJobs: string;
}

interface SelectedItem {
  type: 'staff' | 'site';
  id: string;
}

@Component({
  selector: 'app-live-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './live-map.html',
  styleUrl: './live-map.css'
})
export class LiveMap implements OnDestroy {

  initialStaff: StaffMember[] = [
    {
      id: 'staff-maya',
      name: 'Maya Reed',
      shortName: 'Maya',
      initials: 'MR',
      onDuty: true,
      x: 38.2,
      y: 35.2,
      coords: '51.5142, -0.1218',
      currentJob: 'J-1001 · HVAC inspection',
      jobStatus: 'Started',
      siteName: 'Harbor Medical Centre',
      lastUpdated: 'Just now (simulated)'
    },
    {
      id: 'staff-daniel',
      name: 'Daniel Okoye',
      shortName: 'Daniel',
      initials: 'DO',
      onDuty: true,
      x: 70.0,
      y: 66.2,
      coords: '51.5034, -0.0985',
      currentJob: 'J-1003 · Generator repair',
      jobStatus: 'Started',
      siteName: 'Northline Depot',
      lastUpdated: 'Just now (simulated)'
    },
    {
      id: 'staff-sam',
      name: 'Sam Patel',
      shortName: 'Sam',
      initials: 'SP',
      onDuty: true,
      x: 17.6,
      y: 48.2,
      coords: '51.5091, -0.1410',
      currentJob: 'J-1005 · Cooling unit diagnostics',
      jobStatus: 'Completed',
      siteName: 'Apex Cold Storage',
      lastUpdated: '2 mins ago (simulated)'
    },
    {
      id: 'staff-lina',
      name: 'Lina Torres',
      shortName: 'Lina',
      initials: 'LT',
      onDuty: false,
      x: null,
      y: null,
      coords: 'Not sharing',
      currentJob: 'No active job today',
      jobStatus: 'Off duty',
      siteName: '—',
      lastUpdated: 'Location sharing disabled'
    }
  ];

  sites: Site[] = [
    {
      id: 'site-1',
      name: 'Harbor Clinic North',
      customer: 'Harbor Medical Group',
      address: '28 Park Street, Harbor Clinic North',
      x: 63.6,
      y: 13.8,
      coords: '51.5210, -0.1040',
      activeJobs: '1 scheduled (Mon 7 Dec)'
    },
    {
      id: 'site-2',
      name: 'Civic Arts Centre',
      customer: 'Civic Arts Centre',
      address: '12 Bridge Street, Main Hall',
      x: 84.1,
      y: 27.2,
      coords: '51.5175, -0.0882',
      activeJobs: '1 unassigned'
    },
    {
      id: 'site-3',
      name: 'Harbor Medical Centre',
      customer: 'Harbor Medical Group',
      address: '90 Garden Avenue, Harbor Medical Centre',
      x: 37.3,
      y: 33.8,
      coords: '51.5144, -0.1221',
      activeJobs: 'J-1001 · HVAC inspection (In progress)'
    },
    {
      id: 'site-4',
      name: 'Apex Cold Storage',
      customer: 'Apex Cold Storage',
      address: '14 Dockside Road, Unit B',
      x: 15.8,
      y: 50.6,
      coords: '51.5089, -0.1415',
      activeJobs: 'J-1005 · Completed today'
    },
    {
      id: 'site-5',
      name: 'Northline Depot',
      customer: 'Northline Logistics',
      address: '3 Freight Lane, Northline Depot',
      x: 70.6,
      y: 67.2,
      coords: '51.5032, -0.0981',
      activeJobs: 'J-1003 · Generator repair (In progress)'
    },
    {
      id: 'site-6',
      name: 'Meridian Outlet',
      customer: 'Meridian Retail',
      address: '72 Ring Road, Meridian Outlet',
      x: 42.9,
      y: 86.6,
      coords: '51.4958, -0.1180',
      activeJobs: 'J-1007 · Water pressure test (Unassigned)'
    }
  ];

  staffList: StaffMember[] = this.cloneInitialStaff();

  selected: SelectedItem | null = null;

  isSimulationRunning = false;

  private simTimer: ReturnType<typeof setInterval> | null = null;

  private cloneInitialStaff(): StaffMember[] {
    return this.initialStaff.map(staff => ({ ...staff }));
  }

  get selectedStaff(): StaffMember | null {
    if (!this.selected || this.selected.type !== 'staff') {
      return null;
    }

    return this.staffList.find(
      staff => staff.id === this.selected!.id
    ) ?? null;
  }

  get selectedSite(): Site | null {
    if (!this.selected || this.selected.type !== 'site') {
      return null;
    }

    return this.sites.find(
      site => site.id === this.selected!.id
    ) ?? null;
  }

  get onDutyStaff(): StaffMember[] {
    return this.staffList.filter(staff => staff.onDuty);
  }

  selectStaff(id: string): void {
    this.selected = { type: 'staff', id };
  }

  selectSite(id: string): void {
    this.selected = { type: 'site', id };
  }

  clearSelection(): void {
    this.selected = null;
  }

  isSelected(type: 'staff' | 'site', id: string): boolean {
    return this.selected?.type === type && this.selected.id === id;
  }

  toggleSimulation(): void {
    if (this.isSimulationRunning) {
      this.stopSimulation();
      return;
    }

    this.isSimulationRunning = true;

    this.simTimer = setInterval(() => {
      this.staffList.forEach(staff => {

        if (!staff.onDuty || staff.x === null || staff.y === null) {
          return;
        }

        staff.x = Math.min(
          88,
          Math.max(10, staff.x + (Math.random() - 0.5) * 4.5)
        );

        staff.y = Math.min(
          86,
          Math.max(14, staff.y + (Math.random() - 0.5) * 4.5)
        );

        const lat = (51.50 + (100 - staff.y) * 0.00025).toFixed(4);
        const lng = (-0.15 + staff.x * 0.0007).toFixed(4);

        staff.coords = `${lat}, ${lng}`;
        staff.lastUpdated = 'Moving (simulated)';
      });

    }, 2200);
  }

  stopSimulation(): void {
    if (this.simTimer) {
      clearInterval(this.simTimer);
      this.simTimer = null;
    }

    this.isSimulationRunning = false;
  }

  resetDemo(): void {
    this.stopSimulation();

    this.staffList = this.cloneInitialStaff();
    this.selected = null;
  }

  ngOnDestroy(): void {
    this.stopSimulation();
  }
}