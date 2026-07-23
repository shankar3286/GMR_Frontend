import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { GridModule, PageService, SortService, FilterService, ToolbarService } from '@syncfusion/ej2-angular-grids';
import { environment } from '../../../../environments/environment';

interface Invoice {
  id: string;
  invoiceNumber: string;
  status: string;
  subtotal: number;
  taxAmount: number;
  total: number;
  amountPaid: number;
  dueDate: string;
  createdAt: string;
  customer: { id: string; name: string; phone: string };
  reception?: {
    vehicle?: { plateNumber: string; make: string; model: string };
  };
}

@Component({
  selector: 'app-invoice-list',
  standalone: true,
  imports: [CommonModule, FormsModule, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container animate-enter">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 class="text-2xl font-semibold text-primary-800">Invoices</h1>
          <p class="text-sm text-gray-500 mt-1">Billing and invoice management</p>
        </div>
      </div>

      <!-- Summary KPI Cards -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div class="kpi-card">
          <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Invoices</p>
          <p class="text-2xl font-bold text-primary-800">{{ invoices().length }}</p>
        </div>
        <div class="kpi-card">
          <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Revenue</p>
          <p class="text-2xl font-bold text-primary-800">{{ totalRevenue() | currency:'USD':'symbol':'1.2-2' }}</p>
        </div>
        <div class="kpi-card">
          <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Collected</p>
          <p class="text-2xl font-bold text-success-700">{{ totalCollected() | currency:'USD':'symbol':'1.2-2' }}</p>
        </div>
        <div class="kpi-card">
          <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Outstanding</p>
          <p class="text-2xl font-bold text-error-700">{{ totalOutstanding() | currency:'USD':'symbol':'1.2-2' }}</p>
        </div>
      </div>

      <!-- Filters -->
      <div class="card mb-6">
        <div class="flex flex-wrap gap-3 items-center">
          <label class="form-label mb-0 whitespace-nowrap">Status Filter:</label>
          <select class="form-input w-52" [(ngModel)]="statusFilter" (change)="loadInvoices()">
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="SENT">Sent</option>
            <option value="PAID">Paid</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="OVERDUE">Overdue</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <!-- Grid -->
      <div class="card overflow-hidden">
        @if (loading()) {
          <div class="p-6 space-y-3">
            @for (i of [1,2,3,4,5]; track i) {
              <div class="skeleton h-10 rounded"></div>
            }
          </div>
        } @else {
          <ejs-grid
            [dataSource]="invoices()"
            [allowPaging]="true"
            [pageSettings]="{ pageSize: 20 }"
            [allowSorting]="true"
            cssClass="e-grid-compact">
            <e-columns>
              <e-column field="invoiceNumber" headerText="Invoice #" width="150">
                <ng-template #template let-data>
                  <span class="font-medium text-primary-800">{{ data.invoiceNumber }}</span>
                </ng-template>
              </e-column>
              <e-column headerText="Plate" width="120" [allowSorting]="false">
                <ng-template #template let-data>
                  <span class="font-mono text-sm">{{ data.reception?.vehicle?.plateNumber || '—' }}</span>
                </ng-template>
              </e-column>
              <e-column headerText="Customer" width="180" [allowSorting]="false">
                <ng-template #template let-data>
                  <div>
                    <p class="font-medium text-gray-900">{{ data.customer?.name || '—' }}</p>
                    <p class="text-xs text-gray-500">{{ data.customer?.phone || '' }}</p>
                  </div>
                </ng-template>
              </e-column>
              <e-column field="total" headerText="Total" width="110" textAlign="Right">
                <ng-template #template let-data>
                  <span class="font-semibold text-gray-900">{{ data.total | currency:'USD':'symbol':'1.2-2' }}</span>
                </ng-template>
              </e-column>
              <e-column field="amountPaid" headerText="Paid" width="110" textAlign="Right">
                <ng-template #template let-data>
                  <span class="text-success-700">{{ data.amountPaid | currency:'USD':'symbol':'1.2-2' }}</span>
                </ng-template>
              </e-column>
              <e-column headerText="Balance" width="110" textAlign="Right" [allowSorting]="false">
                <ng-template #template let-data>
                  <span
                    [class.text-error-700]="(data.total - data.amountPaid) > 0 && data.status === 'OVERDUE'"
                    [class.font-semibold]="(data.total - data.amountPaid) > 0 && data.status === 'OVERDUE'">
                    {{ (data.total - data.amountPaid) | currency:'USD':'symbol':'1.2-2' }}
                  </span>
                </ng-template>
              </e-column>
              <e-column field="status" headerText="Status" width="140">
                <ng-template #template let-data>
                  <span [class]="'badge ' + statusBadge(data.status)">{{ data.status }}</span>
                </ng-template>
              </e-column>
              <e-column field="dueDate" headerText="Due Date" width="120">
                <ng-template #template let-data>
                  <span class="text-gray-500">{{ data.dueDate | date:'dd MMM yy' }}</span>
                </ng-template>
              </e-column>
              <e-column headerText="Actions" width="140" [allowSorting]="false">
                <ng-template #template let-data>
                  <div class="flex gap-2">
                    <button class="btn-outline text-xs px-3 py-1" (click)="viewInvoice(data.id)">
                      <span class="material-icons-round text-sm">visibility</span>
                      View
                    </button>
                    <button class="btn-secondary text-xs px-3 py-1" (click)="downloadPDF(data.id)">
                      <span class="material-icons-round text-sm">download</span>
                      PDF
                    </button>
                  </div>
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        }
      </div>
    </div>
  `,
})
export class InvoiceListComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);

  invoices = signal<Invoice[]>([]);
  loading = signal(true);
  statusFilter = '';

  totalRevenue = computed(() => this.invoices().reduce((s, i) => s + i.total, 0));
  totalCollected = computed(() => this.invoices().reduce((s, i) => s + i.amountPaid, 0));
  totalOutstanding = computed(() => this.invoices().reduce((s, i) => s + Math.max(0, i.total - i.amountPaid), 0));

  ngOnInit() {
    this.loadInvoices();
  }

  loadInvoices() {
    this.loading.set(true);
    const url = `${environment.apiUrl}/billing?page=1&limit=20${this.statusFilter ? '&status=' + this.statusFilter : ''}`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        const data = res.data ?? res.invoices ?? res ?? [];
        this.invoices.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: () => {
        this.invoices.set([]);
        this.loading.set(false);
      },
    });
  }

  viewInvoice(id: string) {
    this.router.navigate(['/billing/invoices', id]);
  }

  downloadPDF(id: string) {
    window.open(`${environment.apiUrl}/billing/${id}/pdf`, '_blank');
  }

  statusBadge(status: string): string {
    const map: Record<string, string> = {
      PAID: 'badge-success',
      PARTIALLY_PAID: 'badge-warning',
      OVERDUE: 'badge-error',
      DRAFT: 'badge-neutral',
      SENT: 'badge-info',
      CANCELLED: 'badge-error',
    };
    return map[status] ?? 'badge-neutral';
  }
}
