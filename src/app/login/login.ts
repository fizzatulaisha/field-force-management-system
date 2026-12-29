import { Component, EventEmitter, Output, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService } from '../services/api.service';

interface SampleAccount {
  role: string;
  email: string;
  password: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  constructor(
    private cdr: ChangeDetectorRef,
    private apiService: ApiService
  ) {}

  @Output() loginSuccess = new EventEmitter<void>();

  email = '';
  password = '';

  showPassword = false;
  loading = false;

  errorMessage = '';
  successMessage = '';

  selectedAccount = '';

  sampleAccounts: SampleAccount[] = [
    { role: 'Administrator', email: 'admin@fieldflow.demo', password: '' },
    { role: 'Planner', email: 'planner@fieldflow.demo', password: '' },
    { role: 'Field Staff', email: 'maya@fieldflow.demo', password: '' }
  ];

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  fillAccount(account: SampleAccount): void {
    this.email = account.email;
    this.password = account.password;

    this.selectedAccount = account.email;

    this.errorMessage = '';
    this.successMessage = '';
  }

  login(): void {
    if (this.loading) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    const normalizedEmail = this.email.trim().toLowerCase();
    const enteredPassword = this.password;

    if (!normalizedEmail || !enteredPassword) {
      this.errorMessage = 'Please enter your email and password.';
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }

    this.loading = true;

    this.apiService.login({ email: normalizedEmail, password: enteredPassword }).subscribe({
      next: (res) => {
        this.loading = false;

        if (!res?.token) {
          this.errorMessage = 'Login succeeded without a token.';
          this.cdr.detectChanges();
          return;
        }

        localStorage.setItem('token', res.token);
        localStorage.setItem(
          'fieldflow_session',
          JSON.stringify({
            userId: res.userId,
            fullName: res.fullName,
            email: res.email || normalizedEmail,
            role: res.role || 'Field Staff'
          })
        );

        this.successMessage = `Welcome! You are logged in as ${res.role || 'User'}.`;
        this.cdr.detectChanges();
        this.loginSuccess.emit();
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;

        if (err.status === 401) {
          this.errorMessage = 'Invalid email or password.';
        } else if (err.status === 0) {
          this.errorMessage = 'Cannot reach backend API (http://localhost:5052).';
        } else {
          this.errorMessage = 'Login failed. Please try again.';
        }

        this.cdr.detectChanges();
      }
    });
  }
}