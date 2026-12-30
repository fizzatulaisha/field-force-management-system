import { Component, OnDestroy, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ApiService, LocationPingResponse } from '../services/api.service';

interface StaffMember {
  id: string;
  userId: number;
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
export class LiveMap implements OnInit, OnDestroy {
  sites: Site[] = [];
  staffList: StaffMember[] = [];
  selected: SelectedItem | null = null;

  isLoading = false;
  errorMessage: string | null = null;

  private refreshTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private api: ApiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadMapData();
    this.refreshTimer = setInterval(() => {
      this.refreshStaffLocations();
    }, 15000);
  }

  private extractArray(res: unknown): Record<string, unknown>[] {
    if (Array.isArray(res)) {
      return res as Record<string, unknown>[];
    }
    if (res && typeof res === 'object') {
      const obj = res as Record<string, unknown>;
      for (const key of ['items', 'data', 'sites', 'users']) {
        if (Array.isArray(obj[key])) {
          return obj[key] as Record<string, unknown>[];
        }
      }
    }
    return [];
  }

  private getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'ST';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  loadMapData(): void {
    this.isLoading = true;
    this.errorMessage = null;

    forkJoin({
      sites: this.api.getSites().pipe(catchError(() => of([]))),
      users: this.api.getUsers().pipe(catchError(() => of([])))
    }).subscribe({
      next: ({ sites, users }) => {
        const rawSites = this.extractArray(sites);
        this.sites = rawSites.map((s, idx) => {
          const lat = Number(s['latitude'] ?? s['lat'] ?? NaN);
          const lng = Number(s['longitude'] ?? s['lng'] ?? NaN);
          const hasCoords = !Number.isNaN(lat) && !Number.isNaN(lng);

          return {
            id: String(s['siteId'] ?? s['id'] ?? `site-${idx + 1}`),
            name: String(s['name'] ?? s['siteName'] ?? `Site ${idx + 1}`),
            customer: String(s['customerName'] ?? s['customer'] ?? '—'),
            address: String(s['address'] ?? '—'),
            x: hasCoords ? Math.min(90, Math.max(10, ((lng + 180) / 360) * 100)) : 50,
            y: hasCoords ? Math.min(90, Math.max(10, ((90 - lat) / 180) * 100)) : 50,
            coords: hasCoords ? `${lat.toFixed(4)}, ${lng.toFixed(4)}` : 'No coordinates',
            activeJobs: String(s['activeJobsSummary'] ?? 'Live site')
          };
        });

        const rawUsers = this.extractArray(users).filter((u) => u['role'] === 'FIELD_STAFF');
        const baseStaff: StaffMember[] = rawUsers
          .map((u, idx) => {
            const userId = Number(u['userId'] ?? u['id'] ?? NaN);
            const name = String(u['fullName'] ?? u['name'] ?? u['email'] ?? `Staff ${idx + 1}`).trim();
            const onDuty = Boolean(u['isOnDuty'] ?? u['is_on_duty'] ?? false);

            if (Number.isNaN(userId)) return null;

            return {
              id: `staff-${userId}`,
              userId,
              name,
              shortName: name.split(/\s+/)[0] || name,
              initials: this.getInitials(name),
              onDuty,
              x: null,
              y: null,
              coords: onDuty ? 'Loading...' : 'Not sharing',
              currentJob: '—',
              jobStatus: onDuty ? 'On duty' : 'Off duty',
              siteName: '—',
              lastUpdated: onDuty ? 'Fetching latest ping...' : 'Location sharing disabled'
            } as StaffMember;
          })
          .filter((item): item is StaffMember => item !== null);

        this.staffList = baseStaff;
        this.isLoading = false;
        this.refreshStaffLocations();
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'Failed to load map sites and staff.';
        this.cdr.markForCheck();
      }
    });
  }

  refreshStaffLocations(): void {
    if (this.staffList.length === 0) return;

    const requests = this.staffList.map((staff) =>
      this.api.getLatestLocation(staff.userId).pipe(
        map((ping) => ({ userId: staff.userId, ping })),
        catchError(() => of({ userId: staff.userId, ping: null as LocationPingResponse | null }))
      )
    );

    forkJoin(requests).subscribe((results) => {
      const byUser = new Map<number, LocationPingResponse | null>();
      for (const r of results) {
        byUser.set(r.userId, r.ping);
      }

      this.staffList = this.staffList.map((staff) => {
        const ping = byUser.get(staff.userId);
        if (!ping) {
          return {
            ...staff,
            x: null,
            y: null,
            coords: staff.onDuty ? 'No recent ping' : 'Not sharing',
            lastUpdated: staff.onDuty ? 'Awaiting location ping' : 'Off duty'
          };
        }

        const lat = Number(ping.latitude);
        const lng = Number(ping.longitude);

        return {
          ...staff,
          onDuty: true,
          x: Math.min(90, Math.max(10, ((lng + 180) / 360) * 100)),
          y: Math.min(90, Math.max(10, ((90 - lat) / 180) * 100)),
          coords: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          lastUpdated: ping.recordedAt || 'Just now'
        };
      });

      this.cdr.markForCheck();
    });
  }

  get selectedStaff(): StaffMember | null {
    if (!this.selected || this.selected.type !== 'staff') return null;
    return this.staffList.find((s) => s.id === this.selected!.id) ?? null;
  }

  get selectedSite(): Site | null {
    if (!this.selected || this.selected.type !== 'site') return null;
    return this.sites.find((s) => s.id === this.selected!.id) ?? null;
  }

  get onDutyStaff(): StaffMember[] {
    return this.staffList.filter((s) => s.onDuty);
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

  resetDemo(): void {
    this.selected = null;
    this.loadMapData();
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }
}