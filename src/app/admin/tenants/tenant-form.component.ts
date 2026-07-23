import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { AdminApiService } from '../services/admin-api.service';

@Component({
  selector: 'app-tenant-form',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  template: `
    <div class="max-w-3xl space-y-5">
      <!-- Back -->
      <a routerLink="/admin/tenants" class="flex items-center gap-1 text-slate-400 hover:text-white text-sm transition w-fit">
        <span class="material-icons text-base">arrow_back</span>
        Back to tenants
      </a>

      <h1 class="text-2xl font-bold text-white">{{ isEdit ? 'Edit Tenant' : 'Create New Tenant' }}</h1>

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5" novalidate>

        <!-- Company Section -->
        <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-6 space-y-4">
          <h2 class="text-white font-semibold flex items-center gap-2">
            <span class="material-icons text-base text-indigo-400">business</span>
            Company
          </h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Company Name <span class="text-red-400">*</span></label>
              <input formControlName="name" type="text" class="admin-input" placeholder="Al Rashidi Auto Workshop" />
              @if (fieldError('name')) { <p class="mt-1 text-xs text-red-400">{{ fieldError('name') }}</p> }
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Workshop Name</label>
              <input formControlName="workshopName" type="text" class="admin-input" placeholder="Al Rashidi Service Center" />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">TRN</label>
              <input formControlName="trn" type="text" class="admin-input" placeholder="100234567890003" />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Trade Licence</label>
              <input formControlName="tradeLicense" type="text" class="admin-input" placeholder="CN-2024-12345" />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Country</label>
              <input formControlName="country" type="text" class="admin-input" placeholder="UAE" />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">City</label>
              <input formControlName="city" type="text" class="admin-input" placeholder="Dubai" />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
              <input formControlName="email" type="email" class="admin-input" placeholder="info@workshop.ae" />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Phone</label>
              <input formControlName="phone" type="text" class="admin-input" placeholder="+97142xxxxxx" />
            </div>
          </div>
        </div>

        <!-- Subscription Section -->
        <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-6 space-y-4">
          <h2 class="text-white font-semibold flex items-center gap-2">
            <span class="material-icons text-base text-indigo-400">card_membership</span>
            Subscription
          </h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Plan <span class="text-red-400">*</span></label>
              <select formControlName="plan" class="admin-input">
                <option value="">Select plan</option>
                <option value="STARTER">Starter</option>
                <option value="PROFESSIONAL">Professional</option>
                <option value="ENTERPRISE">Enterprise</option>
                <option value="CUSTOM">Custom</option>
              </select>
              @if (fieldError('plan')) { <p class="mt-1 text-xs text-red-400">{{ fieldError('plan') }}</p> }
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Expiry Date</label>
              <input formControlName="expiryDate" type="date" class="admin-input" />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Max Users <span class="text-red-400">*</span></label>
              <input formControlName="maxUsers" type="number" min="1" class="admin-input" />
              @if (fieldError('maxUsers')) { <p class="mt-1 text-xs text-red-400">{{ fieldError('maxUsers') }}</p> }
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Max Branches <span class="text-red-400">*</span></label>
              <input formControlName="maxBranches" type="number" min="1" class="admin-input" />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Storage Limit (GB) <span class="text-red-400">*</span></label>
              <input formControlName="storageLimitGb" type="number" min="1" class="admin-input" />
            </div>
          </div>
        </div>

        <!-- Tenant Manager (create only) -->
        @if (!isEdit) {
          <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-6 space-y-4" formGroupName="manager">
            <h2 class="text-white font-semibold flex items-center gap-2">
              <span class="material-icons text-base text-indigo-400">manage_accounts</span>
              Tenant Manager
            </h2>
            <div class="bg-blue-900/20 border border-blue-700/50 rounded-lg p-3 text-blue-300 text-xs">
              An invitation email will be sent to the manager's address. They will set their own password via the invite link.
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-slate-300 mb-1.5">First Name <span class="text-red-400">*</span></label>
                <input formControlName="firstName" type="text" class="admin-input" placeholder="Mohammed" />
                @if (managerFieldError('firstName')) { <p class="mt-1 text-xs text-red-400">{{ managerFieldError('firstName') }}</p> }
              </div>
              <div>
                <label class="block text-sm font-medium text-slate-300 mb-1.5">Last Name <span class="text-red-400">*</span></label>
                <input formControlName="lastName" type="text" class="admin-input" placeholder="Al Rashidi" />
                @if (managerFieldError('lastName')) { <p class="mt-1 text-xs text-red-400">{{ managerFieldError('lastName') }}</p> }
              </div>
              <div>
                <label class="block text-sm font-medium text-slate-300 mb-1.5">Email <span class="text-red-400">*</span></label>
                <input formControlName="email" type="email" class="admin-input" placeholder="manager@workshop.ae" />
                @if (managerFieldError('email')) { <p class="mt-1 text-xs text-red-400">{{ managerFieldError('email') }}</p> }
              </div>
              <div>
                <label class="block text-sm font-medium text-slate-300 mb-1.5">Mobile <span class="text-red-400">*</span></label>
                <input formControlName="mobile" type="text" class="admin-input" placeholder="+97150xxxxxxx" />
                @if (managerFieldError('mobile')) { <p class="mt-1 text-xs text-red-400">{{ managerFieldError('mobile') }}</p> }
              </div>
            </div>
          </div>
        }

        @if (serverError()) {
          <div class="bg-red-900/30 border border-red-700 rounded-xl p-4 text-red-300 text-sm flex items-center gap-2">
            <span class="material-icons text-base">error_outline</span>
            {{ serverError() }}
          </div>
        }

        <!-- Actions -->
        <div class="flex gap-3">
          <a routerLink="/admin/tenants"
             class="px-5 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm transition">
            Cancel
          </a>
          <button type="submit" [disabled]="loading()"
                  class="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold transition flex items-center gap-2">
            @if (loading()) {
              <span class="material-icons animate-spin text-base">refresh</span>
            }
            {{ isEdit ? 'Save Changes' : 'Create Tenant' }}
          </button>
        </div>
      </form>
    </div>

    <style>
      .admin-input {
        width: 100%;
        padding: 0.625rem 0.875rem;
        border-radius: 0.5rem;
        background-color: rgb(51 65 85);
        border: 1px solid rgb(71 85 105);
        color: white;
        font-size: 0.875rem;
      }
      .admin-input:focus { outline: none; ring: 2px; ring-color: rgb(99 102 241); }
      select.admin-input option { background-color: rgb(30 41 59); }
    </style>
  `,
})
export class TenantFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AdminApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  isEdit = false;
  tenantId: string | null = null;
  loading = signal(false);
  serverError = signal<string | null>(null);

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    workshopName: [''],
    trn: [''],
    tradeLicense: [''],
    country: [''],
    city: [''],
    email: ['', [Validators.email]],
    phone: [''],
    plan: ['', Validators.required],
    maxUsers: [10, [Validators.required, Validators.min(1)]],
    maxBranches: [1, [Validators.required, Validators.min(1)]],
    storageLimitGb: [5, [Validators.required, Validators.min(1)]],
    expiryDate: [''],
    manager: this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      mobile: ['', Validators.required],
    }),
  });

  ngOnInit(): void {
    this.tenantId = this.route.snapshot.paramMap.get('id');
    this.isEdit = !!this.tenantId;

    if (this.isEdit) {
      // Remove manager validators for edit mode
      const mgr = this.form.get('manager');
      Object.keys((mgr as any).controls).forEach((key) => mgr?.get(key)?.clearValidators());
      mgr?.updateValueAndValidity();

      this.api.getTenant(this.tenantId!).subscribe({
        next: (t) => {
          this.form.patchValue({
            name: t.name,
            workshopName: t.workshopName ?? '',
            trn: t.trn ?? '',
            tradeLicense: t.tradeLicense ?? '',
            country: t.country ?? '',
            city: t.city ?? '',
            email: t.email ?? '',
            phone: t.phone ?? '',
            plan: t.plan,
            maxUsers: t.maxUsers,
            maxBranches: t.maxBranches,
            storageLimitGb: t.storageLimitGb,
            expiryDate: t.expiryDate ? t.expiryDate.substring(0, 10) : '',
          });
        },
      });
    }
  }

  fieldError(field: string): string | null {
    const ctrl = this.form.get(field);
    if (!ctrl?.touched) return null;
    if (ctrl.hasError('required')) return 'This field is required';
    if (ctrl.hasError('minlength')) return `Minimum ${ctrl.errors?.['minlength']?.requiredLength} characters`;
    if (ctrl.hasError('email')) return 'Enter a valid email';
    if (ctrl.hasError('min')) return 'Must be at least 1';
    return null;
  }

  managerFieldError(field: string): string | null {
    const ctrl = this.form.get(`manager.${field}`);
    if (!ctrl?.touched) return null;
    if (ctrl.hasError('required')) return 'This field is required';
    if (ctrl.hasError('minlength')) return `Minimum ${ctrl.errors?.['minlength']?.requiredLength} characters`;
    if (ctrl.hasError('email')) return 'Enter a valid email';
    return null;
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading()) return;

    this.loading.set(true);
    this.serverError.set(null);

    const val = this.form.getRawValue();
    const payload: Record<string, unknown> = {
      name: val.name,
      workshopName: val.workshopName || undefined,
      trn: val.trn || undefined,
      tradeLicense: val.tradeLicense || undefined,
      country: val.country || undefined,
      city: val.city || undefined,
      email: val.email || undefined,
      phone: val.phone || undefined,
      plan: val.plan,
      maxUsers: val.maxUsers,
      maxBranches: val.maxBranches,
      storageLimitGb: val.storageLimitGb,
      expiryDate: val.expiryDate || undefined,
    };

    if (!this.isEdit) {
      payload['manager'] = val.manager;
    }

    const call: Observable<any> = this.isEdit
      ? this.api.updateTenant(this.tenantId!, payload)
      : this.api.createTenant(payload);

    call.subscribe({
      next: (result: any) => {
        const id = this.isEdit ? this.tenantId! : result.tenant?.id ?? result.id;
        if (!this.isEdit && result.inviteLink) {
          window.prompt(
            'Tenant created! Copy the manager invite link (share securely):',
            result.inviteLink,
          );
        }
        this.router.navigate(['/admin/tenants', id]);
      },
      error: (err) => {
        this.loading.set(false);
        this.serverError.set(err?.error?.message ?? 'An error occurred. Please try again.');
      },
    });
  }
}
