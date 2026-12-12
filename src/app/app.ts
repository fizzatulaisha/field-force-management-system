
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { Login } from './login/login';
import { Dashboard } from './dashboard/dashboard';
import { FieldApp } from './field-app/field-app';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    Login,
    Dashboard,
    FieldApp
  ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {

  isLoggedIn = false;
  currentRole = '';

  ngOnInit(): void {
    this.checkSession();
  }

  checkSession(): void {

    const session = localStorage.getItem('fieldflow_session');

    if (session) {
      try {
        const user = JSON.parse(session);

        this.isLoggedIn = true;
        this.currentRole = user.role || '';

      } catch {
        localStorage.removeItem('fieldflow_session');
        this.isLoggedIn = false;
        this.currentRole = '';
      }

    } else {
      this.isLoggedIn = false;
      this.currentRole = '';
    }

  }

  get isFieldStaff(): boolean {
    return this.currentRole === 'Field Staff';
  }

  onLoginSuccess(): void {
    this.checkSession();
  }
  
  onLogout(): void {
  localStorage.removeItem('fieldflow_session');
  this.checkSession();
}
}
