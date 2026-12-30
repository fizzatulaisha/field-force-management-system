import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService } from '../services/api.service';

interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: 'Active' | 'Inactive';
  role: string;
  assignedJobs: number;
  password?: string;
}

@Component({
  selector: 'app-staff',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './staff.html',
  styleUrl: './staff.css'
})
export class Staff implements OnInit {
  staffMembers: StaffMember[] = [];
  nextStaffNum = 1;
  searchText = '';

  state: 'loading' | 'ready' | 'empty' | 'error' = 'loading';
  errorMessage = '';

  showStaffFormModal = false;
  showViewStaffModal = false;

  editingStaffId: string | null = null;
  selectedStaff: StaffMember | null = null;

  newStaff = this.emptyStaff();

  constructor(
    private apiService: ApiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.state = 'loading';
    this.errorMessage = '';

    this.apiService.getUsers().subscribe({
      next: (res) => {
        const list = this.extractArray(res);
        this.staffMembers = list.filter((raw: any) => String(raw?.role ?? '').toUpperCase() === 'FIELD_STAFF').map((raw: any, idx: number) => ({
          id: String(raw?.id ?? raw?.userId ?? `S-${String(idx + 1).padStart(2, '0')}`),
          name: String(raw?.fullName ?? raw?.name ?? raw?.email ?? 'Unnamed user'),
          email: String(raw?.email ?? '—'),
          phone: String(raw?.phone ?? '—'),
          status: raw?.isActive === false || raw?.status === 'Inactive' ? 'Inactive' : 'Active',
          role: String(raw?.role ?? 'Field Technician'),
          assignedJobs: Number(raw?.assignedJobs ?? 0)
        }));
        this.nextStaffNum = this.staffMembers.length + 1;
        this.state = this.staffMembers.length > 0 ? 'ready' : 'empty';
        this.cdr.detectChanges();
      },
      error: (err: HttpErrorResponse) => {
        this.staffMembers = [];
        this.state = 'error';
        this.errorMessage =
          err.status === 0
            ? 'Cannot reach backend API (http://localhost:5052).'
            : 'Failed to load staff from /api/users.';
        this.cdr.detectChanges();
      }
    });
  }

  private extractArray(res: unknown): any[] {
    if (Array.isArray(res)) return res;
    if (res && typeof res === 'object') {
      const obj = res as Record<string, unknown>;
      for (const key of ['items', 'data', 'users', 'staff', 'results']) {
        if (Array.isArray(obj[key])) return obj[key] as any[];
      }
    }
    return [];
  }

  emptyStaff(): StaffMember {
    return {
      id: '',
      name: '',
      email: '',
      phone: '',
      status: 'Active',
      role: 'Field Technician',
      assignedJobs: 0,
      password: ''
    };
  }

  get filteredStaff(): StaffMember[] {
    const query = this.searchText.trim().toLowerCase();

    return this.staffMembers.filter(member => {
      const searchableText =
        `${member.name} ${member.email} ${member.phone}`.toLowerCase();

      return searchableText.includes(query);
    });
  }

  openAddStaffModal(): void {
    this.editingStaffId = null;
    this.newStaff = this.emptyStaff();
    this.showStaffFormModal = true;
  }

  openEditStaffModal(member: StaffMember): void {
    this.editingStaffId = member.id;
    this.newStaff = { ...member };
    this.showStaffFormModal = true;
  }

  closeStaffFormModal(): void {
    this.showStaffFormModal = false;
    this.editingStaffId = null;
    this.newStaff = this.emptyStaff();
  }

  saveStaff(): void {
    const name = this.newStaff.name.trim();
    const email = this.newStaff.email.trim();
    const phone = this.newStaff.phone.trim();

    if (!name || !email || !phone) {
      return;
    }

    if (!this.editingStaffId && (!this.newStaff.password || this.newStaff.password.length < 8)) {
      this.errorMessage = 'A password of at least 8 characters is required for a new staff account.';
      return;
    }

    const request = this.editingStaffId
      ? this.apiService.updateUser(Number(this.editingStaffId), { fullName: name, phone })
      : this.apiService.createUser({
          fullName: name,
          email,
          phone,
          password: this.newStaff.password,
          role: 'FIELD_STAFF'
        });

    request.subscribe({
      next: () => {
        this.closeStaffFormModal();
        this.loadUsers();
      },
      error: (err: HttpErrorResponse) => {
        this.errorMessage = err.status === 409
          ? 'This email address is already registered.'
          : 'Unable to save staff member. Please check the details.';
        this.cdr.detectChanges();
      }
    });
  }

  openViewStaffModal(member: StaffMember): void {
    this.selectedStaff = member;
    this.showViewStaffModal = true;
  }

  closeViewStaffModal(): void {
    this.showViewStaffModal = false;
    this.selectedStaff = null;
  }

  toggleStaffStatus(member: StaffMember): void {
    const nextActive = member.status !== 'Active';
    if (!window.confirm(`${nextActive ? 'Activate' : 'Deactivate'} ${member.name}?`)) return;
    this.apiService.setUserActive(Number(member.id), nextActive).subscribe({
      next: () => this.loadUsers(),
      error: () => {
        this.errorMessage = 'Unable to update staff status.';
        this.cdr.detectChanges();
      }
    });
  }

  closeOnOverlay(event: MouseEvent, modal: string): void {
    if (event.target !== event.currentTarget) {
      return;
    }

    if (modal === 'form') {
      this.closeStaffFormModal();
    }

    if (modal === 'view') {
      this.closeViewStaffModal();
    }
  }

  resetDemo(): void {
    this.searchText = '';
    this.closeStaffFormModal();
    this.closeViewStaffModal();
    this.loadUsers();
  }
}