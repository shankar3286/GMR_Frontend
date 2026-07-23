import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { GridModule, PageService, SortService, FilterService, ToolbarService } from '@syncfusion/ej2-angular-grids';
import { environment } from '../../../../environments/environment';

interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
}

interface Transaction {
  id: string;
  type: string;
  quantity: number;
  unitCost?: number;
  balanceAfter: number;
  reference?: string;
  notes?: string;
  createdAt: string;
  performedBy: { firstName: string; lastName: string };
}

@Component({
  selector: 'app-inventory-transactions',
  standalone: true,
  imports: [CommonModule, FormsModule, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container">
      <div class="mb-6">
        <h1 class="section-title">Stock Transactions</h1>
        <p class="section-subtitle">View transaction history for each inventory item</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Left: Items List -->
        <div class="card p-4">
          <h2 class="font-semibold text-sm mb-3">Inventory Items</h2>
          <input
            type="text"
            [(ngModel)]="searchText"
            placeholder="Search items..."
            class="form-input mb-3 w-full"
          />

          @if (loadingItems()) {
            <div class="space-y-2">
              @for (i of [1,2,3,4,5]; track i) {
                <div class="skeleton h-12 rounded"></div>
              }
            </div>
          } @else {
            <div class="space-y-1 max-h-[60vh] overflow-y-auto">
              @for (item of filteredItems(); track item.id) {
                <button
                  (click)="selectItem(item)"
                  class="w-full text-left px-3 py-2 rounded hover:bg-[var(--md-sys-color-surface-container)] transition-colors"
                  [class.bg-primary-50]="selectedItem()?.id === item.id"
                  [class.text-primary-800]="selectedItem()?.id === item.id"
                >
                  <div class="font-medium text-sm">{{ item.name }}</div>
                  <div class="text-xs text-neutral-50">{{ item.sku }} &bull; Qty: {{ item.quantity }}</div>
                </button>
              } @empty {
                <p class="text-sm text-neutral-50 text-center py-6">No items found.</p>
              }
            </div>
          }
        </div>

        <!-- Right: Transactions -->
        <div class="lg:col-span-2">
          @if (selectedItem()) {
            <div class="card p-5">
              <div class="flex items-center justify-between mb-4">
                <h3 class="section-title">{{ selectedItem()!.name }} — Transaction History</h3>
                <span class="badge badge-neutral text-xs">{{ selectedItem()!.sku }}</span>
              </div>

              @if (loadingTransactions()) {
                <div class="space-y-3">
                  @for (i of [1,2,3]; track i) {
                    <div class="skeleton h-12 rounded"></div>
                  }
                </div>
              } @else if (transactions().length === 0) {
                <div class="text-center py-12">
                  <span class="material-icons-round text-4xl text-neutral-50">receipt_long</span>
                  <p class="section-subtitle mt-3">No transactions found for this item.</p>
                </div>
              } @else {
                <div class="card overflow-hidden">
                  <ejs-grid
                    [dataSource]="transactions()"
                    [allowPaging]="true"
                    [pageSettings]="{pageSize:20}"
                    [allowSorting]="true"
                  >
                    <e-columns>
                      <e-column headerText="Date" width="150">
                        <ng-template #template let-data>
                          {{ data.createdAt | date:'dd MMM yy HH:mm' }}
                        </ng-template>
                      </e-column>

                      <e-column headerText="Type" width="120">
                        <ng-template #template let-data>
                          <span [class]="'badge ' + getTypeBadge(data.type)" class="text-xs">{{ data.type }}</span>
                        </ng-template>
                      </e-column>

                      <e-column headerText="Quantity" width="100">
                        <ng-template #template let-data>
                          {{ (data.type === 'SALE' || data.type === 'TRANSFER') ? '-' : '+' }}{{ data.quantity }}
                        </ng-template>
                      </e-column>

                      <e-column headerText="Balance After" width="120">
                        <ng-template #template let-data>
                          <span class="font-bold">{{ data.balanceAfter }}</span>
                        </ng-template>
                      </e-column>

                      <e-column headerText="Reference" width="130">
                        <ng-template #template let-data>
                          {{ data.reference || '—' }}
                        </ng-template>
                      </e-column>

                      <e-column headerText="Notes" width="200">
                        <ng-template #template let-data>
                          {{ data.notes || '—' }}
                        </ng-template>
                      </e-column>

                      <e-column headerText="By" width="140">
                        <ng-template #template let-data>
                          {{ data.performedBy?.firstName }} {{ data.performedBy?.lastName }}
                        </ng-template>
                      </e-column>
                    </e-columns>
                  </ejs-grid>
                </div>
              }
            </div>
          } @else {
            <div class="card p-12 text-center">
              <span class="material-icons-round text-5xl text-neutral-50">inventory_2</span>
              <p class="section-subtitle mt-3">Select an item to view transactions</p>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class InventoryTransactionsComponent implements OnInit {
  private http = inject(HttpClient);

  allItems = signal<InventoryItem[]>([]);
  selectedItem = signal<InventoryItem | null>(null);
  transactions = signal<Transaction[]>([]);
  loadingItems = signal(false);
  loadingTransactions = signal(false);
  searchText = '';

  filteredItems = computed(() => {
    const q = this.searchText.toLowerCase();
    if (!q) return this.allItems();
    return this.allItems().filter(
      (i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)
    );
  });

  ngOnInit() {
    this.loadItems();
  }

  loadItems() {
    this.loadingItems.set(true);
    this.http.get<any>(`${environment.apiUrl}/inventory?limit=200`).subscribe({
      next: (res) => {
        const data = Array.isArray(res) ? res : res?.data ?? [];
        this.allItems.set(data);
        this.loadingItems.set(false);
      },
      error: () => {
        this.allItems.set([]);
        this.loadingItems.set(false);
      },
    });
  }

  selectItem(item: InventoryItem) {
    this.selectedItem.set(item);
    this.loadTransactions(item.id);
  }

  loadTransactions(id: string) {
    this.loadingTransactions.set(true);
    this.transactions.set([]);
    this.http.get<any>(`${environment.apiUrl}/inventory/${id}`).subscribe({
      next: (res) => {
        const txns: Transaction[] = res?.transactions ?? [];
        this.transactions.set(txns);
        this.loadingTransactions.set(false);
      },
      error: () => {
        this.transactions.set([]);
        this.loadingTransactions.set(false);
      },
    });
  }

  getTypeBadge(type: string): string {
    const map: Record<string, string> = {
      PURCHASE: 'badge-success',
      SALE: 'badge-error',
      ADJUSTMENT: 'badge-info',
      RETURN: 'badge-warning',
    };
    return map[type] ?? 'badge-neutral';
  }
}
