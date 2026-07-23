import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { AdminApiService, Tenant, PaginatedResponse } from '../services/admin-api.service';

@Component({
  selector: 'app-tenant-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="space-y-5">
      <!-- Header -->
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 class="text-2xl font-bold text-white">Tenant Management</h1>
          <p class="text-slate-400 text-sm">{{ result()?.meta?.total ?? 0 }} tenants on the platform</p>
        </div>
        <a routerLink="/admin/tenants/new"
           class="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition">
          <span class="material-icons text-base">add</span>
          New Tenant
        </a>
      </div>

      <!-- Filters -->
      <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-4 flex flex-wrap gap-3 items-center">
        <div class="relative flex-1 min-w-[200px]">
          <span class="material-icons absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">search</span>
          <input
            type="text"
            [(ngModel)]="searchTerm"
            (ngModelChange)="onSearch()"
            placeholder="Search by name, email, city…"
            class="w-full pl-10 pr-4 py-2 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <!-- Status filter -->
        <div class="flex gap-2 flex-wrap">
          @for (s of statusOptions; track s.value) {
            <button
              (click)="setStatus(s.value)"
              class="px-3 py-1.5 rounded-lg text-xs font-semibold transition"
              [class.bg-indigo-600]="selectedStatus === s.value"
              [class.text-white]="selectedStatus === s.value"
              [class.bg-slate-700]="selectedStatus !== s.value"
              [class.text-slate-300]="selectedStatus !== s.value"
              [class.hover:bg-slate-600]="selectedStatus !== s.value"
            >
              {{ s.label }}
            </button>
          }
        </div>
      </div>

      <!-- Table -->
      <div class="bg-slate-800 rounded-xl border border-slate-700/50 overflow-hidden">
        @if (loading()) {
          <div class="p-8 flex justify-center">
            <span class="material-icons animate-spin text-indigo-400 text-3xl">refresh</span>
          </div>
        } @else if (result()?.data?.length === 0) {
          <div class="p-12 text-center">
            <span class="material-icons text-slate-600 text-5xl">business_center</span>
            <p class="text-slate-400 mt-2">No tenants found</p>
          </div>
        } @else {
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-slate-700/50">
                <th class="px-4 py-3 text-left text-slate-400 font-medium">Tenant</th>
                <th class="px-4 py-3 text-left text-slate-400 font-medium hidden md:table-cell">Plan</th>
                <th class="px-4 py-3 text-left text-slate-400 font-medium">Status</th>
                <th class="px-4 py-3 text-left text-slate-400 font-medium hidden lg:table-cell">Users</th>
                <th class="px-4 py-3 text-left text-slate-400 font-medium hidden lg:table-cell">Expiry</th>
                <th class="px-4 py-3 text-left text-slate-400 font-medium hidden xl:table-cell">Created</th>
                <th class="px-4 py-3 text-right text-slate-400 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (tenant of result()!.data; track tenant.id) {
                <tr class="border-b border-slate-700/30 hover:bg-slate-700/30 transition">
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-3">
                      @if (tenant.logoUrl) {
                        <img [src]="tenant.logoUrl" [alt]="tenant.name" class="w-8 h-8 rounded-lg object-contain bg-slate-700" />
                      } @else {
                        <div class="w-8 h-8 rounded-lg bg-indigo-800 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {{ tenant.name[0] }}
                        </div>
                      }
                      <div>
                        <p class="text-white font-medium">{{ tenant.name }}</p>
                        <p class="text-slate-400 text-xs">{{ tenant.city }}, {{ tenant.country }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="px-4 py-3 hidden md:table-cell">
                    <span class="px-2 py-0.5 rounded text-xs font-semibold bg-slate-700 text-slate-300">
                      {{ tenant.plan }}
                    </span>
                  </td>
                  <td class="px-4 py-3">
                    <span class="px-2 py-0.5 rounded-full text-xs font-semibold"
                          [class.bg-emerald-900/50]="tenant.status === 'ACTIVE'"
                          [class.text-emerald-400]="tenant.status === 'ACTIVE'"
                          [class.bg-amber-900/50]="tenant.status === 'SUSPENDED'"
                          [class.text-amber-400]="tenant.status === 'SUSPENDED'"
                          [class.bg-slate-700]="tenant.status === 'ARCHIVED'"
                          [class.text-slate-400]="tenant.status === 'ARCHIVED'">
                      {{ tenant.status }}
                    </span>
                  </td>
                  <td class="px-4 py-3 hidden lg:table-cell text-slate-300">
                    {{ tenant._count?.users ?? '—' }} / {{ tenant.maxUsers }}
                  </td>
                  <td class="px-4 py-3 hidden lg:table-cell">
                    @if (tenant.expiryDate) {
                      <span [class.text-red-400]="isExpired(tenant.expiryDate)"
                            [class.text-amber-400]="isExpiringSoon(tenant.expiryDate)"
                            [class.text-slate-300]="!isExpired(tenant.expiryDate) && !isExpiringSoon(tenant.expiryDate)">
                        {{ tenant.expiryDate | date:'dd MMM yyyy' }}
                      </span>
                    } @else {
                      <span class="text-slate-500">—</span>
                    }
                  </td>
                  <td class="px-4 py-3 hidden xl:table-cell text-slate-400 text-xs">
                    {{ tenant.createdAt | date:'dd MMM yyyy' }}
                  </td>
                  <td class="px-4 py-3 text-right">
                    <a [routerLink]="['/admin/tenants', tenant.id]"
                       class="text-indigo-400 hover:text-indigo-300 text-xs font-medium transition">
                      View →
                    </a>
                  </td>
                </tr>
              }
            </tbody>
          </table>

          <!-- Pagination -->
          @if (result()!.meta.totalPages > 1) {
            <div class="px-4 py-3 border-t border-slate-700/50 flex items-center justify-between">
              <p class="text-slate-400 text-xs">
                Page {{ currentPage }} of {{ result()!.meta.totalPages }} · {{ result()!.meta.total }} total
              </p>
              <div class="flex gap-2">
                <button (click)="prevPage()" [disabled]="currentPage === 1"
                        class="px-3 py-1.5 rounded bg-slate-700 text-white text-xs disabled:opacity-40 hover:bg-slate-600 transition">
                  Previous
                </button>
                <button (click)="nextPage()" [disabled]="currentPage >= result()!.meta.totalPages"
                        class="px-3 py-1.5 rounded bg-slate-700 text-white text-xs disabled:opacity-40 hover:bg-slate-600 transition">
                  Next
                </button>
              </div>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class TenantListComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly route = inject(ActivatedRoute);

  loading = signal(true);
  result = signal<PaginatedResponse<Tenant> | null>(null);
  searchTerm = '';
  selectedStatus = '';
  currentPage = 1;
  private searchDebounce: ReturnType<typeof setTimeout> | null = null;

  readonly statusOptions = [
    { label: 'All', value: '' },
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Suspended', value: 'SUSPENDED' },
    { label: 'Archived', value: 'ARCHIVED' },
  ];

  ngOnInit(): void {
    const status = this.route.snapshot.queryParamMap.get('status') ?? '';
    this.selectedStatus = status;
    this.load();
  }

  onSearch(): void {
    if (this.searchDebounce) clearTimeout(this.searchDebounce);
    this.searchDebounce = setTimeout(() => {
      this.currentPage = 1;
      this.load();
    }, 300);
  }

  setStatus(status: string): void {
    this.selectedStatus = status;
    this.currentPage = 1;
    this.load();
  }

  prevPage(): void { this.currentPage--; this.load(); }
  nextPage(): void { this.currentPage++; this.load(); }

  isExpired(date: string): boolean { return new Date(date) < new Date(); }
  isExpiringSoon(date: string): boolean {
    const d = new Date(date);
    const soon = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    return d >= new Date() && d <= soon;
  }

  private load(): void {
    this.loading.set(true);
    this.api.getTenants({
      page: this.currentPage,
      limit: 20,
      search: this.searchTerm || undefined,
      status: this.selectedStatus || undefined,
    }).subscribe({
      next: (r) => { this.result.set(r); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
