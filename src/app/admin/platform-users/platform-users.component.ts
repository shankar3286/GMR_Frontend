import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AdminApiService, AdminUser } from '../services/admin-api.service';
import { AdminAuthService } from '../services/admin-auth.service';

@Component({
  selector: 'app-platform-users',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="space-y-5">
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 class="text-2xl font-bold text-white">Platform Admin Users</h1>
          <p class="text-slate-400 text-sm">Manage SUPER_ADMIN accounts</p>
        </div>
        <button (click)="showCreateModal.set(true)"
                class="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition">
          <span class="material-icons text-base">add</span>
          New Admin User
        </button>
      </div>

      <div class="bg-slate-800 rounded-xl border border-slate-700/50 overflow-hidden">
        @if (loading()) {
          <div class="p-8 flex justify-center">
            <span class="material-icons animate-spin text-indigo-400 text-3xl">refresh</span>
          </div>
        } @else if (users().length === 0) {
          <div class="p-12 text-center">
            <span class="material-icons text-slate-600 text-5xl">manage_accounts</span>
            <p class="text-slate-400 mt-2">No platform admin users found</p>
          </div>
        } @else {
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-slate-700/50">
                <th class="px-4 py-3 text-left text-slate-400 font-medium">Name</th>
                <th class="px-4 py-3 text-left text-slate-400 font-medium">Email</th>
                <th class="px-4 py-3 text-left text-slate-400 font-medium">Status</th>
                <th class="px-4 py-3 text-left text-slate-400 font-medium hidden md:table-cell">Last Login</th>
                <th class="px-4 py-3 text-right text-slate-400 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (user of users(); track user.id) {
                <tr class="border-b border-slate-700/30 hover:bg-slate-700/20 transition">
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-3">
                      <div class="w-8 h-8 rounded-full bg-indigo-700 flex items-center justify-center text-white text-xs font-bold">
                        {{ user.firstName[0] }}{{ user.lastName[0] }}
                      </div>
                      <span class="text-white font-medium">{{ user.firstName }} {{ user.lastName }}</span>
                      @if (user.id === currentAdminId()) {
                        <span class="px-1.5 py-0.5 rounded text-xs bg-indigo-900/50 text-indigo-300">You</span>
                      }
                    </div>
                  </td>
                  <td class="px-4 py-3 text-slate-300">{{ user.email }}</td>
                  <td class="px-4 py-3">
                    <span class="px-2 py-0.5 rounded-full text-xs font-semibold"
                          [class.bg-emerald-900/50]="user.isActive"
                          [class.text-emerald-400]="user.isActive"
                          [class.bg-slate-700]="!user.isActive"
                          [class.text-slate-400]="!user.isActive">
                      {{ user.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td class="px-4 py-3 hidden md:table-cell text-slate-400 text-xs">
                    {{ user.lastLogin ? (user.lastLogin | date:'dd MMM yyyy HH:mm') : 'Never' }}
                  </td>
                  <td class="px-4 py-3 text-right">
                    @if (user.id !== currentAdminId()) {
                      @if (user.isActive) {
                        <button (click)="deactivate(user)"
                                class="text-amber-400 hover:text-amber-300 text-xs font-medium transition">
                          Deactivate
                        </button>
                      } @else {
                        <button (click)="reactivate(user)"
                                class="text-emerald-400 hover:text-emerald-300 text-xs font-medium transition">
                          Reactivate
                        </button>
                      }
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>

    <!-- Create Admin Modal -->
    @if (showCreateModal()) {
      <div class="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
        <div class="bg-slate-800 rounded-2xl border border-slate-700 p-6 w-full max-w-md">
          <h3 class="text-white font-semibold text-lg mb-4">Create Admin User</h3>
          <form [formGroup]="createForm" (ngSubmit)="onCreate()" class="space-y-4" novalidate>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-sm text-slate-300 mb-1">First Name</label>
                <input formControlName="firstName" type="text" class="create-input" />
              </div>
              <div>
                <label class="block text-sm text-slate-300 mb-1">Last Name</label>
                <input formControlName="lastName" type="text" class="create-input" />
              </div>
            </div>
            <div>
              <label class="block text-sm text-slate-300 mb-1">Email</label>
              <input formControlName="email" type="email" class="create-input" />
            </div>
            <div>
              <label class="block text-sm text-slate-300 mb-1">Password (min 12 chars)</label>
              <input formControlName="password" type="password" class="create-input" />
            </div>
            @if (createError()) {
              <p class="text-red-400 text-xs">{{ createError() }}</p>
            }
            <div class="flex gap-3 pt-2">
              <button type="button" (click)="showCreateModal.set(false)"
                      class="flex-1 py-2 rounded-lg bg-slate-700 text-white text-sm">Cancel</button>
              <button type="submit" [disabled]="createLoading()"
                      class="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold">
                {{ createLoading() ? 'Creating…' : 'Create' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
    <style>
      .create-input { width: 100%; padding: 0.5rem 0.75rem; border-radius: 0.5rem; background: rgb(51 65 85); border: 1px solid rgb(71 85 105); color: white; font-size: 0.875rem; }
    </style>
  `,
})
export class PlatformUsersComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AdminAuthService);
  private readonly fb = inject(FormBuilder);

  loading = signal(true);
  users = signal<AdminUser[]>([]);
  showCreateModal = signal(false);
  createLoading = signal(false);
  createError = signal<string | null>(null);

  readonly currentAdminId = () => this.auth.currentAdmin()?.id;

  readonly createForm = this.fb.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(12)]],
  });

  ngOnInit(): void { this.load(); }

  private load(): void {
    this.loading.set(true);
    this.api.getAdminUsers().subscribe({
      next: (r) => { this.users.set(r.data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  onCreate(): void {
    this.createForm.markAllAsTouched();
    if (this.createForm.invalid || this.createLoading()) return;
    this.createLoading.set(true);
    this.createError.set(null);
    this.api.createAdminUser(this.createForm.getRawValue() as any).subscribe({
      next: (u) => {
        this.users.update((list) => [u, ...list]);
        this.showCreateModal.set(false);
        this.createForm.reset();
        this.createLoading.set(false);
      },
      error: (err) => {
        this.createError.set(err?.error?.message ?? 'Failed to create user');
        this.createLoading.set(false);
      },
    });
  }

  deactivate(user: AdminUser): void {
    if (!confirm(`Deactivate ${user.firstName} ${user.lastName}?`)) return;
    this.api.deactivateAdminUser(user.id).subscribe({
      next: (u) => this.users.update((list) => list.map((x) => (x.id === u.id ? u : x))),
    });
  }

  reactivate(user: AdminUser): void {
    this.api.reactivateAdminUser(user.id).subscribe({
      next: (u) => this.users.update((list) => list.map((x) => (x.id === u.id ? u : x))),
    });
  }
}
