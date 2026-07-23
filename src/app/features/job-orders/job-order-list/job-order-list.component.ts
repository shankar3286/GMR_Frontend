import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { GridModule, PageService, SortService, FilterService, ToolbarService } from '@syncfusion/ej2-angular-grids';
import { environment } from '../../../../environments/environment';

interface JobOrder {
  id: string;
  status: string;
  priority: string;
  description: string;
  estimatedHours: number;
  completedAt: string | null;
  createdAt: string;
  reception: {
    vehicle: { plateNumber: string; make: string; model: string };
    customer: { name: string };
  };
  technicians: Array<{ technician: { id: string; firstName: string; lastName: string } }>;
  tasks: Array<{ id: string; status: string }>;
}

@Component({
  selector: 'app-job-order-list',
  standalone: true,
  imports: [CommonModule, RouterLink, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container">
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="section-title">Job Orders</h1>
          <p class="section-subtitle">Manage and track all vehicle job orders</p>
        </div>
        <a routerLink="/job-orders/kanban" class="btn-outline flex items-center gap-2">
          <span class="material-icons-round text-base">view_kanban</span>
          View Kanban
        </a>
      </div>

      <!-- Status Filter Tabs -->
      <div class="card p-1 mb-6 flex gap-1 overflow-x-auto">
        @for (tab of statusTabs; track tab.value) {
          <button
            (click)="setStatusFilter(tab.value)"
            class="px-4 py-2 rounded text-sm font-medium transition-colors whitespace-nowrap flex-shrink-0"
            [class.bg-primary-50]="activeStatus() === tab.value"
            [class.text-primary-800]="activeStatus() === tab.value"
            [class.text-neutral-50]="activeStatus() !== tab.value"
          >
            {{ tab.label }}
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
          <ejs-grid [dataSource]="jobOrders()" [allowPaging]="true" [pageSettings]="{pageSize:20}" [allowSorting]="true">
            <e-columns>
              <e-column headerText="Plate" width="130">
                <ng-template #template let-data>
                  <span class="font-mono font-semibold text-primary-800">{{ data.reception?.vehicle?.plateNumber || 'N/A' }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Vehicle" width="180">
                <ng-template #template let-data>
                  {{ data.reception?.vehicle?.make }} {{ data.reception?.vehicle?.model }}
                </ng-template>
              </e-column>

              <e-column headerText="Customer" width="150">
                <ng-template #template let-data>
                  {{ data.reception?.customer?.name || 'Unknown' }}
                </ng-template>
              </e-column>

              <e-column headerText="Technicians" width="160">
                <ng-template #template let-data>
                  <span class="text-xs text-neutral-50">{{ getTechnicianNames(data) }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Priority" width="100">
                <ng-template #template let-data>
                  <span [class]="'badge ' + getPriorityBadge(data.priority)" class="text-xs">{{ data.priority }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Status" width="130">
                <ng-template #template let-data>
                  <span [class]="'badge ' + getStatusBadge(data.status)" class="text-xs">{{ formatStatus(data.status) }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Tasks" width="90">
                <ng-template #template let-data>
                  <span class="text-sm font-medium">{{ getTaskProgress(data) }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Date" width="120">
                <ng-template #template let-data>
                  <span class="text-xs text-neutral-50">{{ data.createdAt | date:'dd MMM yy' }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Actions" width="100">
                <ng-template #template let-data>
                  <button
                    (click)="viewOrder(data.id)"
                    class="btn-outline text-xs px-3 py-1 flex items-center gap-1"
                  >
                    <span class="material-icons-round text-sm">visibility</span>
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
export class JobOrderListComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);

  jobOrders = signal<JobOrder[]>([]);
  loading = signal(false);
  activeStatus = signal('ALL');

  readonly statusTabs = [
    { label: 'All', value: 'ALL' },
    { label: 'Pending', value: 'PENDING' },
    { label: 'In Progress', value: 'IN_PROGRESS' },
    { label: 'On Hold', value: 'ON_HOLD' },
    { label: 'Completed', value: 'COMPLETED' },
  ];

  ngOnInit() {
    this.load();
  }

  setStatusFilter(status: string) {
    this.activeStatus.set(status);
    this.load();
  }

  load() {
    this.loading.set(true);
    const status = this.activeStatus();
    const url =
      status === 'ALL'
        ? `${environment.apiUrl}/job-orders?limit=50`
        : `${environment.apiUrl}/job-orders?limit=50&status=${status}`;

    this.http.get<any>(url).subscribe({
      next: (res) => {
        const data = Array.isArray(res) ? res : res?.data ?? [];
        this.jobOrders.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.jobOrders.set([]);
        this.loading.set(false);
      },
    });
  }

  viewOrder(id: string) {
    this.router.navigate(['/job-orders', id]);
  }

  getTechnicianNames(order: JobOrder): string {
    if (!order.technicians?.length) return 'Unassigned';
    return order.technicians.map((t) => t.technician.firstName).join(', ');
  }

  getTaskProgress(order: JobOrder): string {
    if (!order.tasks?.length) return '0/0';
    const completed = order.tasks.filter((t) => t.status === 'COMPLETED').length;
    return `${completed}/${order.tasks.length}`;
  }

  formatStatus(status: string): string {
    return status.replace(/_/g, ' ');
  }

  getPriorityBadge(priority: string): string {
    const map: Record<string, string> = {
      LOW: 'badge-neutral',
      NORMAL: 'badge-info',
      HIGH: 'badge-warning',
      URGENT: 'badge-error',
    };
    return map[priority] ?? 'badge-neutral';
  }

  getStatusBadge(status: string): string {
    const map: Record<string, string> = {
      PENDING: 'badge-neutral',
      IN_PROGRESS: 'badge-info',
      ON_HOLD: 'badge-warning',
      COMPLETED: 'badge-success',
      CANCELLED: 'badge-error',
    };
    return map[status] ?? 'badge-neutral';
  }
}
