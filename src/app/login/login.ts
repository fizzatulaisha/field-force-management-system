import { Component, EventEmitter, Output, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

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

  constructor(private cdr: ChangeDetectorRef) {}

  @Output() loginSuccess = new EventEmitter<void>();

  email = '';
  password = '';

  showPassword = false;
  loading = false;

  errorMessage = '';
  successMessage = '';

  selectedAccount = '';

  sampleAccounts: SampleAccount[] = [
    {
      role: 'Administrator',
      email: 'admin@fieldflow.demo',
      password: 'DEMO1234'
    },
    {
      role: 'Planner',
      email: 'planner@fieldflow.demo',
      password: 'DEMO1234'
    },
    {
      role: 'Field Staff',
      email: 'maya@fieldflow.demo',
      password: 'DEMO1234'
    }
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

    setTimeout(() => {

      const account = this.sampleAccounts.find(
        user =>
          user.email.toLowerCase() === normalizedEmail &&
          user.password === enteredPassword
      );

      this.loading = false;
      this.cdr.detectChanges();

      if (!account) {
        this.errorMessage = 'Invalid email or password.';
        this.cdr.detectChanges();
        return;
      }

      localStorage.setItem(
        'fieldflow_session',
        JSON.stringify({
          email: account.email,
          role: account.role
        })
      );

      this.successMessage =
        `Welcome! You are logged in as ${account.role}.`;

      this.cdr.detectChanges();

      this.loginSuccess.emit();

    }, 600);

  }

}