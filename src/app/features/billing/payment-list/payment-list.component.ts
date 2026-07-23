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
  selector: 'app-payment-list',
  standalone: true,
  imports: [CommonModule, FormsModule, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container animate-enter">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 class="text-2xl font-semibold text-primary-800">Payments</h1>
          <p class="text-sm text-gray-500 mt-1">Payment management and collection status</p>
        </div>
      </div>

      <!-- Summary Cards -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div class="kpi-card">
          <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Collected</p>
          <p class="text-2xl font-bold text-success-700">{{ totalCollected() | currency:'USD':'symbol':'1.2-2' }}</p>
        </div>
        <div class="kpi-card">
          <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Pending Amount</p>
          <p class="text-2xl font-bold text-warning-700">{{ totalPending() | currency:'USD':'symbol':'1.2-2' }}</p>
        </div>
        <div class="kpi-card">
          <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Overdue Invoices</p>
          <p class="text-2xl font-bold text-error-700">{{ overdueCount() }}</p>
        </div>
      </div>

      <!-- Filters -->
      <div class="card mb-6">
        <label class="flex items-center gap-3 cursor-pointer select-none">
          <input type="checkbox" class="w-4 h-4 accent-blue-600" [(ngModel)]="showUnpaidOnly" (change)="onFilterChange()" />
          <span class="text-sm font-medium text-gray-700">Show unpaid invoices only</span>
        </label>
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
            [dataSource]="filteredInvoices()"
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
              <e-column headerText="Customer" width="180" [allowSorting]="false">
                <ng-template #template let-data>
                  <span class="text-gray-800">{{ data.customer?.name || '—' }}</span>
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
                    class="font-semibold"
                    [class.text-error-700]="(data.total - data.amountPaid) > 0"
                    [class.text-success-700]="(data.total - data.amountPaid) <= 0">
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
                  <span [class.text-error-700]="isOverdue(data)" class="text-gray-500">
                    {{ data.dueDate | date:'dd MMM yy' }}
                  </span>
                </ng-template>
              </e-column>
              <e-column headerText="Actions" width="120" [allowSorting]="false">
                <ng-template #template let-data>
                  <button class="btn-primary text-xs px-3 py-1" (click)="goToInvoice(data.id)">
                    <span class="material-icons-round text-sm">payment</span>
                    Pay Now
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
export class PaymentListComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);

  invoices = signal<Invoice[]>([]);
  loading = signal(true);
  showUnpaidOnly = false;

  filteredInvoices = computed(() => {
    const list = this.invoices();
    if (this.showUnpaidOnly) {
      return list.filter((inv) => inv.total - inv.amountPaid > 0);
    }
    return list;
  });

  totalCollected = computed(() => this.invoices().reduce((s, i) => s + i.amountPaid, 0));
  totalPending = computed(() => this.invoices().reduce((s, i) => s + Math.max(0, i.total - i.amountPaid), 0));
  overdueCount = computed(() => this.invoices().filter((i) => i.status === 'OVERDUE').length);

  ngOnInit() {
    this.loadInvoices();
  }

  loadInvoices() {
    this.loading.set(true);
    this.http.get<any>(`${environment.apiUrl}/billing?page=1&limit=50`).subscribe({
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

  onFilterChange() {
    // triggers filteredInvoices() recomputation via signal read — no-op needed
  }

  goToInvoice(id: string) {
    this.router.navigate(['/billing/invoices', id]);
  }

  isOverdue(inv: Invoice): boolean {
    return inv.status === 'OVERDUE' || (inv.total - inv.amountPaid > 0 && new Date(inv.dueDate) < new Date());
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
