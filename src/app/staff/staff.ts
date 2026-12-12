import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: 'Active' | 'Inactive';
  role: string;
  assignedJobs: number;
}

@Component({
  selector: 'app-staff',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './staff.html',
  styleUrl: './staff.css'
})

export class Staff {

  // Initial Staff Data
  initialStaff: StaffMember[] = [
    {
      id: 'S-01',
      name: 'Maya Reed',
      email: 'maya@fieldflow.demo',
      phone: '+00 555 0104',
      status: 'Inactive',
      role: 'Field Technician',
      assignedJobs: 2
    },
    {
      id: 'S-02',
      name: 'Daniel Okoye',
      email: 'daniel@fieldflow.demo',
      phone: '+00 555 0105',
      status: 'Active',
      role: 'Senior Technician',
      assignedJobs: 3
    },
    {
      id: 'S-03',
      name: 'Sam Patel',
      email: 'sam@fieldflow.demo',
      phone: '+00 555 0106',
      status: 'Active',
      role: 'Field Technician',
      assignedJobs: 2
    },
    {
      id: 'S-04',
      name: 'Lina Torres',
      email: 'lina@fieldflow.demo',
      phone: '+00 555 0107',
      status: 'Active',
      role: 'HVAC Specialist',
      assignedJobs: 1
    },
    {
      id: 'S-05',
      name: 'Noah Kim',
      email: 'noah@fieldflow.demo',
      phone: '+00 555 0108',
      status: 'Inactive',
      role: 'Field Technician',
      assignedJobs: 0
    }
  ];

  // Staff List
  staffMembers: StaffMember[] = [];

  nextStaffNum = 6;

  // Search
  searchText = '';

  // Modal Controls
  showStaffFormModal = false;
  showViewStaffModal = false;

  // Editing Staff
  editingStaffId: string | null = null;

  // Selected Staff
  selectedStaff: StaffMember | null = null;

  // Form Data
  newStaff = this.emptyStaff();

  constructor() {
    this.resetDemo();
  }

  // Empty Form
  emptyStaff(): StaffMember {
    return {
      id: '',
      name: '',
      email: '',
      phone: '',
      status: 'Active',
      role: 'Field Technician',
      assignedJobs: 0
    };
  }

  // Search Filter
  get filteredStaff(): StaffMember[] {

    const query = this.searchText.trim().toLowerCase();

    return this.staffMembers.filter(member => {

      const searchableText =
        `${member.name} ${member.email} ${member.phone}`.toLowerCase();

      return searchableText.includes(query);

    });
  }

  // Open Add Staff Modal
  openAddStaffModal(): void {

    this.editingStaffId = null;
    this.newStaff = this.emptyStaff();

    this.showStaffFormModal = true;
  }

  // Open Edit Staff Modal
  openEditStaffModal(member: StaffMember): void {

    this.editingStaffId = member.id;

    this.newStaff = { ...member };

    this.showStaffFormModal = true;
  }

  // Close Staff Form Modal
  closeStaffFormModal(): void {

    this.showStaffFormModal = false;
    this.editingStaffId = null;
    this.newStaff = this.emptyStaff();
  }

  // Save Staff
  saveStaff(): void {

    const name = this.newStaff.name.trim();
    const email = this.newStaff.email.trim();
    const phone = this.newStaff.phone.trim();

    if (!name || !email || !phone) {
      return;
    }

    if (this.editingStaffId) {

      const member = this.staffMembers.find(
        staff => staff.id === this.editingStaffId
      );

      if (member) {

        member.name = name;
        member.email = email;
        member.phone = phone;
        member.status = this.newStaff.status;

      }

    } else {

      const newMember: StaffMember = {
        ...this.newStaff,
        id: `S-${String(this.nextStaffNum).padStart(2, '0')}`,
        name,
        email,
        phone,
        role: 'Field Technician',
        assignedJobs: 0
      };

      this.staffMembers.push(newMember);

      this.nextStaffNum++;

    }

    this.closeStaffFormModal();
  }

  // View Staff Details
  openViewStaffModal(member: StaffMember): void {

    this.selectedStaff = member;

    this.showViewStaffModal = true;
  }

  // Close View Modal
  closeViewStaffModal(): void {

    this.showViewStaffModal = false;
    this.selectedStaff = null;
  }

  // Activate / Deactivate Staff
  toggleStaffStatus(member: StaffMember): void {

    member.status =
      member.status === 'Active' ? 'Inactive' : 'Active';

  }

  // Close Modals on Overlay Click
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

  // Reset Demo Data
  resetDemo(): void {

    this.staffMembers = this.initialStaff.map(
      member => ({ ...member })
    );

    this.nextStaffNum = 6;
    this.searchText = '';

    this.closeStaffFormModal();
    this.closeViewStaffModal();
  }

}