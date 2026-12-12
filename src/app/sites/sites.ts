
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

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
export class Sites {

  initialSites: Site[] = [
    {
      id: 'ST-01',
      address: '14 Canal Road, Westbridge Tower',
      customer: 'Westbridge Properties',
      lat: '31.5262',
      lng: '74.3481',
      notes: 'Check in at ground-floor reception desk.'
    },
    {
      id: 'ST-02',
      address: '90 Garden Avenue, Harbor Medical Centre',
      customer: 'Harbor Medical Group',
      lat: '31.5120',
      lng: '74.3702',
      notes: 'Service entrance located on the east side.'
    },
    {
      id: 'ST-03',
      address: '5 Market Street, Meridian Plaza',
      customer: 'Meridian Retail',
      lat: '31.5348',
      lng: '74.3655',
      notes: 'Loading bay open 07:00–19:00.'
    },
    {
      id: 'ST-04',
      address: '72 Ring Road, Meridian Outlet',
      customer: 'Meridian Retail',
      lat: '31.5035',
      lng: '74.3519',
      notes: 'Contact store manager on arrival.'
    },
    {
      id: 'ST-05',
      address: '3 Freight Lane, Northline Depot',
      customer: 'Northline Logistics',
      lat: '31.5190',
      lng: '74.3340',
      notes: 'Hi-vis vest required inside yard.'
    },
    {
      id: 'ST-06',
      address: '28 Park Street, Harbor Clinic North',
      customer: 'Harbor Medical Group',
      lat: '31.5290',
      lng: '74.3790',
      notes: 'Plant room access key held at reception.'
    }
  ];

  sites: Site[] = [];

  nextSiteNum = 7;
  searchText = '';

  showSiteFormModal = false;
  showViewSiteModal = false;

  editingSiteId: string | null = null;
  selectedSite: Site | null = null;

  fieldErrors: { [key: string]: string } = {};

  newSite = this.emptySite();

  customers = [
    'Westbridge Properties',
    'Harbor Medical Group',
    'Meridian Retail',
    'Northline Logistics'
  ];

  constructor() {
    this.resetDemo();
  }

  emptySite() {
    return {
      address: '',
      customer: 'Westbridge Properties',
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
    const customer = this.newSite.customer;
    const latValue = Number(this.newSite.lat);
    const lngValue = Number(this.newSite.lng);
    const notes = this.newSite.notes.trim() || 'Standard site access.';

    this.fieldErrors = {};

    if (!address) {
      this.fieldErrors['address'] = 'Site address is required.';
    }

    if (!customer) {
      this.fieldErrors['customer'] = 'Please select a customer.';
    }

    if (this.newSite.lat === '' || !Number.isFinite(latValue) ||
        latValue < -90 || latValue > 90) {
      this.fieldErrors['lat'] = 'Enter a valid latitude between -90 and 90.';
    }

    if (this.newSite.lng === '' || !Number.isFinite(lngValue) ||
        lngValue < -180 || lngValue > 180) {
      this.fieldErrors['lng'] = 'Enter a valid longitude between -180 and 180.';
    }

    if (Object.keys(this.fieldErrors).length > 0) return;

    const lat = latValue.toFixed(4);
    const lng = lngValue.toFixed(4);

    if (this.editingSiteId) {
      const site = this.sites.find(s => s.id === this.editingSiteId);

      if (site) {
        site.address = address;
        site.customer = customer;
        site.lat = lat;
        site.lng = lng;
        site.notes = notes;
      }
    } else {
      const newId = `ST-${String(this.nextSiteNum++).padStart(2, '0')}`;

      this.sites.push({
        id: newId,
        address,
        customer,
        lat,
        lng,
        notes
      });
    }

    this.closeSiteFormModal();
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
    this.sites = this.initialSites.map(site => ({ ...site }));
    this.nextSiteNum = 7;
    this.searchText = '';

    this.closeSiteFormModal();
    this.closeViewSiteModal();
  }

}
