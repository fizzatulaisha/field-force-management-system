import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService } from '../services/api.service';

interface Customer {
  id: string;
  name: string;
  contact: string;
  phone: string;
  email: string;
  sites: number;
  siteList: string[];
}

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './customers.html',
  styleUrl: './customers.css'
})
export class Customers implements OnInit {
  customers: Customer[] = [];
  nextCustomerNum = 1;
  searchText = '';

  state: 'loading' | 'ready' | 'empty' | 'error' = 'loading';
  errorMessage = '';

  showCustomerFormModal = false;
  showViewCustomerModal = false;

  editingCustomerId: string | null = null;
  selectedCustomer: Customer | null = null;

  newCustomer = this.emptyCustomer();

  fieldErrors: { [key: string]: string } = {};

  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.state = 'loading';
    this.errorMessage = '';

    this.apiService.getCustomers().subscribe({
      next: (res) => {
        const list = this.extractArray(res);
        this.customers = list.map((raw: any, idx: number) => ({
          id: String(raw?.id ?? `C-${String(idx + 1).padStart(2, '0')}`),
          name: String(raw?.name ?? raw?.companyName ?? 'Unnamed customer'),
          contact: String(raw?.contactName ?? raw?.contact ?? '—'),
          phone: String(raw?.phone ?? '—'),
          email: String(raw?.email ?? '—'),
          sites: Array.isArray(raw?.sites) ? raw.sites.length : Number(raw?.sitesCount ?? raw?.sites ?? 0),
          siteList: Array.isArray(raw?.sites)
            ? raw.sites.map((s: any) => String(s?.address ?? s?.name ?? s))
            : []
        }));
        this.nextCustomerNum = this.customers.length + 1;
        this.state = this.customers.length > 0 ? 'ready' : 'empty';
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.customers = [];
        this.state = 'error';
        this.errorMessage =
          err.status === 0
            ? 'Cannot reach backend API (http://localhost:5052).'
            : 'Failed to load customers from server.';
        this.cdr.detectChanges();
      }
    });
  }

  private extractArray(res: unknown): any[] {
    if (Array.isArray(res)) return res;
    if (res && typeof res === 'object') {
      const obj = res as Record<string, unknown>;
      for (const key of ['items', 'data', 'customers', 'results']) {
        if (Array.isArray(obj[key])) return obj[key] as any[];
      }
    }
    return [];
  }

  emptyCustomer() {
    return {
      name: '',
      contact: '',
      phone: '',
      email: '',
      sites: 1
    };
  }

  get filteredCustomers(): Customer[] {
    const query = this.searchText.trim().toLowerCase();

    if (!query) return this.customers;

    return this.customers.filter(customer => {
      const searchableText =
        `${customer.name} ${customer.contact} ${customer.phone} ${customer.email}`;

      return searchableText.toLowerCase().includes(query);
    });
  }

  get customersCountText(): string {
    if (this.searchText.trim()) {
      return `${this.filteredCustomers.length} of ${this.customers.length} customers`;
    }

    return `${this.customers.length} ${
      this.customers.length === 1 ? 'customer' : 'customers'
    }`;
  }

  openAddCustomerModal() {
    this.editingCustomerId = null;
    this.newCustomer = this.emptyCustomer();
    this.fieldErrors = {};
    this.showCustomerFormModal = true;
  }

  openEditCustomerModal(customer: Customer) {
    this.editingCustomerId = customer.id;

    this.newCustomer = {
      name: customer.name,
      contact: customer.contact,
      phone: customer.phone,
      email: customer.email,
      sites: customer.sites
    };

    this.fieldErrors = {};
    this.showCustomerFormModal = true;
  }

  closeCustomerFormModal() {
    this.showCustomerFormModal = false;
    this.editingCustomerId = null;
    this.newCustomer = this.emptyCustomer();
    this.fieldErrors = {};
  }

  saveCustomer() {
    const name = this.newCustomer.name.trim();
    const contact = this.newCustomer.contact.trim();
    const phone = this.newCustomer.phone.trim();
    const email = this.newCustomer.email.trim();
    const sites = Math.max(0, Number(this.newCustomer.sites) || 0);

    this.fieldErrors = {};

    if (!name) {
      this.fieldErrors['name'] = 'Customer name is required.';
    }

    if (!contact) {
      this.fieldErrors['contact'] = 'Contact person is required.';
    }

    if (!phone) {
      this.fieldErrors['phone'] = 'Phone number is required.';
    }

    if (!email) {
      this.fieldErrors['email'] = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.fieldErrors['email'] = 'Please enter a valid email address.';
    }

    if (Object.keys(this.fieldErrors).length > 0) {
      return;
    }

    if (this.editingCustomerId) {
      const customer = this.customers.find(c => c.id === this.editingCustomerId);
      if (customer) {
        customer.name = name;
        customer.contact = contact;
        customer.phone = phone;
        customer.email = email;
        customer.sites = sites;
      }
    } else {
      const newId = `C-${String(this.nextCustomerNum++).padStart(2, '0')}`;
      this.customers.push({
        id: newId,
        name,
        contact,
        phone,
        email,
        sites,
        siteList: sites > 0 ? [`Primary site — ${name}`] : []
      });
      this.state = 'ready';
    }

    this.closeCustomerFormModal();
  }

  openViewCustomerModal(customer: Customer) {
    this.selectedCustomer = customer;
    this.showViewCustomerModal = true;
  }

  closeViewCustomerModal() {
    this.showViewCustomerModal = false;
    this.selectedCustomer = null;
  }

  closeOnOverlay(event: MouseEvent, modal: string) {
    if (event.target !== event.currentTarget) return;

    if (modal === 'form') {
      this.closeCustomerFormModal();
    }

    if (modal === 'view') {
      this.closeViewCustomerModal();
    }
  }

  resetDemo() {
    this.searchText = '';
    this.closeCustomerFormModal();
    this.closeViewCustomerModal();
    this.loadCustomers();
  }
}