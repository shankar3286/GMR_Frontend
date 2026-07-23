import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminApiService, PlatformAuditLog, PaginatedResponse } from '../services/admin-api.service';

@Component({
  selector: 'app-platform-audit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-5">
      <div>
        <h1 class="text-2xl font-bold text-white">Platform Audit Log</h1>
        <p class="text-slate-400 text-sm">Immutable record of all platform administration actions</p>
      </div>

      <!-- Filters -->
      <div class="bg-slate-800 rounded-xl border border-slate-700/50 p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label class="block text-xs text-slate-400 mb-1">Action Type</label>
          <select [(ngModel)]="selectedAction" (ngModelChange)="load()" class="audit-input">
            <option value="">All actions</option>
            @for (a of actionTypes(); track a) {
              <option [value]="a">{{ a }}</option>
            }
          </select>
        </div>
        <div>
          <label class="block text-xs text-slate-400 mb-1">From</label>
          <input type="date" [(ngModel)]="fromDate" (ngModelChange)="load()" class="audit-input" />
        </div>
        <div>
          <label class="block text-xs text-slate-400 mb-1">To</label>
          <input type="date" [(ngModel)]="toDate" (ngModelChange)="load()" class="audit-input" />
        </div>
        <button (click)="clearFilters()" class="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs transition">
          Clear
        </button>
      </div>

      <!-- Log table -->
      <div class="bg-slate-800 rounded-xl border border-slate-700/50 overflow-hidden">
        @if (loading()) {
          <div class="p-8 flex justify-center">
            <span class="material-icons animate-spin text-indigo-400 text-3xl">refresh</span>
          </div>
        } @else if (result()?.data?.length === 0) {
          <div class="p-12 text-center">
            <span class="material-icons text-slate-600 text-5xl">receipt_long</span>
            <p class="text-slate-400 mt-2">No audit entries match your filters</p>
          </div>
        } @else {
          <div class="divide-y divide-slate-700/30">
            @for (log of result()!.data; track log.id) {
              <div class="px-5 py-4 hover:bg-slate-700/20 transition">
                <div class="flex items-start justify-between gap-4">
                  <div class="flex items-start gap-3 min-w-0">
                    <span class="material-icons text-base mt-0.5 flex-shrink-0"
                          [class.text-indigo-400]="isInfoAction(log.action)"
                          [class.text-amber-400]="isWarnAction(log.action)"
                          [class.text-red-400]="isDangerAction(log.action)"
                          [class.text-emerald-400]="isSuccessAction(log.action)">
                      {{ actionIcon(log.action) }}
                    </span>
                    <div class="min-w-0">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="px-2 py-0.5 rounded text-xs font-mono font-semibold bg-slate-700 text-slate-200">
                          {{ log.action }}
                        </span>
                        <span class="text-slate-300 text-sm truncate">{{ log.description }}</span>
                      </div>
                      <p class="text-slate-500 text-xs mt-1">
                        By <span class="text-slate-300">{{ log.admin.firstName }} {{ log.admin.lastName }}</span>
                        ({{ log.admin.email }})
                        @if (log.ipAddress) { · from {{ log.ipAddress }} }
                      </p>
                    </div>
                  </div>
                  <p class="text-slate-400 text-xs flex-shrink-0">
                    {{ log.timestamp | date:'dd MMM yyyy HH:mm:ss' }}
                  </p>
                </div>
              </div>
            }
          </div>

          <!-- Pagination -->
          @if (result()!.meta.totalPages > 1) {
            <div class="px-5 py-3 border-t border-slate-700/50 flex items-center justify-between">
              <p class="text-slate-400 text-xs">
                {{ result()!.meta.total }} entries · Page {{ currentPage }} of {{ result()!.meta.totalPages }}
              </p>
              <div class="flex gap-2">
                <button (click)="prevPage()" [disabled]="currentPage === 1"
                        class="px-3 py-1.5 rounded bg-slate-700 text-white text-xs disabled:opacity-40">Previous</button>
                <button (click)="nextPage()" [disabled]="currentPage >= result()!.meta.totalPages"
                        class="px-3 py-1.5 rounded bg-slate-700 text-white text-xs disabled:opacity-40">Next</button>
              </div>
            </div>
          }
        }
      </div>
    </div>
    <style>
      .audit-input { padding: 0.5rem 0.75rem; border-radius: 0.5rem; background: rgb(51 65 85); border: 1px solid rgb(71 85 105); color: white; font-size: 0.75rem; }
    </style>
  `,
})
export class PlatformAuditComponent implements OnInit {
  private readonly api = inject(AdminApiService);

  loading = signal(true);
  result = signal<PaginatedResponse<PlatformAuditLog> | null>(null);
  actionTypes = signal<string[]>([]);
  selectedAction = '';
  fromDate = '';
  toDate = '';
  currentPage = 1;

  ngOnInit(): void {
    this.api.getAuditActionTypes().subscribe({ next: (t) => this.actionTypes.set(t) });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.getAuditLogs({
      page: this.currentPage,
      action: this.selectedAction || undefined,
      from: this.fromDate || undefined,
      to: this.toDate || undefined,
    }).subscribe({
      next: (r) => { this.result.set(r); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  clearFilters(): void {
    this.selectedAction = '';
    this.fromDate = '';
    this.toDate = '';
    this.currentPage = 1;
    this.load();
  }

  prevPage(): void { this.currentPage--; this.load(); }
  nextPage(): void { this.currentPage++; this.load(); }

  isInfoAction(a: string) { return a.includes('VIEWED') || a.includes('LOGIN'); }
  isWarnAction(a: string) { return a.includes('SUSPEND') || a.includes('PASSWORD') || a.includes('IMPERSONAT'); }
  isDangerAction(a: string) { return a.includes('ARCHIVE') || a.includes('DELETE'); }
  isSuccessAction(a: string) { return a.includes('CREATED') || a.includes('ACTIVATED') || a.includes('UPDATED'); }

  actionIcon(a: string): string {
    if (a.includes('IMPERSONAT')) return 'support_agent';
    if (a.includes('SUSPEND')) return 'pause_circle';
    if (a.includes('ARCHIVE')) return 'archive';
    if (a.includes('ACTIVATE')) return 'play_circle';
    if (a.includes('CREATED')) return 'add_circle';
    if (a.includes('PASSWORD')) return 'lock_reset';
    if (a.includes('UPDATED')) return 'edit';
    return 'receipt_long';
  }
}
