import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService } from '../services/api.service';

interface Site {
  id: string;
  address: string;
  customer: string;
  lat: string;
  lng: string;
  notes: string;
}

@Component({
  selector: 'app-sites',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sites.html',
  styleUrl: './sites.css'
})
export class Sites implements OnInit {
  sites: Site[] = [];
  nextSiteNum = 1;
  searchText = '';

  state: 'loading' | 'ready' | 'empty' | 'error' = 'loading';
  errorMessage = '';

  showSiteFormModal = false;
  showViewSiteModal = false;

  editingSiteId: string | null = null;
  selectedSite: Site | null = null;

  fieldErrors: { [key: string]: string } = {};

  customers: string[] = [];
  customerList: any[] = [];
  customerLoadError = '';
  isLoadingCustomers = false;

  newSite = this.emptySite();

  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCustomerNames();
  }

  loadSites(): void {
    this.state = 'loading';
    this.errorMessage = '';

    this.apiService.getSites().subscribe({
      next: (res) => {
        const list = this.extractArray(res);
        this.sites = list.map((raw: any, idx: number) => {
          const customerId = Number(raw?.customerId ?? raw?.CustomerId);
          const customer = this.customerList.find((item: any) =>
            Number(item?.customerId ?? item?.CustomerId) === customerId
          );
          return {
            id: String(raw?.siteId ?? raw?.SiteId ?? raw?.id ?? `ST-${String(idx + 1).padStart(2, '0')}`),
            address: String(raw?.address ?? raw?.Address ?? raw?.siteName ?? raw?.SiteName ?? raw?.name ?? 'Unnamed site'),
            customer: String(
              customer?.name ??
              customer?.Name ??
              raw?.customerName ??
              raw?.customer?.name ??
              raw?.customer?.Name ??
              '—'
            ),
            lat: raw?.latitude !== undefined && raw?.latitude !== null
              ? String(raw.latitude)
              : raw?.Latitude !== undefined && raw?.Latitude !== null ? String(raw.Latitude) : '0.0000',
            lng: raw?.longitude !== undefined && raw?.longitude !== null
              ? String(raw.longitude)
              : raw?.Longitude !== undefined && raw?.Longitude !== null ? String(raw.Longitude) : '0.0000',
            notes: String(raw?.notes ?? raw?.Notes ?? 'Standard site access.')
          };
        });
        this.nextSiteNum = this.sites.length + 1;
        this.state = this.sites.length > 0 ? 'ready' : 'empty';
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.sites = [];
        this.state = 'error';
        this.errorMessage =
          err.status === 0
            ? 'Cannot reach backend API (http://localhost:5052).'
            : 'Failed to load sites from server.';
        this.cdr.detectChanges();
      }
    });
  }

  loadCustomerNames(): void {
    this.isLoadingCustomers = true;
    this.customerLoadError = '';

    this.apiService.getCustomers().subscribe({
      next: (res) => {
        const list = this.extractArray(res);
        this.customerList = list;
        this.loadSites();
        this.customers = list
          .map((c: any) =>
            String(
              c?.name ??
              c?.Name ??
              c?.companyName ??
              c?.customerName ??
              c?.fullName ??
              ''
            ).trim()
          )
          .filter(Boolean);

        if (this.customers.length > 0 && !this.newSite.customer) {
          this.newSite = { ...this.newSite, customer: this.customers[0] };
        }
        this.isLoadingCustomers = false;
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.customerList = [];
        this.customers = [];
        this.isLoadingCustomers = false;
        this.customerLoadError =
          err?.status === 404
            ? 'Customers endpoint (/api/customers) is not available on the backend yet.'
            : 'Could not load customers from the server.';
        this.loadSites();
        this.cdr.detectChanges();
      }
    });
  }

  private extractArray(res: unknown): any[] {
    if (Array.isArray(res)) return res;
    if (res && typeof res === 'object') {
      const obj = res as Record<string, unknown>;
      for (const key of ['items', 'data', 'sites', 'customers', 'results']) {
        if (Array.isArray(obj[key])) return obj[key] as any[];
      }
    }
    return [];
  }

  emptySite() {
    return {
      address: '',
      customer: this.customers?.[0] || '',
      lat: '31.5204',
      lng: '74.3587',
      notes: ''
    };
  }

  get filteredSites(): Site[] {
    const query = this.searchText.trim().toLowerCase();

    if (!query) return this.sites;

    return this.sites.filter(site => {
      const searchableText =
        `${site.address} ${site.customer} ${site.lat} ${site.lng}`;

      return searchableText.toLowerCase().includes(query);
    });
  }

  get sitesCountText(): string {
    if (this.searchText.trim()) {
      return `${this.filteredSites.length} of ${this.sites.length} sites`;
    }

    return `${this.sites.length} ${
      this.sites.length === 1 ? 'site' : 'sites'
    }`;
  }

  openAddSiteModal() {
    this.editingSiteId = null;
    this.newSite = this.emptySite();
    this.fieldErrors = {};
    this.showSiteFormModal = true;
    this.loadCustomerNames();
  }

  openEditSiteModal(site: Site) {
    this.editingSiteId = site.id;

    this.newSite = {
      address: site.address,
      customer: site.customer,
      lat: site.lat,
      lng: site.lng,
      notes: site.notes
    };

    this.fieldErrors = {};
    this.showSiteFormModal = true;
  }

  closeSiteFormModal() {
    this.showSiteFormModal = false;
    this.editingSiteId = null;
    this.newSite = this.emptySite();
    this.fieldErrors = {};
  }

  saveSite() {
    const address = this.newSite.address.trim();
    const selectedCustomer = this.customerList.find((c: any) =>
      String(c?.name ?? c?.Name ?? '').trim() === this.newSite.customer
    );
    const customerId = Number(selectedCustomer?.customerId ?? selectedCustomer?.CustomerId);
    const latitude = Number(this.newSite.lat);
    const longitude = Number(this.newSite.lng);

    this.fieldErrors = {};

    if (!address) {
      this.fieldErrors['address'] = 'Site address is required.';
    }

    if (!Number.isInteger(customerId) || customerId <= 0) {
      this.fieldErrors['customer'] = 'Please select a valid customer from the list.';
    }

    if (
      this.newSite.lat === '' ||
      !Number.isFinite(latitude) ||
      Math.abs(latitude) > 90
    ) {
      this.fieldErrors['lat'] = 'Enter a valid latitude between -90 and 90.';
    }

    if (
      this.newSite.lng === '' ||
      !Number.isFinite(longitude) ||
      Math.abs(longitude) > 180
    ) {
      this.fieldErrors['lng'] = 'Enter a valid longitude between -180 and 180.';
    }

    if (Object.keys(this.fieldErrors).length > 0) return;

    const body = {
      customerId,
      siteName: address.slice(0, 150),
      address,
      latitude,
      longitude
    };

    this.apiService.save('sites', body, this.editingSiteId).subscribe({
      next: () => {
        this.closeSiteFormModal();
        this.loadSites();
      },
      error: (e: HttpErrorResponse) =>
        alert(e.error?.message ?? 'Could not save site.')
    });
  }

  openViewSiteModal(site: Site) {
    this.selectedSite = site;
    this.showViewSiteModal = true;
  }

  closeViewSiteModal() {
    this.showViewSiteModal = false;
    this.selectedSite = null;
  }

  closeOnOverlay(event: MouseEvent, modal: string) {
    if (event.target !== event.currentTarget) return;

    if (modal === 'form') {
      this.closeSiteFormModal();
    }

    if (modal === 'view') {
      this.closeViewSiteModal();
    }
  }

  resetDemo() {
    this.searchText = '';
    this.closeSiteFormModal();
    this.closeViewSiteModal();
    this.loadSites();
  }
}