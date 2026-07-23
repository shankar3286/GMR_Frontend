import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { GridModule, PageService, SortService, FilterService, ToolbarService } from '@syncfusion/ej2-angular-grids';
import { environment } from '../../../../environments/environment';

interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  minQuantity: number;
  unit: string;
  unitCost: number;
  sellingPrice: number;
  isActive: boolean;
  supplier?: { id: string; name: string };
}

interface CreateForm {
  sku: string;
  name: string;
  category: string;
  unit: string;
  unitCost: number | null;
  sellingPrice: number | null;
  minQuantity: number | null;
}

interface AdjustForm {
  type: string;
  quantity: number | null;
  notes: string;
}

@Component({
  selector: 'app-inventory-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 class="section-title">Inventory</h1>
          <p class="section-subtitle">Manage parts, supplies and stock levels</p>
        </div>
        <div class="flex items-center gap-3">
          <a routerLink="/inventory/alerts" class="btn-outline flex items-center gap-2">
            <span class="material-icons-round text-base text-warning-700">warning</span>
            Low Stock Alerts
          </a>
          <button (click)="openCreateDialog()" class="btn-primary flex items-center gap-2">
            <span class="material-icons-round text-base">add</span>
            Add Item
          </button>
        </div>
      </div>

      <!-- Filters -->
      <div class="card p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <div class="flex-1 relative">
          <span class="material-icons-round absolute left-3 top-1/2 -translate-y-1/2 text-neutral-50">search</span>
          <input
            type="text"
            [(ngModel)]="searchText"
            (ngModelChange)="onSearch()"
            placeholder="Search by name or SKU..."
            class="form-input pl-10 w-full"
          />
        </div>
        <select [(ngModel)]="categoryFilter" (ngModelChange)="onSearch()" class="form-input w-full sm:w-48">
          <option value="">All Categories</option>
          @for (cat of categories; track cat) {
            <option [value]="cat">{{ cat }}</option>
          }
        </select>
      </div>

      <!-- Grid -->
      <div class="card overflow-hidden">
        @if (loading()) {
          <div class="p-6 space-y-3">
            @for (i of [1,2,3,4,5]; track i) { <div class="skeleton h-12 rounded"></div> }
          </div>
        } @else {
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

              <e-column headerText="Quantity" width="100">
                <ng-template #template let-data>
                  <div class="flex items-center gap-1" [class.text-error-700]="data.quantity <= data.minQuantity">
                    @if (data.quantity <= data.minQuantity) {
                      <span class="material-icons-round text-sm">warning</span>
                    }
                    {{ data.quantity }} {{ data.unit }}
                  </div>
                </ng-template>
              </e-column>

              <e-column field="unit" headerText="Unit" width="80"></e-column>

              <e-column headerText="Selling Price" width="120">
                <ng-template #template let-data>
                  {{ data.sellingPrice | currency:'USD':'symbol':'1.2-2' }}
                </ng-template>
              </e-column>

              <e-column headerText="Supplier" width="150">
                <ng-template #template let-data>
                  {{ data.supplier?.name || '—' }}
                </ng-template>
              </e-column>

              <e-column headerText="Actions" width="140">
                <ng-template #template let-data>
                  <button
                    (click)="openAdjustDialog(data)"
                    class="btn-outline text-xs px-3 py-1 flex items-center gap-1"
                  >
                    <span class="material-icons-round text-sm">tune</span>
                    Adjust Stock
                  </button>
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        }
      </div>
    </div>

    <!-- Create Item Dialog -->
    @if (showDialog()) {
      <div class="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" (click)="closeCreateDialog()">
        <div class="card p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto" (click)="$event.stopPropagation()">
          <div class="flex items-center justify-between mb-5">
            <h2 class="section-title">Add Inventory Item</h2>
            <button (click)="closeCreateDialog()" class="btn-outline p-1">
              <span class="material-icons-round">close</span>
            </button>
          </div>

          <div class="space-y-4">
            <div>
              <label class="form-label">SKU <span class="text-error-700">*</span></label>
              <input [(ngModel)]="createForm.sku" type="text" class="form-input w-full" placeholder="e.g. OIL-5W30-1L" />
            </div>
            <div>
              <label class="form-label">Name <span class="text-error-700">*</span></label>
              <input [(ngModel)]="createForm.name" type="text" class="form-input w-full" placeholder="Item name" />
            </div>
            <div>
              <label class="form-label">Category <span class="text-error-700">*</span></label>
              <select [(ngModel)]="createForm.category" class="form-input w-full">
                <option value="">Select category</option>
                @for (cat of categories; track cat) {
                  <option [value]="cat">{{ cat }}</option>
                }
              </select>
            </div>
            <div>
              <label class="form-label">Unit</label>
              <input [(ngModel)]="createForm.unit" type="text" class="form-input w-full" placeholder="piece / liter / kg / meter" />
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="form-label">Unit Cost</label>
                <input [(ngModel)]="createForm.unitCost" type="number" min="0" class="form-input w-full" />
              </div>
              <div>
                <label class="form-label">Selling Price</label>
                <input [(ngModel)]="createForm.sellingPrice" type="number" min="0" class="form-input w-full" />
              </div>
            </div>
            <div>
              <label class="form-label">Min Quantity</label>
              <input [(ngModel)]="createForm.minQuantity" type="number" min="0" class="form-input w-full" />
            </div>
          </div>

          <div class="flex justify-end gap-3 mt-6">
            <button (click)="closeCreateDialog()" class="btn-outline">Cancel</button>
            <button (click)="submitCreate()" class="btn-primary" [disabled]="saving()">
              @if (saving()) { <span class="material-icons-round text-base animate-spin mr-1">refresh</span> }
              Add Item
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Adjust Stock Dialog -->
    @if (showAdjustDialog()) {
      <div class="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" (click)="closeAdjustDialog()">
        <div class="card p-6 w-full max-w-md" (click)="$event.stopPropagation()">
          <div class="flex items-center justify-between mb-5">
            <h2 class="section-title">Adjust Stock</h2>
            <button (click)="closeAdjustDialog()" class="btn-outline p-1">
              <span class="material-icons-round">close</span>
            </button>
          </div>

          @if (adjustingItem()) {
            <p class="text-sm text-neutral-50 mb-4">
              Adjusting: <strong>{{ adjustingItem()!.name }}</strong> &bull; Current Qty: {{ adjustingItem()!.quantity }}
            </p>
          }

          <div class="space-y-4">
            <div>
              <label class="form-label">Type</label>
              <select [(ngModel)]="adjustForm.type" class="form-input w-full">
                <option value="PURCHASE">Purchase</option>
                <option value="SALE">Sale</option>
                <option value="ADJUSTMENT">Adjustment</option>
                <option value="RETURN">Return</option>
              </select>
            </div>
            <div>
              <label class="form-label">Quantity</label>
              <input [(ngModel)]="adjustForm.quantity" type="number" class="form-input w-full" />
            </div>
            <div>
              <label class="form-label">Notes</label>
              <textarea [(ngModel)]="adjustForm.notes" class="form-input w-full" rows="3"></textarea>
            </div>
          </div>

          <div class="flex justify-end gap-3 mt-6">
            <button (click)="closeAdjustDialog()" class="btn-outline">Cancel</button>
            <button (click)="submitAdjust()" class="btn-primary" [disabled]="saving()">
              @if (saving()) { <span class="material-icons-round text-base animate-spin mr-1">refresh</span> }
              Adjust
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class InventoryListComponent implements OnInit {
  private http = inject(HttpClient);

  items = signal<InventoryItem[]>([]);
  loading = signal(false);
  saving = signal(false);
  showDialog = signal(false);
  showAdjustDialog = signal(false);
  adjustingItem = signal<InventoryItem | null>(null);

  searchText = '';
  categoryFilter = '';

  createForm: CreateForm = this.emptyCreateForm();
  adjustForm: AdjustForm = this.emptyAdjustForm();

  readonly categories = [
    'OIL', 'FILTER', 'BRAKE', 'SPARK_PLUG', 'BELT', 'BATTERY',
    'TYRE', 'FLUID', 'ELECTRICAL', 'BODY', 'LABOUR', 'OTHER',
  ];

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    const params = new URLSearchParams({ page: '1', limit: '20' });
    if (this.searchText) params.set('search', this.searchText);
    if (this.categoryFilter) params.set('category', this.categoryFilter);

    this.http.get<any>(`${environment.apiUrl}/inventory?${params}`).subscribe({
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

  onSearch() {
    this.load();
  }

  openCreateDialog() {
    this.createForm = this.emptyCreateForm();
    this.showDialog.set(true);
  }

  closeCreateDialog() {
    this.showDialog.set(false);
  }

  openAdjustDialog(item: InventoryItem) {
    this.adjustingItem.set(item);
    this.adjustForm = this.emptyAdjustForm();
    this.showAdjustDialog.set(true);
  }

  closeAdjustDialog() {
    this.showAdjustDialog.set(false);
    this.adjustingItem.set(null);
  }

  submitCreate() {
    if (!this.createForm.sku || !this.createForm.name || !this.createForm.category) return;
    this.saving.set(true);
    this.http.post(`${environment.apiUrl}/inventory`, this.createForm).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeCreateDialog();
        this.load();
      },
      error: () => this.saving.set(false),
    });
  }

  submitAdjust() {
    const item = this.adjustingItem();
    if (!item || !this.adjustForm.quantity) return;
    this.saving.set(true);
    this.http.post(`${environment.apiUrl}/inventory/${item.id}/adjust`, this.adjustForm).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeAdjustDialog();
        this.load();
      },
      error: () => this.saving.set(false),
    });
  }

  private emptyCreateForm(): CreateForm {
    return { sku: '', name: '', category: '', unit: '', unitCost: null, sellingPrice: null, minQuantity: null };
  }

  private emptyAdjustForm(): AdjustForm {
    return { type: 'PURCHASE', quantity: null, notes: '' };
  }
}
