import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  unitCost: number;
  sellingPrice: number;
}

@Component({
  selector: 'app-inventory-report',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container animate-enter">
      <!-- Header -->
      <div class="mb-6">
        <h1 class="text-2xl font-semibold text-primary-800">Inventory Valuation Report</h1>
        <p class="text-sm text-gray-500 mt-1">Current stock levels and financial valuation</p>
      </div>

      <!-- Summary Cards -->
      @if (loading()) {
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          @for (i of [1,2,3,4]; track i) {
            <div class="kpi-card">
              <div class="skeleton h-4 w-24 rounded mb-3"></div>
              <div class="skeleton h-8 w-16 rounded"></div>
            </div>
          }
        </div>
      } @else {
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div class="kpi-card">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Items</p>
            <p class="text-3xl font-bold text-primary-800">{{ allItems().length }}</p>
          </div>
          <div class="kpi-card">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Units</p>
            <p class="text-3xl font-bold text-primary-800">{{ totalUnits() | number:'1.0-0' }}</p>
          </div>
          <div class="kpi-card">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Cost Value</p>
            <p class="text-3xl font-bold text-warning-700">{{ totalCostValue() | currency:'USD':'symbol':'1.2-2' }}</p>
          </div>
          <div class="kpi-card">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Selling Value</p>
            <p class="text-3xl font-bold text-success-700">{{ totalSellingValue() | currency:'USD':'symbol':'1.2-2' }}</p>
          </div>
        </div>
      }

      <!-- Category Filter -->
      <div class="card mb-6">
        <div class="flex flex-wrap gap-3 items-center">
          <label class="form-label mb-0 whitespace-nowrap">Category:</label>
          <select class="form-input w-52" [(ngModel)]="categoryFilter">
            <option value="">All Categories</option>
            @for (cat of categories(); track cat) {
              <option [value]="cat">{{ cat }}</option>
            }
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
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-primary-50 text-primary-800">
                <tr>
                  <th class="px-4 py-3 text-left font-semibold">SKU</th>
                  <th class="px-4 py-3 text-left font-semibold">Name</th>
                  <th class="px-4 py-3 text-left font-semibold">Category</th>
                  <th class="px-4 py-3 text-center font-semibold">Qty</th>
                  <th class="px-4 py-3 text-center font-semibold">Unit</th>
                  <th class="px-4 py-3 text-right font-semibold">Unit Cost</th>
                  <th class="px-4 py-3 text-right font-semibold">Sell Price</th>
                  <th class="px-4 py-3 text-right font-semibold">Cost Value</th>
                  <th class="px-4 py-3 text-right font-semibold">Sell Value</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (item of filteredItems(); track item.id) {
                  <tr class="hover:bg-gray-50 transition-colors">
                    <td class="px-4 py-3 font-mono text-xs text-gray-600">{{ item.sku }}</td>
                    <td class="px-4 py-3 font-medium text-gray-900">{{ item.name }}</td>
                    <td class="px-4 py-3">
                      <span class="badge badge-neutral">{{ item.category }}</span>
                    </td>
                    <td class="px-4 py-3 text-center text-gray-800">{{ item.quantity }}</td>
                    <td class="px-4 py-3 text-center text-gray-500">{{ item.unit }}</td>
                    <td class="px-4 py-3 text-right text-gray-700">{{ item.unitCost | currency:'USD':'symbol':'1.2-2' }}</td>
                    <td class="px-4 py-3 text-right text-gray-700">{{ item.sellingPrice | currency:'USD':'symbol':'1.2-2' }}</td>
                    <td class="px-4 py-3 text-right font-semibold text-warning-700">{{ (item.quantity * item.unitCost) | currency:'USD':'symbol':'1.2-2' }}</td>
                    <td class="px-4 py-3 text-right font-semibold text-success-700">{{ (item.quantity * item.sellingPrice) | currency:'USD':'symbol':'1.2-2' }}</td>
                  </tr>
                }
                @empty {
                  <tr>
                    <td colspan="9" class="px-4 py-12 text-center text-gray-400">
                      <span class="material-icons-round text-5xl block mb-2">inventory_2</span>
                      No inventory items found
                    </td>
                  </tr>
                }
              </tbody>
              <!-- Totals Row -->
              @if (filteredItems().length > 0) {
                <tfoot class="bg-gray-100 border-t-2 border-gray-300">
                  <tr class="font-bold">
                    <td colspan="3" class="px-4 py-3 text-gray-700">Totals ({{ filteredItems().length }} items)</td>
                    <td class="px-4 py-3 text-center text-gray-700">{{ filteredTotal('units') | number:'1.0-0' }}</td>
                    <td></td>
                    <td></td>
                    <td></td>
                    <td class="px-4 py-3 text-right text-warning-700">{{ filteredTotal('cost') | currency:'USD':'symbol':'1.2-2' }}</td>
                    <td class="px-4 py-3 text-right text-success-700">{{ filteredTotal('sell') | currency:'USD':'symbol':'1.2-2' }}</td>
                  </tr>
                </tfoot>
              }
            </table>
          </div>
        }
      </div>
    </div>
  `,
})
export class InventoryReportComponent implements OnInit {
  private http = inject(HttpClient);

  allItems = signal<InventoryItem[]>([]);
  loading = signal(true);
  categoryFilter = '';

  categories = computed(() => {
    const cats = new Set(this.allItems().map((i) => i.category).filter(Boolean));
    return Array.from(cats).sort();
  });

  filteredItems = computed(() => {
    const items = this.allItems();
    if (!this.categoryFilter) return items;
    return items.filter((i) => i.category === this.categoryFilter);
  });

  totalUnits = computed(() => this.allItems().reduce((s, i) => s + i.quantity, 0));
  totalCostValue = computed(() => this.allItems().reduce((s, i) => s + i.quantity * i.unitCost, 0));
  totalSellingValue = computed(() => this.allItems().reduce((s, i) => s + i.quantity * i.sellingPrice, 0));

  filteredTotal(type: 'units' | 'cost' | 'sell'): number {
    const items = this.filteredItems();
    if (type === 'units') return items.reduce((s, i) => s + i.quantity, 0);
    if (type === 'cost') return items.reduce((s, i) => s + i.quantity * i.unitCost, 0);
    return items.reduce((s, i) => s + i.quantity * i.sellingPrice, 0);
  }

  ngOnInit() {
    this.loadInventory();
  }

  loadInventory() {
    this.loading.set(true);
    this.http.get<any>(`${environment.apiUrl}/inventory?limit=500`).subscribe({
      next: (res) => {
        const data = res.data ?? res.items ?? res ?? [];
        this.allItems.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: () => {
        this.allItems.set([]);
        this.loading.set(false);
      },
    });
  }
}
