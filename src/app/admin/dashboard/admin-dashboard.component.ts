import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminApiService, DashboardStats, SystemHealth } from '../services/admin-api.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="space-y-6">
      <!-- Page header -->
      <div>
        <h1 class="text-2xl font-bold text-white">Platform Dashboard</h1>
        <p class="text-slate-400 text-sm mt-1">Real-time overview of the GMS SaaS platform</p>
      </div>

      <!-- Loading -->
      @if (loading()) {
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          @for (_ of [1,2,3,4,5,6]; track $index) {
            <div class="bg-slate-800 rounded-xl p-5 animate-pulse h-28"></div>
          }
        </div>
      }

      <!-- Stats Grid -->
      @if (stats() && !loading()) {
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <!-- Total Tenants -->
          <div class="bg-slate-800 rounded-xl p-5 border border-slate-700/50">
            <div class="flex items-start justify-between">
              <div>
                <p class="text-slate-400 text-xs font-medium uppercase tracking-wider">Total Tenants</p>
                <p class="text-3xl font-bold text-white mt-1">{{ stats()!.tenants.total }}</p>
              </div>
              <div class="w-10 h-10 rounded-lg bg-indigo-600/20 flex items-center justify-center">
                <span class="material-icons text-indigo-400">business</span>
              </div>
            </div>
            <div class="flex gap-3 mt-3 text-xs">
              <span class="text-emerald-400 font-medium">{{ stats()!.tenants.active }} active</span>
              <span class="text-amber-400">{{ stats()!.tenants.suspended }} suspended</span>
              <span class="text-slate-500">{{ stats()!.tenants.archived }} archived</span>
            </div>
          </div>

          <!-- Active Tenants -->
          <div class="bg-slate-800 rounded-xl p-5 border border-slate-700/50">
            <div class="flex items-start justify-between">
              <div>
                <p class="text-slate-400 text-xs font-medium uppercase tracking-wider">Active Tenants</p>
                <p class="text-3xl font-bold text-emerald-400 mt-1">{{ stats()!.tenants.active }}</p>
              </div>
              <div class="w-10 h-10 rounded-lg bg-emerald-600/20 flex items-center justify-center">
                <span class="material-icons text-emerald-400">check_circle</span>
              </div>
            </div>
            <p class="text-slate-500 text-xs mt-3">
              {{ suspendedPct() }}% suspended
            </p>
          </div>

          <!-- Total Users -->
          <div class="bg-slate-800 rounded-xl p-5 border border-slate-700/50">
            <div class="flex items-start justify-between">
              <div>
                <p class="text-slate-400 text-xs font-medium uppercase tracking-wider">Platform Users</p>
                <p class="text-3xl font-bold text-white mt-1">{{ stats()!.users.total }}</p>
              </div>
              <div class="w-10 h-10 rounded-lg bg-blue-600/20 flex items-center justify-center">
                <span class="material-icons text-blue-400">people</span>
              </div>
            </div>
            <p class="text-slate-500 text-xs mt-3">
              {{ stats()!.users.active }} active accounts
            </p>
          </div>

          <!-- Total Vehicles -->
          <div class="bg-slate-800 rounded-xl p-5 border border-slate-700/50">
            <div class="flex items-start justify-between">
              <div>
                <p class="text-slate-400 text-xs font-medium uppercase tracking-wider">Total Vehicles</p>
                <p class="text-3xl font-bold text-white mt-1">{{ stats()!.vehicles | number }}</p>
              </div>
              <div class="w-10 h-10 rounded-lg bg-purple-600/20 flex items-center justify-center">
                <span class="material-icons text-purple-400">directions_car</span>
              </div>
            </div>
            <p class="text-slate-500 text-xs mt-3">Across all tenants</p>
          </div>

          <!-- Total Job Orders -->
          <div class="bg-slate-800 rounded-xl p-5 border border-slate-700/50">
            <div class="flex items-start justify-between">
              <div>
                <p class="text-slate-400 text-xs font-medium uppercase tracking-wider">Job Orders</p>
                <p class="text-3xl font-bold text-white mt-1">{{ stats()!.jobOrders | number }}</p>
              </div>
              <div class="w-10 h-10 rounded-lg bg-orange-600/20 flex items-center justify-center">
                <span class="material-icons text-orange-400">build</span>
              </div>
            </div>
            <p class="text-slate-500 text-xs mt-3">Lifetime across platform</p>
          </div>

          <!-- License Expiring -->
          <div class="bg-slate-800 rounded-xl p-5 border"
               [class.border-amber-600]="stats()!.licenseExpiringSoon > 0"
               [class.border-slate-700/50]="stats()!.licenseExpiringSoon === 0">
            <div class="flex items-start justify-between">
              <div>
                <p class="text-slate-400 text-xs font-medium uppercase tracking-wider">Expiring (30d)</p>
                <p class="text-3xl font-bold mt-1"
                   [class.text-amber-400]="stats()!.licenseExpiringSoon > 0"
                   [class.text-white]="stats()!.licenseExpiringSoon === 0">
                  {{ stats()!.licenseExpiringSoon }}
                </p>
              </div>
              <div class="w-10 h-10 rounded-lg flex items-center justify-center"
                   [class.bg-amber-600/20]="stats()!.licenseExpiringSoon > 0"
                   [class.bg-slate-700/50]="stats()!.licenseExpiringSoon === 0">
                <span class="material-icons"
                      [class.text-amber-400]="stats()!.licenseExpiringSoon > 0"
                      [class.text-slate-500]="stats()!.licenseExpiringSoon === 0">
                  schedule
                </span>
              </div>
            </div>
            @if (stats()!.licenseExpiringSoon > 0) {
              <a routerLink="/admin/tenants" [queryParams]="{status: 'ACTIVE'}" class="text-amber-400 text-xs mt-3 block hover:underline">
                View expiring tenants →
              </a>
            } @else {
              <p class="text-slate-500 text-xs mt-3">No expiries in next 30 days</p>
            }
          </div>
        </div>
      }

      <!-- System Health (compact) -->
      @if (health()) {
        <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-5">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-white font-semibold">System Health</h2>
            <div class="flex items-center gap-2">
              <div class="w-2 h-2 rounded-full"
                   [class.bg-emerald-400]="health()!.status === 'healthy'"
                   [class.bg-amber-400]="health()!.status === 'degraded'">
              </div>
              <span class="text-sm capitalize"
                    [class.text-emerald-400]="health()!.status === 'healthy'"
                    [class.text-amber-400]="health()!.status === 'degraded'">
                {{ health()!.status }}
              </span>
            </div>
          </div>
          <div class="grid grid-cols-3 gap-4">
            <div class="flex items-center gap-3">
              <span class="material-icons text-xl"
                    [class.text-emerald-400]="health()!.services.postgresql.healthy"
                    [class.text-red-400]="!health()!.services.postgresql.healthy">
                storage
              </span>
              <div>
                <p class="text-white text-sm font-medium">PostgreSQL</p>
                <p class="text-slate-400 text-xs">{{ health()!.services.postgresql.latencyMs }}ms</p>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <span class="material-icons text-xl"
                    [class.text-emerald-400]="health()!.services.redis.healthy"
                    [class.text-red-400]="!health()!.services.redis.healthy">
                memory
              </span>
              <div>
                <p class="text-white text-sm font-medium">Redis</p>
                <p class="text-slate-400 text-xs">{{ health()!.services.redis.latencyMs }}ms</p>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <span class="material-icons text-xl"
                    [class.text-emerald-400]="health()!.services.bullQueue.healthy"
                    [class.text-red-400]="!health()!.services.bullQueue.healthy">
                queue
              </span>
              <div>
                <p class="text-white text-sm font-medium">Bull Queue</p>
                <p class="text-slate-400 text-xs">{{ health()!.services.bullQueue.failedCount }} failed</p>
              </div>
            </div>
          </div>
          <div class="mt-3 text-right">
            <a routerLink="/admin/monitoring" class="text-indigo-400 text-xs hover:underline">Full monitoring →</a>
          </div>
        </div>
      }

      <!-- Quick actions -->
      <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-5">
        <h2 class="text-white font-semibold mb-4">Quick Actions</h2>
        <div class="flex flex-wrap gap-3">
          <a routerLink="/admin/tenants/new"
             class="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition">
            <span class="material-icons text-base">add_business</span>
            New Tenant
          </a>
          <a routerLink="/admin/tenants"
             class="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium transition">
            <span class="material-icons text-base">list</span>
            All Tenants
          </a>
          <a routerLink="/admin/audit"
             class="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium transition">
            <span class="material-icons text-base">receipt_long</span>
            Audit Log
          </a>
          <a routerLink="/admin/users"
             class="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium transition">
            <span class="material-icons text-base">manage_accounts</span>
            Admin Users
          </a>
        </div>
      </div>

      @if (error()) {
        <div class="bg-red-900/30 border border-red-700 rounded-xl p-4 text-red-300 text-sm flex items-center gap-2">
          <span class="material-icons text-base">error_outline</span>
          {{ error() }}
        </div>
      }
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  loading = signal(true);
  stats = signal<DashboardStats | null>(null);
  health = signal<SystemHealth | null>(null);
  error = signal<string | null>(null);

  readonly suspendedPct = () => {
    const s = this.stats();
    if (!s || s.tenants.total === 0) return 0;
    return Math.round((s.tenants.suspended / s.tenants.total) * 100);
  };

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.api.getDashboardStats().subscribe({
      next: (s) => {
        this.stats.set(s);
        this.loadHealth();
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message ?? 'Failed to load dashboard data');
        this.loading.set(false);
      },
    });
  }

  private loadHealth(): void {
    this.api.getSystemHealth().subscribe({
      next: (h) => this.health.set(h),
      error: () => {/* non-critical — monitoring page has full detail */},
    });
  }
}
