
import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  @Output() loginSuccess = new EventEmitter<void>();

  email = '';
  password = '';

  showPassword = false;
  loading = false;

  errorMessage = '';
  successMessage = '';

  selectedAccount = '';

  sampleAccounts = [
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

  fillAccount(account: any): void {

    this.email = account.email;
    this.password = account.password;

    this.selectedAccount = account.email;

    this.errorMessage = '';
    this.successMessage = '';

  }

  login(): void {

    this.errorMessage = '';
    this.successMessage = '';

    if (!this.email || !this.password) {

      this.errorMessage =
        'Please enter your email and password.';

      return;
    }

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(this.email)) {

      this.errorMessage =
        'Please enter a valid email address.';

      return;
    }

    this.loading = true;

    setTimeout(() => {

      const account = this.sampleAccounts.find(
        user =>
          user.email === this.email &&
          user.password === this.password
      );

      this.loading = false;

      if (!account) {

        this.errorMessage =
          'Invalid email or password.';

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

      this.loginSuccess.emit();

    }, 600);

  }

}
