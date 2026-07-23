import { Component, signal, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminApiService, SystemHealth } from '../services/admin-api.service';

@Component({
  selector: 'app-system-monitoring',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-5">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-white">System Monitoring</h1>
          <p class="text-slate-400 text-sm">Real-time infrastructure health — refreshes every 30 seconds</p>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-slate-400 text-xs">Last checked: {{ lastChecked() | date:'HH:mm:ss' }}</span>
          <button (click)="refresh()" class="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm transition">
            <span class="material-icons text-base" [class.animate-spin]="loading()">refresh</span>
            Refresh
          </button>
        </div>
      </div>

      @if (loading() && !health()) {
        <div class="bg-slate-800 rounded-xl p-8 flex justify-center">
          <span class="material-icons animate-spin text-indigo-400 text-3xl">refresh</span>
        </div>
      }

      @if (health()) {
        <!-- Overall status -->
        <div class="bg-slate-800 rounded-xl border p-6"
             [class.border-emerald-700/50]="health()!.status === 'healthy'"
             [class.border-amber-700/50]="health()!.status === 'degraded'">
          <div class="flex items-center gap-4">
            <div class="w-14 h-14 rounded-2xl flex items-center justify-center"
                 [class.bg-emerald-600/20]="health()!.status === 'healthy'"
                 [class.bg-amber-600/20]="health()!.status === 'degraded'">
              <span class="material-icons text-3xl"
                    [class.text-emerald-400]="health()!.status === 'healthy'"
                    [class.text-amber-400]="health()!.status === 'degraded'">
                {{ health()!.status === 'healthy' ? 'check_circle' : 'warning' }}
              </span>
            </div>
            <div>
              <p class="text-white text-xl font-bold capitalize">System {{ health()!.status }}</p>
              <p class="text-slate-400 text-sm">{{ health()!.timestamp | date:'dd MMM yyyy HH:mm:ss' }}</p>
            </div>
          </div>
        </div>

        <!-- Service cards -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <!-- PostgreSQL -->
          <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-5">
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2">
                <span class="material-icons text-slate-400">storage</span>
                <h3 class="text-white font-semibold">PostgreSQL</h3>
              </div>
              <span class="flex items-center gap-1 text-xs font-semibold"
                    [class.text-emerald-400]="health()!.services.postgresql.healthy"
                    [class.text-red-400]="!health()!.services.postgresql.healthy">
                <span class="w-2 h-2 rounded-full"
                      [class.bg-emerald-400]="health()!.services.postgresql.healthy"
                      [class.bg-red-400]="!health()!.services.postgresql.healthy"></span>
                {{ health()!.services.postgresql.healthy ? 'Online' : 'Offline' }}
              </span>
            </div>
            <dl class="space-y-2 text-sm">
              <div class="flex justify-between">
                <dt class="text-slate-400">Latency</dt>
                <dd class="text-white font-mono">{{ health()!.services.postgresql.latencyMs }}ms</dd>
              </div>
              @if (health()!.services.postgresql.error) {
                <div class="mt-2 p-2 rounded bg-red-900/30 text-red-300 text-xs font-mono">
                  {{ health()!.services.postgresql.error }}
                </div>
              }
            </dl>
          </div>

          <!-- Redis -->
          <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-5">
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2">
                <span class="material-icons text-slate-400">memory</span>
                <h3 class="text-white font-semibold">Redis</h3>
              </div>
              <span class="flex items-center gap-1 text-xs font-semibold"
                    [class.text-emerald-400]="health()!.services.redis.healthy"
                    [class.text-red-400]="!health()!.services.redis.healthy">
                <span class="w-2 h-2 rounded-full"
                      [class.bg-emerald-400]="health()!.services.redis.healthy"
                      [class.bg-red-400]="!health()!.services.redis.healthy"></span>
                {{ health()!.services.redis.healthy ? 'Online' : 'Offline' }}
              </span>
            </div>
            <dl class="space-y-2 text-sm">
              <div class="flex justify-between">
                <dt class="text-slate-400">Latency</dt>
                <dd class="text-white font-mono">{{ health()!.services.redis.latencyMs }}ms</dd>
              </div>
              @if (health()!.services.redis.error) {
                <div class="mt-2 p-2 rounded bg-red-900/30 text-red-300 text-xs font-mono">
                  {{ health()!.services.redis.error }}
                </div>
              }
            </dl>
          </div>

          <!-- Bull Queue -->
          <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-5">
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2">
                <span class="material-icons text-slate-400">queue</span>
                <h3 class="text-white font-semibold">Bull Queue</h3>
              </div>
              <span class="flex items-center gap-1 text-xs font-semibold"
                    [class.text-emerald-400]="health()!.services.bullQueue.healthy"
                    [class.text-red-400]="!health()!.services.bullQueue.healthy">
                <span class="w-2 h-2 rounded-full"
                      [class.bg-emerald-400]="health()!.services.bullQueue.healthy"
                      [class.bg-red-400]="!health()!.services.bullQueue.healthy"></span>
                {{ health()!.services.bullQueue.healthy ? 'Online' : 'Offline' }}
              </span>
            </div>
            <dl class="space-y-2 text-sm">
              <div class="flex justify-between">
                <dt class="text-slate-400">Active Jobs</dt>
                <dd class="text-white">{{ health()!.services.bullQueue.activeCount }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-slate-400">Failed Jobs</dt>
                <dd [class.text-red-400]="health()!.services.bullQueue.failedCount > 0"
                    [class.text-white]="health()!.services.bullQueue.failedCount === 0">
                  {{ health()!.services.bullQueue.failedCount }}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <!-- Queue Details -->
        @if (queueStats()) {
          <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-5">
            <h2 class="text-white font-semibold mb-4">Queue Statistics — {{ queueStats()!.queue }}</h2>
            <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
              @for (item of queueStatItems(); track item.label) {
                <div class="text-center bg-slate-700/50 rounded-lg p-3">
                  <p class="text-xl font-bold" [class]="item.color">{{ item.value }}</p>
                  <p class="text-slate-400 text-xs mt-1">{{ item.label }}</p>
                </div>
              }
            </div>

            @if (queueStats()!.recentFailures.length > 0) {
              <div>
                <h3 class="text-slate-300 text-sm font-medium mb-2">Recent Failures</h3>
                <div class="space-y-2 max-h-48 overflow-y-auto">
                  @for (f of queueStats()!.recentFailures; track f.id) {
                    <div class="bg-red-900/20 border border-red-800/50 rounded-lg px-3 py-2 text-xs">
                      <div class="flex justify-between">
                        <span class="text-red-300 font-medium">{{ f.name }}</span>
                        <span class="text-slate-500">{{ f.attemptsMade }} attempts</span>
                      </div>
                      <p class="text-red-400 mt-0.5 truncate">{{ f.reason }}</p>
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        }
      }
    </div>
  `,
})
export class SystemMonitoringComponent implements OnInit, OnDestroy {
  private readonly api = inject(AdminApiService);
  private refreshTimer: ReturnType<typeof setInterval> | null = null;

  loading = signal(true);
  health = signal<SystemHealth | null>(null);
  queueStats = signal<any>(null);
  lastChecked = signal<Date>(new Date());

  readonly queueStatItems = () => {
    const s = this.queueStats();
    if (!s) return [];
    return [
      { label: 'Waiting', value: s.counts.waiting, color: 'text-blue-400' },
      { label: 'Active', value: s.counts.active, color: 'text-indigo-400' },
      { label: 'Completed', value: s.counts.completed, color: 'text-emerald-400' },
      { label: 'Failed', value: s.counts.failed, color: s.counts.failed > 0 ? 'text-red-400' : 'text-white' },
      { label: 'Delayed', value: s.counts.delayed, color: 'text-amber-400' },
    ];
  };

  ngOnInit(): void {
    this.refresh();
    this.refreshTimer = setInterval(() => this.refresh(), 30_000);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
  }

  refresh(): void {
    this.loading.set(true);
    this.api.getSystemHealth().subscribe({
      next: (h) => {
        this.health.set(h);
        this.lastChecked.set(new Date());
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    this.api.getQueueStats().subscribe({
      next: (q) => this.queueStats.set(q),
      error: () => {},
    });
  }
}
