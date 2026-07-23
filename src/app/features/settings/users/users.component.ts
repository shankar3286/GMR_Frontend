import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { GridModule, PageService, SortService, FilterService, ToolbarService } from '@syncfusion/ej2-angular-grids';
import { environment } from '../../../../environments/environment';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

type DialogMode = 'create' | 'edit' | 'reset-password' | null;

const ROLES = ['MANAGER', 'RECEPTIONIST', 'TECHNICIAN', 'STOREKEEPER', 'ACCOUNTANT', 'GATE_SECURITY'];

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container animate-enter">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 class="text-2xl font-semibold text-primary-800">User Management</h1>
          <p class="text-sm text-gray-500 mt-1">Manage system users and their permissions</p>
        </div>
        <button class="btn-primary" (click)="openCreateDialog()">
          <span class="material-icons-round text-xl">person_add</span>
          Add User
        </button>
      </div>

      <!-- Filters -->
      <div class="card mb-6">
        <div class="flex flex-wrap gap-3 items-center">
          <div class="flex items-center gap-2 flex-1 min-w-48">
            <span class="material-icons-round text-gray-400">search</span>
            <input type="text" class="form-input flex-1" placeholder="Search by name or email..." [(ngModel)]="searchTerm" (input)="loadUsers()" />
          </div>
          <select class="form-input w-48" [(ngModel)]="roleFilter" (change)="loadUsers()">
            <option value="">All Roles</option>
            @for (role of roles; track role) {
              <option [value]="role">{{ role }}</option>
            }
          </select>
        </div>
      </div>

      <!-- Grid -->
      <div class="card overflow-hidden">
        @if (loading()) {
          <div class="p-6 space-y-3">
            @for (i of [1,2,3,4,5]; track i) {
              <div class="skeleton h-12 rounded"></div>
            }
          </div>
        } @else {
          <ejs-grid
            [dataSource]="users()"
            [allowPaging]="true"
            [pageSettings]="{ pageSize: 20 }"
            [allowSorting]="true"
            cssClass="e-grid-compact">
            <e-columns>
              <e-column headerText="Name" width="200" [allowSorting]="false">
                <ng-template #template let-data>
                  <span class="font-medium text-gray-900">{{ data.firstName }} {{ data.lastName }}</span>
                </ng-template>
              </e-column>
              <e-column field="email" headerText="Email" width="220">
                <ng-template #template let-data>
                  <span class="text-gray-600">{{ data.email }}</span>
                </ng-template>
              </e-column>
              <e-column field="role" headerText="Role" width="150">
                <ng-template #template let-data>
                  <span [class]="'badge ' + roleBadge(data.role)">{{ data.role }}</span>
                </ng-template>
              </e-column>
              <e-column field="isActive" headerText="Active" width="100" textAlign="Center">
                <ng-template #template let-data>
                  @if (data.isActive) {
                    <span class="material-icons-round text-success-700">check_circle</span>
                  } @else {
                    <span class="material-icons-round text-gray-300">cancel</span>
                  }
                </ng-template>
              </e-column>
              <e-column field="lastLogin" headerText="Last Login" width="140">
                <ng-template #template let-data>
                  <span class="text-gray-500">
                    {{ data.lastLogin ? (data.lastLogin | date:'dd MMM yy') : 'Never' }}
                  </span>
                </ng-template>
              </e-column>
              <e-column headerText="Actions" width="180" [allowSorting]="false">
                <ng-template #template let-data>
                  <div class="flex gap-2">
                    <button class="btn-secondary text-xs px-3 py-1" (click)="openEditDialog(data)">
                      <span class="material-icons-round text-sm">edit</span>
                      Edit
                    </button>
                    <button class="btn-outline text-xs px-3 py-1" (click)="openResetDialog(data)">
                      <span class="material-icons-round text-sm">lock_reset</span>
                      Reset PW
                    </button>
                  </div>
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        }
      </div>

      <!-- Create Dialog -->
      @if (dialogMode() === 'create') {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between p-6 border-b">
              <h2 class="text-lg font-semibold text-gray-900">Add User</h2>
              <button class="text-gray-400 hover:text-gray-600" (click)="closeDialog()">
                <span class="material-icons-round">close</span>
              </button>
            </div>
            <div class="p-6 space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="form-label">First Name <span class="text-red-500">*</span></label>
                  <input type="text" class="form-input" [(ngModel)]="createForm.firstName" placeholder="John" />
                </div>
                <div>
                  <label class="form-label">Last Name <span class="text-red-500">*</span></label>
                  <input type="text" class="form-input" [(ngModel)]="createForm.lastName" placeholder="Doe" />
                </div>
              </div>
              <div>
                <label class="form-label">Email <span class="text-red-500">*</span></label>
                <input type="email" class="form-input" [(ngModel)]="createForm.email" placeholder="john@garage.com" />
              </div>
              <div>
                <label class="form-label">Password <span class="text-red-500">*</span></label>
                <input type="password" class="form-input" [(ngModel)]="createForm.password" placeholder="Min 8 characters" minlength="8" />
              </div>
              <div>
                <label class="form-label">Role <span class="text-red-500">*</span></label>
                <select class="form-input" [(ngModel)]="createForm.role">
                  <option value="">-- Select Role --</option>
                  @for (role of roles; track role) {
                    <option [value]="role">{{ role }}</option>
                  }
                </select>
              </div>
              @if (formError()) {
                <div class="bg-error-50 text-error-700 text-sm p-3 rounded-lg">{{ formError() }}</div>
              }
            </div>
            <div class="flex justify-end gap-3 p-6 border-t">
              <button class="btn-outline" (click)="closeDialog()" [disabled]="saving()">Cancel</button>
              <button class="btn-primary" (click)="submitCreate()" [disabled]="saving()">
                @if (saving()) { <span class="material-icons-round animate-spin text-sm">refresh</span> }
                Create User
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Edit Dialog -->
      @if (dialogMode() === 'edit' && selectedUser()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg">
            <div class="flex items-center justify-between p-6 border-b">
              <h2 class="text-lg font-semibold text-gray-900">Edit User</h2>
              <button class="text-gray-400 hover:text-gray-600" (click)="closeDialog()">
                <span class="material-icons-round">close</span>
              </button>
            </div>
            <div class="p-6 space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="form-label">First Name <span class="text-red-500">*</span></label>
                  <input type="text" class="form-input" [(ngModel)]="editForm.firstName" />
                </div>
                <div>
                  <label class="form-label">Last Name <span class="text-red-500">*</span></label>
                  <input type="text" class="form-input" [(ngModel)]="editForm.lastName" />
                </div>
              </div>
              <div>
                <label class="form-label">Role <span class="text-red-500">*</span></label>
                <select class="form-input" [(ngModel)]="editForm.role">
                  @for (role of roles; track role) {
                    <option [value]="role">{{ role }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" class="w-4 h-4 accent-blue-600" [(ngModel)]="editForm.isActive" />
                  <span class="form-label mb-0">Active Account</span>
                </label>
              </div>
              @if (formError()) {
                <div class="bg-error-50 text-error-700 text-sm p-3 rounded-lg">{{ formError() }}</div>
              }
            </div>
            <div class="flex justify-end gap-3 p-6 border-t">
              <button class="btn-outline" (click)="closeDialog()" [disabled]="saving()">Cancel</button>
              <button class="btn-primary" (click)="submitEdit()" [disabled]="saving()">
                @if (saving()) { <span class="material-icons-round animate-spin text-sm">refresh</span> }
                Save Changes
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Reset Password Dialog -->
      @if (dialogMode() === 'reset-password' && selectedUser()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div class="flex items-center justify-between p-6 border-b">
              <h2 class="text-lg font-semibold text-gray-900">Reset Password</h2>
              <button class="text-gray-400 hover:text-gray-600" (click)="closeDialog()">
                <span class="material-icons-round">close</span>
              </button>
            </div>
            <div class="p-6 space-y-4">
              <p class="text-sm text-gray-600">
                Reset password for <span class="font-semibold">{{ selectedUser()!.firstName }} {{ selectedUser()!.lastName }}</span>
              </p>
              <div>
                <label class="form-label">New Password <span class="text-red-500">*</span></label>
                <input type="password" class="form-input" [(ngModel)]="resetPasswordValue" placeholder="Min 8 characters" />
              </div>
              @if (formError()) {
                <div class="bg-error-50 text-error-700 text-sm p-3 rounded-lg">{{ formError() }}</div>
              }
            </div>
            <div class="flex justify-end gap-3 p-6 border-t">
              <button class="btn-outline" (click)="closeDialog()" [disabled]="saving()">Cancel</button>
              <button class="btn-danger" (click)="submitResetPassword()" [disabled]="saving()">
                @if (saving()) { <span class="material-icons-round animate-spin text-sm">refresh</span> }
                Reset Password
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Toast -->
      @if (toast()) {
        <div class="fixed bottom-6 right-6 z-50 bg-gray-900 text-white px-5 py-3 rounded-lg shadow-lg flex items-center gap-2">
          <span class="material-icons-round text-green-400 text-sm">check_circle</span>
          {{ toast() }}
        </div>
      }
    </div>
  `,
})
export class UsersComponent implements OnInit {
  private http = inject(HttpClient);

  users = signal<User[]>([]);
  loading = signal(true);
  saving = signal(false);
  formError = signal('');
  toast = signal('');
  dialogMode = signal<DialogMode>(null);
  selectedUser = signal<User | null>(null);

  searchTerm = '';
  roleFilter = '';
  roles = ROLES;

  createForm = { firstName: '', lastName: '', email: '', password: '', role: '' };
  editForm = { firstName: '', lastName: '', role: '', isActive: true };
  resetPasswordValue = '';

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.loading.set(true);
    let url = `${environment.apiUrl}/users?page=1&limit=20`;
    if (this.searchTerm) url += `&search=${encodeURIComponent(this.searchTerm)}`;
    if (this.roleFilter) url += `&role=${this.roleFilter}`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        const data = res.data ?? res.users ?? res ?? [];
        this.users.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: () => {
        this.users.set([]);
        this.loading.set(false);
      },
    });
  }

  openCreateDialog() {
    this.createForm = { firstName: '', lastName: '', email: '', password: '', role: '' };
    this.formError.set('');
    this.dialogMode.set('create');
  }

  openEditDialog(user: User) {
    this.selectedUser.set(user);
    this.editForm = { firstName: user.firstName, lastName: user.lastName, role: user.role, isActive: user.isActive };
    this.formError.set('');
    this.dialogMode.set('edit');
  }

  openResetDialog(user: User) {
    this.selectedUser.set(user);
    this.resetPasswordValue = '';
    this.formError.set('');
    this.dialogMode.set('reset-password');
  }

  closeDialog() {
    this.dialogMode.set(null);
    this.selectedUser.set(null);
  }

  submitCreate() {
    const { firstName, lastName, email, password, role } = this.createForm;
    if (!firstName.trim() || !lastName.trim()) { this.formError.set('First and last name are required.'); return; }
    if (!email.trim()) { this.formError.set('Email is required.'); return; }
    if (password.length < 8) { this.formError.set('Password must be at least 8 characters.'); return; }
    if (!role) { this.formError.set('Please select a role.'); return; }
    this.formError.set('');
    this.saving.set(true);
    this.http.post(`${environment.apiUrl}/users`, this.createForm).subscribe({
      next: () => { this.saving.set(false); this.closeDialog(); this.loadUsers(); this.showToast('User created successfully'); },
      error: (err) => { this.saving.set(false); this.formError.set(err?.error?.message ?? 'Failed to create user.'); },
    });
  }

  submitEdit() {
    const { firstName, lastName, role } = this.editForm;
    if (!firstName.trim() || !lastName.trim()) { this.formError.set('First and last name are required.'); return; }
    if (!role) { this.formError.set('Please select a role.'); return; }
    this.formError.set('');
    this.saving.set(true);
    const user = this.selectedUser()!;
    this.http.put(`${environment.apiUrl}/users/${user.id}`, this.editForm).subscribe({
      next: () => { this.saving.set(false); this.closeDialog(); this.loadUsers(); this.showToast('User updated successfully'); },
      error: (err) => { this.saving.set(false); this.formError.set(err?.error?.message ?? 'Failed to update user.'); },
    });
  }

  submitResetPassword() {
    if (this.resetPasswordValue.length < 8) {
      this.formError.set('Password must be at least 8 characters.');
      return;
    }
    this.formError.set('');
    this.saving.set(true);
    const user = this.selectedUser()!;
    this.http.put(`${environment.apiUrl}/users/${user.id}/reset-password`, { password: this.resetPasswordValue }).subscribe({
      next: () => { this.saving.set(false); this.closeDialog(); this.showToast('Password reset successfully'); },
      error: (err) => { this.saving.set(false); this.formError.set(err?.error?.message ?? 'Failed to reset password.'); },
    });
  }

  roleBadge(role: string): string {
    const map: Record<string, string> = {
      MANAGER: 'badge-error',
      RECEPTIONIST: 'badge-info',
      TECHNICIAN: 'badge-warning',
      STOREKEEPER: 'badge-neutral',
      ACCOUNTANT: 'badge-success',
      GATE_SECURITY: 'badge-neutral',
    };
    return map[role] ?? 'badge-neutral';
  }

  showToast(msg: string) {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(''), 3000);
  }
}
