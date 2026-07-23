import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminApiService, Tenant } from '../services/admin-api.service';
import { AdminAuthService, ImpersonationState } from '../services/admin-auth.service';

@Component({
  selector: 'app-tenant-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="space-y-5">
      <!-- Back -->
      <a routerLink="/admin/tenants" class="flex items-center gap-1 text-slate-400 hover:text-white text-sm transition w-fit">
        <span class="material-icons text-base">arrow_back</span>
        Back to tenants
      </a>

      @if (loading()) {
        <div class="bg-slate-800 rounded-xl p-8 flex justify-center">
          <span class="material-icons animate-spin text-indigo-400 text-3xl">refresh</span>
        </div>
      }

      @if (tenant() && !loading()) {
        <!-- Header -->
        <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-6">
          <div class="flex items-start justify-between flex-wrap gap-4">
            <div class="flex items-center gap-4">
              @if (tenant()!.logoUrl) {
                <img [src]="tenant()!.logoUrl" [alt]="tenant()!.name" class="w-16 h-16 rounded-xl object-contain bg-slate-700 p-1" />
              } @else {
                <div class="w-16 h-16 rounded-xl bg-indigo-800 flex items-center justify-center text-white text-2xl font-bold">
                  {{ tenant()!.name[0] }}
                </div>
              }
              <div>
                <h1 class="text-2xl font-bold text-white">{{ tenant()!.name }}</h1>
                @if (tenant()!.workshopName) {
                  <p class="text-slate-400">{{ tenant()!.workshopName }}</p>
                }
                <div class="flex items-center gap-2 mt-1">
                  <span class="px-2 py-0.5 rounded-full text-xs font-semibold"
                        [class.bg-emerald-900/50]="tenant()!.status === 'ACTIVE'"
                        [class.text-emerald-400]="tenant()!.status === 'ACTIVE'"
                        [class.bg-amber-900/50]="tenant()!.status === 'SUSPENDED'"
                        [class.text-amber-400]="tenant()!.status === 'SUSPENDED'"
                        [class.bg-slate-700]="tenant()!.status === 'ARCHIVED'"
                        [class.text-slate-400]="tenant()!.status === 'ARCHIVED'">
                    {{ tenant()!.status }}
                  </span>
                  <span class="text-slate-400 text-xs">{{ tenant()!.plan }} Plan</span>
                </div>
              </div>
            </div>

            <!-- Action buttons -->
            <div class="flex flex-wrap gap-2">
              <a [routerLink]="['/admin/tenants', tenant()!.id, 'edit']"
                 class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium transition">
                <span class="material-icons text-base">edit</span> Edit
              </a>
              @if (tenant()!.status === 'ACTIVE') {
                <button (click)="suspend()"
                        class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-900/50 hover:bg-amber-800/50 text-amber-400 text-xs font-medium transition">
                  <span class="material-icons text-base">pause_circle</span> Suspend
                </button>
                <button (click)="promptImpersonate()"
                        class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-900/50 hover:bg-indigo-800 text-indigo-400 text-xs font-medium transition">
                  <span class="material-icons text-base">support_agent</span> Impersonate
                </button>
              }
              @if (tenant()!.status === 'SUSPENDED') {
                <button (click)="activate()"
                        class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-900/50 hover:bg-emerald-800/50 text-emerald-400 text-xs font-medium transition">
                  <span class="material-icons text-base">play_circle</span> Activate
                </button>
                <button (click)="archive()"
                        class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-900/50 hover:bg-red-800/50 text-red-400 text-xs font-medium transition">
                  <span class="material-icons text-base">archive</span> Archive
                </button>
              }
              <button (click)="resetPassword()"
                      class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs font-medium transition">
                <span class="material-icons text-base">lock_reset</span> Reset Manager Password
              </button>
            </div>
          </div>
        </div>

        <!-- Detail grid -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <!-- Company Info -->
          <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-5">
            <h2 class="text-white font-semibold mb-4 flex items-center gap-2">
              <span class="material-icons text-base text-indigo-400">business</span>
              Company Information
            </h2>
            <dl class="space-y-2.5">
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Email</dt>
                <dd class="text-white">{{ tenant()!.email || '—' }}</dd>
              </div>
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Phone</dt>
                <dd class="text-white">{{ tenant()!.phone || '—' }}</dd>
              </div>
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">TRN</dt>
                <dd class="text-white font-mono text-xs">{{ tenant()!.trn || '—' }}</dd>
              </div>
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Trade Licence</dt>
                <dd class="text-white">{{ tenant()!.tradeLicense || '—' }}</dd>
              </div>
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Country / City</dt>
                <dd class="text-white">{{ tenant()!.country || '—' }} / {{ tenant()!.city || '—' }}</dd>
              </div>
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Timezone</dt>
                <dd class="text-white">{{ tenant()!.timezone }}</dd>
              </div>
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Currency</dt>
                <dd class="text-white">{{ tenant()!.currency }}</dd>
              </div>
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Created</dt>
                <dd class="text-white">{{ tenant()!.createdAt | date:'dd MMM yyyy' }}</dd>
              </div>
            </dl>
          </div>

          <!-- Subscription -->
          <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-5">
            <h2 class="text-white font-semibold mb-4 flex items-center gap-2">
              <span class="material-icons text-base text-indigo-400">card_membership</span>
              Subscription
            </h2>
            <dl class="space-y-2.5">
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Plan</dt>
                <dd>
                  <span class="px-2 py-0.5 rounded bg-indigo-900/50 text-indigo-300 text-xs font-semibold">
                    {{ tenant()!.plan }}
                  </span>
                </dd>
              </div>
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Max Users</dt>
                <dd class="text-white">{{ tenant()!._count?.users ?? 0 }} / {{ tenant()!.maxUsers }}</dd>
              </div>
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Max Branches</dt>
                <dd class="text-white">{{ tenant()!.maxBranches }}</dd>
              </div>
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Storage Limit</dt>
                <dd class="text-white">{{ tenant()!.storageLimitGb }} GB</dd>
              </div>
              <div class="flex justify-between text-sm">
                <dt class="text-slate-400">Expiry Date</dt>
                <dd>
                  @if (tenant()!.expiryDate) {
                    <span [class.text-red-400]="isExpired(tenant()!.expiryDate!)"
                          [class.text-amber-400]="isExpiringSoon(tenant()!.expiryDate!)"
                          [class.text-white]="!isExpired(tenant()!.expiryDate!) && !isExpiringSoon(tenant()!.expiryDate!)">
                      {{ tenant()!.expiryDate | date:'dd MMM yyyy' }}
                    </span>
                  } @else {
                    <span class="text-slate-500">No expiry set</span>
                  }
                </dd>
              </div>
            </dl>
          </div>

          <!-- Stats -->
          <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-5">
            <h2 class="text-white font-semibold mb-4 flex items-center gap-2">
              <span class="material-icons text-base text-indigo-400">bar_chart</span>
              Data Overview
            </h2>
            <div class="grid grid-cols-3 gap-4">
              <div class="text-center">
                <p class="text-2xl font-bold text-white">{{ tenant()!._count?.users ?? 0 }}</p>
                <p class="text-slate-400 text-xs mt-1">Users</p>
              </div>
              <div class="text-center">
                <p class="text-2xl font-bold text-white">{{ tenant()!._count?.vehicles ?? 0 }}</p>
                <p class="text-slate-400 text-xs mt-1">Vehicles</p>
              </div>
              <div class="text-center">
                <p class="text-2xl font-bold text-white">{{ tenant()!._count?.jobOrders ?? 0 }}</p>
                <p class="text-slate-400 text-xs mt-1">Job Orders</p>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Impersonate Modal -->
      @if (showImpersonateModal()) {
        <div class="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div class="bg-slate-800 rounded-2xl border border-slate-700 p-6 w-full max-w-md">
            <div class="flex items-center gap-3 mb-4">
              <div class="w-10 h-10 rounded-xl bg-amber-600/20 flex items-center justify-center">
                <span class="material-icons text-amber-400">support_agent</span>
              </div>
              <div>
                <h3 class="text-white font-semibold">Start Support Mode</h3>
                <p class="text-slate-400 text-xs">Impersonating: {{ tenant()?.name }}</p>
              </div>
            </div>
            <div class="bg-amber-900/20 border border-amber-700/50 rounded-lg p-3 mb-4 text-amber-300 text-xs">
              <strong>Security notice:</strong> This action will be recorded in the platform audit log including your identity, timestamp, and stated reason.
            </div>
            <label class="block text-sm font-medium text-slate-300 mb-1.5">
              Reason for impersonation <span class="text-red-400">*</span>
            </label>
            <textarea
              [(ngModel)]="impersonateReason"
              rows="3"
              placeholder="Describe why you need to access this tenant's data…"
              class="w-full px-3 py-2 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none mb-4"
            ></textarea>
            <div class="flex gap-3">
              <button (click)="showImpersonateModal.set(false)"
                      class="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm transition">
                Cancel
              </button>
              <button (click)="confirmImpersonate()"
                      [disabled]="impersonateReason.length < 10 || actionLoading()"
                      class="flex-1 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-sm font-semibold transition">
                Start Support Mode
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Success message -->
      @if (successMessage()) {
        <div class="fixed bottom-6 right-6 bg-emerald-800 border border-emerald-600 rounded-xl p-4 text-emerald-200 text-sm flex items-center gap-2 shadow-lg z-40">
          <span class="material-icons text-base">check_circle</span>
          {{ successMessage() }}
        </div>
      }
    </div>
  `,
})
export class TenantDetailComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AdminAuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  loading = signal(true);
  actionLoading = signal(false);
  tenant = signal<Tenant | null>(null);
  showImpersonateModal = signal(false);
  impersonateReason = '';
  successMessage = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.api.getTenant(id).subscribe({
      next: (t) => { this.tenant.set(t); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  isExpired(date: string): boolean { return new Date(date) < new Date(); }
  isExpiringSoon(date: string): boolean {
    const d = new Date(date);
    return d >= new Date() && d <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  }

  activate(): void {
    if (!confirm('Activate this tenant?')) return;
    this.api.activateTenant(this.tenant()!.id).subscribe({
      next: (t) => { this.tenant.set(t); this.showSuccess('Tenant activated'); },
    });
  }

  suspend(): void {
    if (!confirm('Suspend this tenant? All active sessions will be terminated immediately.')) return;
    this.api.suspendTenant(this.tenant()!.id).subscribe({
      next: (t) => { this.tenant.set(t); this.showSuccess('Tenant suspended'); },
    });
  }

  archive(): void {
    if (!confirm('Archive this tenant? This action is very difficult to reverse.')) return;
    this.api.archiveTenant(this.tenant()!.id).subscribe({
      next: (t) => { this.tenant.set(t); this.showSuccess('Tenant archived'); },
    });
  }

  resetPassword(): void {
    if (!confirm('Generate a new manager password reset link? The manager will need to use it within 24 hours.')) return;
    this.api.resetManagerPassword(this.tenant()!.id).subscribe({
      next: (res) => {
        const link = res.inviteLink;
        window.prompt('Copy the invite link below (share securely):', link);
        this.showSuccess('Password reset link generated');
      },
    });
  }

  promptImpersonate(): void {
    this.impersonateReason = '';
    this.showImpersonateModal.set(true);
  }

  confirmImpersonate(): void {
    if (this.impersonateReason.length < 10) return;
    this.actionLoading.set(true);
    this.api.impersonateTenant(this.tenant()!.id, this.impersonateReason).subscribe({
      next: (res) => {
        this.actionLoading.set(false);
        this.showImpersonateModal.set(false);
        const session: ImpersonationState = {
          sessionToken: res.sessionToken,
          impersonationToken: res.impersonationToken,
          tenantId: res.tenant.id,
          tenantName: res.tenant.name,
          startedAt: new Date().toISOString(),
          expiresAt: res.expiresAt,
        };
        this.auth.startImpersonation(session);
        this.showSuccess(`Support mode active for "${res.tenant.name}"`);
      },
      error: () => this.actionLoading.set(false),
    });
  }

  private showSuccess(msg: string): void {
    this.successMessage.set(msg);
    setTimeout(() => this.successMessage.set(null), 4000);
  }
}
