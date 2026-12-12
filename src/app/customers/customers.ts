import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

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
export class Customers {

  initialCustomers: Customer[] = [
    {
      id: 'C-01',
      name: 'Westbridge Properties',
      contact: 'Hannah Cole',
      phone: '+00 555 0201',
      email: 'hannah@westbridge.demo',
      sites: 1,
      siteList: ['14 Bridge Plaza, Westbridge Tower']
    },
    {
      id: 'C-02',
      name: 'Harbor Medical Group',
      contact: 'Dr. Irfan Malik',
      phone: '+00 555 0202',
      email: 'facilities@harbor.demo',
      sites: 2,
      siteList: [
        '90 Garden Avenue, Harbor Medical Centre',
        '28 Park Street, Harbor Clinic North'
      ]
    },
    {
      id: 'C-03',
      name: 'Meridian Retail',
      contact: 'Sofia Alvarez',
      phone: '+00 555 0203',
      email: 'sofia@meridian.demo',
      sites: 2,
      siteList: [
        '72 Ring Road, Meridian Outlet',
        '5 Market Street, Meridian Central'
      ]
    },
    {
      id: 'C-04',
      name: 'Northline Logistics',
      contact: 'Ben Carter',
      phone: '+00 555 0204',
      email: 'ops@northline.demo',
      sites: 1,
      siteList: ['3 Freight Lane, Northline Depot']
    }
  ];

  customers: Customer[] = [];
  nextCustomerNum = 5;
  searchText = '';

  showCustomerFormModal = false;
  showViewCustomerModal = false;

  editingCustomerId: string | null = null;
  selectedCustomer: Customer | null = null;

  newCustomer = this.emptyCustomer();

  fieldErrors: { [key: string]: string } = {};

  constructor() {
    this.resetDemo();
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
      const customer = this.customers.find(
        c => c.id === this.editingCustomerId
      );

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
    this.customers = this.initialCustomers.map(customer => ({
      ...customer,
      siteList: [...customer.siteList]
    }));

    this.nextCustomerNum = 5;
    this.searchText = '';

    this.closeCustomerFormModal();
    this.closeViewCustomerModal();
  }
}