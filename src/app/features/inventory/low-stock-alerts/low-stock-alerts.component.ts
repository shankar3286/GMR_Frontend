import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { GridModule, PageService, SortService, FilterService, ToolbarService } from '@syncfusion/ej2-angular-grids';
import { environment } from '../../../../environments/environment';

interface LowStockItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  minQuantity: number;
  unit: string;
  supplier?: { id: string; name: string };
  supplier_name?: string;
}

@Component({
  selector: 'app-low-stock-alerts',
  standalone: true,
  imports: [CommonModule, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div class="flex items-center gap-3">
          <span class="material-icons-round text-warning-700 text-3xl">warning</span>
          <div>
            <h1 class="section-title">Low Stock Alerts</h1>
            <p class="section-subtitle">Items that need restocking</p>
          </div>
          @if (!loading() && items().length > 0) {
            <span class="badge badge-error text-sm">{{ items().length }}</span>
          }
        </div>
        <button (click)="load()" class="btn-outline flex items-center gap-2">
          <span class="material-icons-round text-base">refresh</span>
          Refresh
        </button>
      </div>

      @if (loading()) {
        <div class="card p-6 space-y-3">
          @for (i of [1,2,3,4]; track i) {
            <div class="skeleton h-12 rounded"></div>
          }
        </div>
      } @else if (items().length === 0) {
        <!-- Healthy state -->
        <div class="card p-16 text-center">
          <span class="material-icons-round text-5xl text-success-700">check_circle</span>
          <p class="section-title mt-4 text-success-700">All Stock Levels are Healthy</p>
          <p class="section-subtitle mt-2">No items are below their minimum quantity thresholds.</p>
        </div>
      } @else {
        <!-- Summary Card -->
        <div class="card p-5 mb-6 bg-warning-50 border border-[var(--md-sys-color-outline-variant)]">
          <div class="flex items-center gap-3">
            <span class="material-icons-round text-warning-700 text-2xl">inventory</span>
            <div>
              <p class="font-semibold text-warning-700">{{ items().length }} item{{ items().length === 1 ? '' : 's' }} need restocking</p>
              <p class="text-sm text-neutral-50">Review and create purchase orders to replenish stock</p>
            </div>
          </div>
        </div>

        <!-- Grid -->
        <div class="card overflow-hidden">
          <ejs-grid [dataSource]="items()" [allowPaging]="true" [pageSettings]="{pageSize:20}" [allowSorting]="true">
            <e-columns>
              <e-column headerText="SKU" width="120">
                <ng-template #template let-data>
                  <span class="font-mono text-xs">{{ data.sku }}</span>
                </ng-template>
              </e-column>

              <e-column field="name" headerText="Name" width="200"></e-column>

              <e-column headerText="Category" width="120">
                <ng-template #template let-data>
                  <span class="badge badge-neutral text-xs">{{ data.category }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Current Qty" width="120">
                <ng-template #template let-data>
                  @if (data.quantity === 0) {
                    <span class="font-bold text-error-700 text-lg">{{ data.quantity }} {{ data.unit }}</span>
                  } @else {
                    <span class="font-bold text-error-700">{{ data.quantity }} {{ data.unit }}</span>
                  }
                </ng-template>
              </e-column>

              <e-column headerText="Min Qty" width="100">
                <ng-template #template let-data>
                  {{ data.minQuantity }} {{ data.unit }}
                </ng-template>
              </e-column>

              <e-column headerText="Shortage" width="100">
                <ng-template #template let-data>
                  <span class="font-bold text-error-700">{{ data.minQuantity - data.quantity }}</span>
                </ng-template>
              </e-column>

              <e-column headerText="Supplier" width="160">
                <ng-template #template let-data>
                  {{ data.supplier?.name || data.supplier_name || '—' }}
                </ng-template>
              </e-column>

              <e-column headerText="Actions" width="140">
                <ng-template #template let-data>
                  <div class="flex items-center gap-2">
                    <button
                      (click)="viewInInventory(data.sku)"
                      class="btn-outline text-xs px-2 py-1 flex items-center gap-1"
                      title="View in Inventory"
                    >
                      <span class="material-icons-round text-sm">inventory_2</span>
                      View
                    </button>
                    <button
                      (click)="createPO()"
                      class="btn-primary text-xs px-2 py-1 flex items-center gap-1"
                      title="Create Purchase Order"
                    >
                      <span class="material-icons-round text-sm">add_shopping_cart</span>
                      Create PO
                    </button>
                  </div>
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        </div>
      }
    </div>
  `,
})
export class LowStockAlertsComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);

  items = signal<LowStockItem[]>([]);
  loading = signal(false);

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.http.get<any>(`${environment.apiUrl}/inventory?lowStock=true`).subscribe({
      next: (res) => {
        const data = Array.isArray(res) ? res : res?.data ?? [];
        this.items.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.items.set([]);
        this.loading.set(false);
      },
    });
  }

  viewInInventory(sku: string) {
    this.router.navigate(['/inventory'], { queryParams: { search: sku } });
  }

  createPO() {
    this.router.navigate(['/purchase-orders']);
  }
}
