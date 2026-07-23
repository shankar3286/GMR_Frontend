import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { GridModule, PageService, SortService, FilterService, ToolbarService } from '@syncfusion/ej2-angular-grids';
import { environment } from '../../../../environments/environment';

interface SparePartRequest {
  id: string;
  status: string;
  quantityRequested: number;
  quantityIssued?: number;
  notes?: string;
  createdAt: string;
  issuedAt?: string;
  inventoryItem: { id: string; name: string; sku: string; quantity: number };
  requestedBy: { firstName: string; lastName: string };
  approvedBy?: { firstName: string; lastName: string };
  jobOrder?: { id: string };
}

@Component({
  selector: 'app-spare-part-requests',
  standalone: true,
  imports: [CommonModule, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 class="section-title">Spare Part Requests</h1>
          <p class="section-subtitle">Manage technician requests for spare parts</p>
        </div>
        <button (click)="load()" class="btn-outline flex items-center gap-2">
          <span class="material-icons-round text-base">refresh</span>
          Refresh
        </button>
      </div>

      <!-- Status Filter Tabs -->
      <div class="card p-1 mb-6 flex gap-1 overflow-x-auto">
        @for (tab of statusTabs; track tab.value) {
          <button
            (click)="setFilter(tab.value)"
            class="px-4 py-2 rounded text-sm font-medium transition-colors whitespace-nowrap flex-shrink-0"
            [class.bg-primary-50]="activeFilter() === tab.value"
            [class.text-primary-800]="activeFilter() === tab.value"
            [class.text-neutral-50]="activeFilter() !== tab.value"
          >
            {{ tab.label }}
            @if (tab.value !== 'ALL') {
              <span class="ml-1 text-xs">({{ countByStatus(tab.value) }})</span>
            }
          </button>
        }
      </div>

      <!-- Grid -->
      <div class="card overflow-hidden">
        @if (loading()) {
          <div class="p-6 space-y-3">
            @for (i of [1,2,3,4,5]; track i) { <div class="skeleton h-12 rounded"></div> }
          </div>
        } @else {
          <ejs-grid [dataSource]="filteredRequests()" [allowPaging]="true" [pageSettings]="{pageSize:20}" [allowSorting]="true">
            <e-columns>
              <e-column headerText="Item" width="180">
                <ng-template #template let-data>
                  {{ data.inventoryItem?.name }}
                </ng-template>
              </e-column>

              <e-column headerText="SKU" width="120">
                <ng-template #template let-data>
                  <span class="font-mono text-xs">{{ data.inventoryItem?.sku }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Requested By" width="150">
                <ng-template #template let-data>
                  {{ data.requestedBy?.firstName }} {{ data.requestedBy?.lastName }}
                </ng-template>
              </e-column>

              <e-column headerText="Job Order" width="120">
                <ng-template #template let-data>
                  {{ data.jobOrder?.id ? '#' + data.jobOrder.id.slice(0,8) : '—' }}
                </ng-template>
              </e-column>

              <e-column field="quantityRequested" headerText="Qty Requested" width="120"></e-column>

              <e-column headerText="Qty Issued" width="100">
                <ng-template #template let-data>
                  {{ data.quantityIssued || '—' }}
                </ng-template>
              </e-column>

              <e-column headerText="Status" width="120">
                <ng-template #template let-data>
                  <span [class]="'badge ' + getStatusBadge(data.status)" class="text-xs">{{ data.status }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Date" width="120">
                <ng-template #template let-data>
                  {{ data.createdAt | date:'dd MMM yy' }}
                </ng-template>
              </e-column>

              <e-column headerText="Actions" width="140">
                <ng-template #template let-data>
                  @if (data.status === 'PENDING') {
                    <button
                      (click)="approveRequest(data)"
                      class="btn-primary text-xs px-3 py-1 flex items-center gap-1"
                      [disabled]="approvingId() === data.id"
                    >
                      @if (approvingId() === data.id) {
                        <span class="material-icons-round text-sm animate-spin">refresh</span>
                      } @else {
                        <span class="material-icons-round text-sm">check</span>
                      }
                      Approve & Issue
                    </button>
                  } @else {
                    @if (data.approvedBy) {
                      <span class="text-xs text-neutral-50">
                        By {{ data.approvedBy.firstName }} {{ data.approvedBy.lastName }}
                      </span>
                    } @else {
                      <span class="text-xs text-neutral-50">—</span>
                    }
                  }
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        }
      </div>
    </div>
  `,
})
export class SparePartRequestsComponent implements OnInit {
  private http = inject(HttpClient);

  requests = signal<SparePartRequest[]>([]);
  loading = signal(false);
  approvingId = signal<string | null>(null);
  activeFilter = signal('ALL');

  readonly statusTabs = [
    { label: 'All', value: 'ALL' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'Approved', value: 'APPROVED' },
    { label: 'Issued', value: 'ISSUED' },
    { label: 'Rejected', value: 'REJECTED' },
  ];

  filteredRequests = computed(() => {
    const filter = this.activeFilter();
    if (filter === 'ALL') return this.requests();
    return this.requests().filter((r) => r.status === filter);
  });

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.http.get<any>(`${environment.apiUrl}/inventory/spare-parts/requests`).subscribe({
      next: (res) => {
        const data = Array.isArray(res) ? res : res?.data ?? [];
        this.requests.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        // Handle 404 gracefully (endpoint may not exist yet)
        if (err.status === 404) {
          this.requests.set([]);
        } else {
          this.requests.set([]);
        }
        this.loading.set(false);
      },
    });
  }

  setFilter(value: string) {
    this.activeFilter.set(value);
  }

  countByStatus(status: string): number {
    return this.requests().filter((r) => r.status === status).length;
  }

  approveRequest(req: SparePartRequest) {
    this.approvingId.set(req.id);
    this.http
      .post(`${environment.apiUrl}/inventory/spare-parts/${req.id}/approve`, {})
      .subscribe({
        next: () => {
          this.approvingId.set(null);
          this.load();
        },
        error: () => this.approvingId.set(null),
      });
  }

  getStatusBadge(status: string): string {
    const map: Record<string, string> = {
      PENDING: 'badge-warning',
      APPROVED: 'badge-info',
      ISSUED: 'badge-success',
      REJECTED: 'badge-error',
    };
    return map[status] ?? 'badge-neutral';
  }
}
