import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { GridModule, PageService, SortService, FilterService, ToolbarService } from '@syncfusion/ej2-angular-grids';
import { environment } from '../../../../environments/environment';

interface Quotation {
  id: string;
  status: string;
  subtotal: number;
  taxAmount: number;
  total: number;
  validUntil: string;
  createdAt: string;
  items: any[];
  reception: {
    vehicle: { plateNumber: string; make: string; model: string };
    customer: { name: string; phone: string };
  };
}

interface ApiResponse {
  data: Quotation[];
  total: number;
  page: number;
  limit: number;
}

@Component({
  selector: 'app-quotation-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container">
      <!-- Page Header -->
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="section-title">Quotations</h1>
          <p class="section-subtitle">Manage service quotations for vehicles</p>
        </div>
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
            <select class="form-input" [(ngModel)]="statusFilter" (ngModelChange)="loadQuotations()">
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

      <!-- Grid -->
      <div class="card overflow-hidden">
        @if (loading()) {
          <div class="p-6 space-y-3">
            @for (i of [1,2,3,4,5]; track i) { <div class="skeleton h-12 rounded"></div> }
          </div>
        } @else {
          <ejs-grid
            [dataSource]="quotations()"
            [allowPaging]="true"
            [pageSettings]="{ pageSize: 20 }"
            [allowSorting]="true"
          >
            <e-columns>
              <e-column headerText="Plate" width="120">
                <ng-template #template let-data>
                  <span class="font-mono font-semibold">{{ data.reception?.vehicle?.plateNumber }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Vehicle" width="180">
                <ng-template #template let-data>
                  <div class="flex flex-col leading-tight">
                    <span class="font-medium">{{ data.reception?.vehicle?.make }}</span>
                    <span class="text-sm text-neutral-400">{{ data.reception?.vehicle?.model }}</span>
                  </div>
                </ng-template>
              </e-column>

              <e-column headerText="Customer" width="160">
                <ng-template #template let-data>
                  <div class="flex flex-col leading-tight">
                    <span class="font-medium">{{ data.reception?.customer?.name }}</span>
                    <span class="text-sm text-neutral-400">{{ data.reception?.customer?.phone }}</span>
                  </div>
                </ng-template>
              </e-column>

              <e-column headerText="Items" width="80">
                <ng-template #template let-data>
                  {{ data.items?.length || 0 }} items
                </ng-template>
              </e-column>

              <e-column headerText="Subtotal" width="110">
                <ng-template #template let-data>
                  <span class="text-right block">{{ data.subtotal | currency:'USD':'symbol':'1.2-2' }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Total" width="110">
                <ng-template #template let-data>
                  <span class="text-right block font-bold">{{ data.total | currency:'USD':'symbol':'1.2-2' }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Status" width="130">
                <ng-template #template let-data>
                  <span [class]="getStatusBadge(data.status)">{{ data.status }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Valid Until" width="120">
                <ng-template #template let-data>
                  <span [class]="isExpired(data.validUntil) ? 'text-error-700' : ''">
                    {{ data.validUntil | date:'dd MMM yy' }}
                  </span>
                </ng-template>
              </e-column>

              <e-column headerText="Actions" width="100">
                <ng-template #template let-data>
                  <button
                    class="btn-outline text-xs px-3 py-1"
                    (click)="viewDetail(data.id)"
                  >
                    View
                  </button>
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        }
      </div>
    </div>
  `,
})
export class QuotationListComponent implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  quotations = signal<Quotation[]>([]);
  loading = signal(false);
  searchQuery = '';
  statusFilter = '';
  isExpired(dateStr: string): boolean { return dateStr ? new Date(dateStr) < new Date() : false; }

  private searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  readonly statusOptions = ['DRAFT', 'SENT', 'APPROVED', 'REJECTED', 'EXPIRED'];

  ngOnInit(): void {
    this.loadQuotations();
  }

  ngOnDestroy(): void {
    if (this.searchDebounceTimer !== null) {
      clearTimeout(this.searchDebounceTimer);
    }
  }

  loadQuotations(): void {
    this.loading.set(true);

    const params = new URLSearchParams({ page: '1', limit: '20' });
    if (this.searchQuery.trim()) {
      params.set('search', this.searchQuery.trim());
    }
    if (this.statusFilter) {
      params.set('status', this.statusFilter);
    }

    this.http
      .get<ApiResponse>(`${environment.apiUrl}/quotations?${params.toString()}`)
      .subscribe({
        next: (response) => {
          this.quotations.set(response?.data ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.quotations.set([]);
          this.loading.set(false);
        },
      });
  }

  onSearchChange(): void {
    if (this.searchDebounceTimer !== null) {
      clearTimeout(this.searchDebounceTimer);
    }
    this.searchDebounceTimer = setTimeout(() => {
      this.loadQuotations();
    }, 400);
  }

  clearFilters(): void {
    this.searchQuery = '';
    this.statusFilter = '';
    this.loadQuotations();
  }

  viewDetail(id: string): void {
    this.router.navigate(['/quotations', id]);
  }

  getStatusBadge(status: string): string {
    const map: Record<string, string> = {
      DRAFT: 'badge badge-neutral',
      SENT: 'badge badge-info',
      APPROVED: 'badge badge-success',
      REJECTED: 'badge badge-error',
      EXPIRED: 'badge badge-neutral',
    };
    return map[status] ?? 'badge badge-neutral';
  }
}
