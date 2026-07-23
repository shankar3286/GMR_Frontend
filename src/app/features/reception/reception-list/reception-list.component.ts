import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { GridModule, PageService, SortService, FilterService, ToolbarService } from '@syncfusion/ej2-angular-grids';
import { environment } from '../../../../environments/environment';

interface Reception {
  id: string;
  status: string;
  mileageAtReception: number;
  complaintsNotes: string;
  estimatedCompletion: string | null;
  createdAt: string;
  vehicle: { plateNumber: string; make: string; model: string; year: number; color: string };
  customer: { name: string; phone: string };
}

interface ApiResponse {
  data: Reception[];
  total: number;
  page: number;
  limit: number;
}

@Component({
  selector: 'app-reception-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="section-title">Vehicle Receptions</h1>
          <p class="section-subtitle">Manage incoming vehicle check-ins</p>
        </div>
        <a routerLink="/reception/new" class="btn-primary flex items-center gap-2">
          <span class="material-icons-round text-lg">add</span>
          New Reception
        </a>
      </div>

      <!-- Filters -->
      <div class="card p-4 mb-4">
        <div class="flex flex-wrap gap-4 items-end">
          <div class="flex-1 min-w-[200px]">
            <label class="form-label">Search</label>
            <div class="relative">
              <span class="material-icons-round absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-lg">search</span>
              <input
                type="text"
                class="form-input pl-10"
                placeholder="Search plate, customer..."
                [(ngModel)]="searchQuery"
                (ngModelChange)="onSearchChange()"
              />
            </div>
          </div>
          <div class="min-w-[180px]">
            <label class="form-label">Status</label>
            <select class="form-input" [(ngModel)]="statusFilter" (ngModelChange)="loadReceptions()">
              <option value="">All Statuses</option>
              @for (s of statusOptions; track s) {
                <option [value]="s">{{ s }}</option>
              }
            </select>
          </div>
          <div>
            <button class="btn-outline flex items-center gap-2" (click)="clearFilters()">
              <span class="material-icons-round text-lg">clear</span>
              Clear
            </button>
          </div>
        </div>
      </div>

      <!-- Loading Skeleton -->
      @if (loading()) {
        <div class="card p-4 divide-y divide-neutral-100">
          @for (row of [1,2,3]; track row) {
            <div class="flex gap-4 py-4">
              <div class="skeleton h-5 w-24 rounded"></div>
              <div class="skeleton h-5 w-40 rounded"></div>
              <div class="skeleton h-5 w-32 rounded"></div>
              <div class="skeleton h-5 w-20 rounded"></div>
              <div class="skeleton h-5 w-16 rounded"></div>
              <div class="skeleton h-5 w-28 rounded"></div>
            </div>
          }
        </div>
      }

      <!-- Empty State -->
      @if (!loading() && receptions().length === 0) {
        <div class="card p-16 flex flex-col items-center justify-center gap-4 text-center">
          <span class="material-icons-round text-6xl text-neutral-300">directions_car</span>
          <h3 class="text-lg font-semibold text-neutral-600">No vehicle receptions found</h3>
          <p class="text-neutral-400 max-w-sm">
            @if (searchQuery || statusFilter) {
              Try adjusting your search or filter criteria.
            } @else {
              No receptions have been recorded yet. Start by creating a new one.
            }
          </p>
          @if (!searchQuery && !statusFilter) {
            <a routerLink="/reception/new" class="btn-primary mt-2">Create First Reception</a>
          }
        </div>
      }

      <!-- Grid -->
      @if (!loading() && receptions().length > 0) {
        <div class="card overflow-hidden">
          <ejs-grid
            [dataSource]="receptions()"
            [allowPaging]="true"
            [pageSettings]="{ pageSize: 20 }"
            [allowSorting]="true"
            (rowSelected)="onRowSelected($event)"
          >
            <e-columns>
              <e-column field="vehicle.plateNumber" headerText="Plate Number" width="140">
                <ng-template #template let-data>
                  <span class="font-mono font-semibold text-primary-800">{{ data.vehicle?.plateNumber }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Vehicle" width="200">
                <ng-template #template let-data>
                  <div class="flex flex-col leading-tight">
                    <span class="font-medium">{{ data.vehicle?.make }} {{ data.vehicle?.model }}</span>
                    <span class="text-sm text-neutral-400">{{ data.vehicle?.year }} &middot; {{ data.vehicle?.color }}</span>
                  </div>
                </ng-template>
              </e-column>

              <e-column headerText="Customer" width="180">
                <ng-template #template let-data>
                  <div class="flex flex-col leading-tight">
                    <span class="font-medium">{{ data.customer?.name }}</span>
                    <span class="text-sm text-neutral-400">{{ data.customer?.phone }}</span>
                  </div>
                </ng-template>
              </e-column>

              <e-column headerText="Status" width="150">
                <ng-template #template let-data>
                  <span [class]="getStatusBadge(data.status)">{{ data.status }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Mileage" width="120">
                <ng-template #template let-data>
                  <span>{{ data.mileageAtReception | number }} km</span>
                </ng-template>
              </e-column>

              <e-column headerText="Date" width="140">
                <ng-template #template let-data>
                  <span>{{ formatDate(data.createdAt) }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Actions" width="120">
                <ng-template #template let-data>
                  <button
                    class="btn-outline text-sm px-3 py-1"
                    (click)="viewDetail(data); $event.stopPropagation()"
                  >
                    View
                  </button>
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        </div>
      }
    </div>
  `,
})
export class ReceptionListComponent implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  receptions = signal<Reception[]>([]);
  loading = signal(false);
  searchQuery = '';
  statusFilter = '';

  private searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  readonly statusOptions = [
    'PENDING',
    'INSPECTING',
    'QUOTED',
    'APPROVED',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
  ];

  ngOnInit(): void {
    this.loadReceptions();
  }

  ngOnDestroy(): void {
    if (this.searchDebounceTimer !== null) {
      clearTimeout(this.searchDebounceTimer);
    }
  }

  loadReceptions(): void {
    this.loading.set(true);

    const params = new URLSearchParams({ page: '1', limit: '20' });
    if (this.searchQuery.trim()) {
      params.set('search', this.searchQuery.trim());
    }
    if (this.statusFilter) {
      params.set('status', this.statusFilter);
    }

    this.http
      .get<ApiResponse>(`${environment.apiUrl}/reception?${params.toString()}`)
      .subscribe({
        next: (response) => {
          this.receptions.set(response?.data ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.receptions.set([]);
          this.loading.set(false);
        },
      });
  }

  onSearchChange(): void {
    if (this.searchDebounceTimer !== null) {
      clearTimeout(this.searchDebounceTimer);
    }
    this.searchDebounceTimer = setTimeout(() => {
      this.loadReceptions();
    }, 400);
  }

  clearFilters(): void {
    this.searchQuery = '';
    this.statusFilter = '';
    this.loadReceptions();
  }

  onRowSelected(event: any): void {
    const row = event.data as Reception;
    if (row?.id) {
      this.router.navigate(['/reception', row.id]);
    }
  }

  viewDetail(item: Reception): void {
    this.router.navigate(['/reception', item.id]);
  }

  getStatusBadge(status: string): string {
    const map: Record<string, string> = {
      PENDING: 'badge badge-neutral',
      INSPECTING: 'badge badge-info',
      QUOTED: 'badge badge-warning',
      APPROVED: 'badge badge-info',
      IN_PROGRESS: 'badge badge-warning',
      COMPLETED: 'badge badge-success',
      CANCELLED: 'badge badge-error',
    };
    return map[status] ?? 'badge badge-neutral';
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}
