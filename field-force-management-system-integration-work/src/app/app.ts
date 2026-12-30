import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Login } from './login/login';
import { Dashboard } from './dashboard/dashboard';
import { FieldApp } from './field-app/field-app';
import { OfflineSyncService } from './services/offline-sync.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, Login, Dashboard, FieldApp],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  isLoggedIn = false;
  currentRole = '';

  constructor(private offlineSync: OfflineSyncService) {}

  ngOnInit(): void {
    this.checkSession();
    if (this.isLoggedIn) {
      void this.offlineSync.syncPendingReports();
    }
  }

  checkSession(): void {
    const raw = localStorage.getItem('fieldflow_session');
    const token = localStorage.getItem('token')?.trim();

    if (!raw || !token) {
      this.clearAuthState();
      return;
    }

    try {
      const user = JSON.parse(raw) as { role?: string };
      if (!user || typeof user !== 'object') {
        this.clearAuthState();
        return;
      }
      this.isLoggedIn = true;
      this.currentRole = user.role || '';
    } catch {
      this.clearAuthState();
    }
  }

  get isFieldStaff(): boolean {
    return ['FIELD_STAFF', 'FIELD STAFF', 'FIELDSTAFF'].includes(this.currentRole.trim().toUpperCase().replace(/-/g, '_')); 
  }

  onLoginSuccess(): void {
    this.checkSession();
    if (this.isLoggedIn) {
      void this.offlineSync.syncPendingReports();
    }
  }

  onLogout(): void {
    this.clearAuthState();
  }

  private clearAuthState(): void {
    localStorage.removeItem('fieldflow_session');
    localStorage.removeItem('token');
    this.isLoggedIn = false;
    this.currentRole = '';
  }
}