import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AdminAuthService } from '../services/admin-auth.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <!-- Background pattern -->
      <div class="absolute inset-0 opacity-5"
           style="background-image: url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')">
      </div>

      <div class="relative w-full max-w-md">
        <!-- Header -->
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 mb-4">
            <span class="material-icons text-white text-3xl">admin_panel_settings</span>
          </div>
          <h1 class="text-2xl font-bold text-white">Platform Administration</h1>
          <p class="text-slate-400 text-sm mt-1">Garage Management System — SaaS Control Panel</p>
        </div>

        <!-- Login Card -->
        <div class="bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 p-8">
          <h2 class="text-lg font-semibold text-white mb-6">Super Admin Login</h2>

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" novalidate>
            <!-- Email -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-slate-300 mb-1.5" for="email">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                formControlName="email"
                autocomplete="username"
                class="w-full px-4 py-2.5 rounded-lg bg-slate-700 border text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                [class.border-slate-600]="!emailError"
                [class.border-red-500]="emailError"
                placeholder="admin@platform.ae"
              />
              @if (emailError) {
                <p class="mt-1 text-xs text-red-400">{{ emailError }}</p>
              }
            </div>

            <!-- Password -->
            <div class="mb-6">
              <label class="block text-sm font-medium text-slate-300 mb-1.5" for="password">
                Password
              </label>
              <div class="relative">
                <input
                  id="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  autocomplete="current-password"
                  class="w-full px-4 py-2.5 pr-10 rounded-lg bg-slate-700 border text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
                  [class.border-slate-600]="!passwordError"
                  [class.border-red-500]="passwordError"
                  placeholder="••••••••••••"
                />
                <button
                  type="button"
                  (click)="togglePassword()"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition"
                >
                  <span class="material-icons text-lg">{{ showPassword() ? 'visibility_off' : 'visibility' }}</span>
                </button>
              </div>
              @if (passwordError) {
                <p class="mt-1 text-xs text-red-400">{{ passwordError }}</p>
              }
            </div>

            <!-- Error message -->
            @if (errorMessage()) {
              <div class="mb-4 p-3 rounded-lg bg-red-900/30 border border-red-700 flex items-start gap-2">
                <span class="material-icons text-red-400 text-base mt-0.5">error_outline</span>
                <p class="text-red-300 text-sm">{{ errorMessage() }}</p>
              </div>
            }

            <!-- Submit -->
            <button
              type="submit"
              [disabled]="loading()"
              class="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition flex items-center justify-center gap-2"
            >
              @if (loading()) {
                <span class="material-icons animate-spin text-lg">refresh</span>
                Signing in…
              } @else {
                <span class="material-icons text-lg">login</span>
                Sign In to Platform
              }
            </button>
          </form>
        </div>

        <!-- Security notice -->
        <p class="text-center text-slate-500 text-xs mt-4">
          Restricted access. All platform actions are logged and audited.
        </p>
      </div>
    </div>
    <!-- Material Icons CDN link loaded in index.html -->
  `,
})
export class AdminLoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AdminAuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  loading = signal(false);
  errorMessage = signal<string | null>(null);
  showPassword = signal(false);

  readonly loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  get emailError(): string | null {
    const ctrl = this.loginForm.get('email');
    if (!ctrl?.touched) return null;
    if (ctrl.hasError('required')) return 'Email is required';
    if (ctrl.hasError('email')) return 'Enter a valid email address';
    return null;
  }

  get passwordError(): string | null {
    const ctrl = this.loginForm.get('password');
    if (!ctrl?.touched) return null;
    if (ctrl.hasError('required')) return 'Password is required';
    if (ctrl.hasError('minlength')) return 'Password must be at least 8 characters';
    return null;
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  onSubmit(): void {
    this.loginForm.markAllAsTouched();
    if (this.loginForm.invalid || this.loading()) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.loginForm.getRawValue();

    this.auth.login(email!, password!).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/admin';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(
          err?.error?.message ?? 'Invalid credentials. Please check your email and password.',
        );
      },
    });
  }
}
