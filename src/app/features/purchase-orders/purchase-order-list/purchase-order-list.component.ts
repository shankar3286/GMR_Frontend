import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { GridModule, PageService, SortService, FilterService, ToolbarService } from '@syncfusion/ej2-angular-grids';
import { environment } from '../../../../environments/environment';

interface PurchaseOrder {
  id: string;
  poNumber: string;
  status: string;
  subtotal: number;
  total: number;
  notes?: string;
  createdAt: string;
  supplier: { id: string; name: string; phone: string };
  _count: { items: number };
}

interface Supplier {
  id: string;
  name: string;
  phone: string;
}

@Component({
  selector: 'app-purchase-order-list',
  standalone: true,
  imports: [CommonModule, FormsModule, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container animate-enter">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 class="text-2xl font-semibold text-primary-800">Purchase Orders</h1>
          <p class="text-sm text-gray-500 mt-1">Manage supplier purchase orders</p>
        </div>
        <button class="btn-primary" (click)="openCreateDialog()">
          <span class="material-icons-round text-xl">add</span>
          Create PO
        </button>
      </div>

      <!-- Filters -->
      <div class="card mb-6">
        <div class="flex flex-wrap gap-3 items-center">
          <label class="form-label mb-0 whitespace-nowrap">Status Filter:</label>
          <select class="form-input w-48" [(ngModel)]="statusFilter" (change)="loadOrders()">
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="SENT">Sent</option>
            <option value="RECEIVED">Received</option>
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
            [dataSource]="orders()"
            [allowPaging]="true"
            [pageSettings]="{ pageSize: 20 }"
            [allowSorting]="true"
            cssClass="e-grid-compact">
            <e-columns>
              <e-column field="poNumber" headerText="PO Number" width="140">
                <ng-template #template let-data>
                  <span class="font-medium text-primary-800">{{ data.poNumber }}</span>
                </ng-template>
              </e-column>
              <e-column headerText="Supplier" width="180" [allowSorting]="false">
                <ng-template #template let-data>
                  <span class="text-gray-800">{{ data.supplier?.name || '—' }}</span>
                </ng-template>
              </e-column>
              <e-column headerText="Items" width="100" textAlign="Center" [allowSorting]="false">
                <ng-template #template let-data>
                  <span class="text-gray-600">{{ data._count?.items ?? 0 }}</span>
                </ng-template>
              </e-column>
              <e-column field="total" headerText="Total" width="120" textAlign="Right">
                <ng-template #template let-data>
                  <span class="font-semibold text-gray-900">{{ data.total | currency:'USD':'symbol':'1.2-2' }}</span>
                </ng-template>
              </e-column>
              <e-column field="status" headerText="Status" width="140">
                <ng-template #template let-data>
                  <span [class]="'badge ' + statusBadge(data.status)">{{ data.status }}</span>
                </ng-template>
              </e-column>
              <e-column field="createdAt" headerText="Date" width="120">
                <ng-template #template let-data>
                  <span class="text-gray-500">{{ data.createdAt | date:'dd MMM yy' }}</span>
                </ng-template>
              </e-column>
              <e-column headerText="Actions" width="100" [allowSorting]="false">
                <ng-template #template let-data>
                  <button class="btn-outline text-xs px-3 py-1" (click)="viewOrder(data.id)">
                    <span class="material-icons-round text-sm">visibility</span>
                    View
                  </button>
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        }
      </div>

      <!-- Create Dialog -->
      @if (showDialog()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between p-6 border-b">
              <h2 class="text-lg font-semibold text-gray-900">Create Purchase Order</h2>
              <button class="text-gray-400 hover:text-gray-600" (click)="closeDialog()">
                <span class="material-icons-round">close</span>
              </button>
            </div>
            <div class="p-6 space-y-5">
              <!-- Supplier -->
              <div>
                <label class="form-label">Supplier <span class="text-red-500">*</span></label>
                <select class="form-input" [(ngModel)]="poForm.supplierId">
                  <option value="">-- Select Supplier --</option>
                  @for (s of suppliers(); track s.id) {
                    <option [value]="s.id">{{ s.name }}</option>
                  }
                </select>
              </div>

              <!-- Items -->
              <div>
                <div class="flex items-center justify-between mb-3">
                  <label class="form-label mb-0">Items <span class="text-red-500">*</span></label>
                  <button class="btn-outline text-xs px-3 py-1" (click)="addItem()">
                    <span class="material-icons-round text-sm">add</span>
                    Add Item
                  </button>
                </div>
                <div class="space-y-3">
                  @for (item of poForm.items; track $index) {
                    <div class="flex gap-2 items-end p-3 bg-gray-50 rounded-lg">
                      <div class="flex-1">
                        <label class="form-label text-xs">Item Name/ID</label>
                        <input type="text" class="form-input" [(ngModel)]="item.inventoryItemId" placeholder="Item ID or name" />
                      </div>
                      <div class="w-24">
                        <label class="form-label text-xs">Qty</label>
                        <input type="number" class="form-input" [(ngModel)]="item.quantity" min="1" />
                      </div>
                      <div class="w-28">
                        <label class="form-label text-xs">Unit Cost ($)</label>
                        <input type="number" class="form-input" [(ngModel)]="item.unitCost" min="0" step="0.01" />
                      </div>
                      <div class="w-24">
                        <label class="form-label text-xs">Total</label>
                        <p class="form-input bg-gray-100 font-semibold">{{ (item.quantity * item.unitCost) | currency:'USD':'symbol':'1.2-2' }}</p>
                      </div>
                      <button class="btn-danger text-xs px-2 py-2 mb-0.5" (click)="removeItem($index)" [disabled]="poForm.items.length === 1">
                        <span class="material-icons-round text-sm">delete</span>
                      </button>
                    </div>
                  }
                </div>
                <div class="text-right mt-2 font-semibold text-gray-800">
                  Total: {{ calculateTotal() | currency:'USD':'symbol':'1.2-2' }}
                </div>
              </div>

              <!-- Notes -->
              <div>
                <label class="form-label">Notes</label>
                <textarea class="form-input" rows="3" [(ngModel)]="poForm.notes" placeholder="Additional notes..."></textarea>
              </div>

              @if (formError()) {
                <div class="bg-error-50 text-error-700 text-sm p-3 rounded-lg">{{ formError() }}</div>
              }
            </div>
            <div class="flex justify-end gap-3 p-6 border-t">
              <button class="btn-outline" (click)="closeDialog()" [disabled]="saving()">Cancel</button>
              <button class="btn-primary" (click)="submitPO()" [disabled]="saving()">
                @if (saving()) { <span class="material-icons-round animate-spin text-sm">refresh</span> }
                Create Purchase Order
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Toast -->
      @if (toast()) {
        <div class="fixed bottom-6 right-6 z-50 bg-gray-900 text-white px-5 py-3 rounded-lg shadow-lg flex items-center gap-2">
          <span class="material-icons-round text-green-400 text-sm">check_circle</span>
          {{ toast() }}
        </div>
      }
    </div>
  `,
})
export class PurchaseOrderListComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);

  orders = signal<PurchaseOrder[]>([]);
  suppliers = signal<Supplier[]>([]);
  loading = signal(true);
  showDialog = signal(false);
  saving = signal(false);
  formError = signal('');
  toast = signal('');

  statusFilter = '';

  poForm: {
    supplierId: string;
    notes: string;
    items: Array<{ inventoryItemId: string; quantity: number; unitCost: number }>;
  } = {
    supplierId: '',
    notes: '',
    items: [{ inventoryItemId: '', quantity: 1, unitCost: 0 }],
  };

  ngOnInit() {
    this.loadOrders();
  }

  loadOrders() {
    this.loading.set(true);
    const url = `${environment.apiUrl}/purchase-orders?page=1&limit=20${this.statusFilter ? '&status=' + this.statusFilter : ''}`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        const data = res.data ?? res.purchaseOrders ?? res ?? [];
        this.orders.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: () => {
        this.orders.set([]);
        this.loading.set(false);
      },
    });
  }

  loadSuppliers() {
    this.http.get<any>(`${environment.apiUrl}/suppliers?limit=100`).subscribe({
      next: (res) => {
        const data = res.data ?? res.suppliers ?? res ?? [];
        this.suppliers.set(Array.isArray(data) ? data : []);
      },
      error: () => this.suppliers.set([]),
    });
  }

  viewOrder(id: string) {
    this.router.navigate(['/purchase-orders', id]);
  }

  openCreateDialog() {
    this.poForm = {
      supplierId: '',
      notes: '',
      items: [{ inventoryItemId: '', quantity: 1, unitCost: 0 }],
    };
    this.formError.set('');
    this.loadSuppliers();
    this.showDialog.set(true);
  }

  closeDialog() {
    this.showDialog.set(false);
  }

  addItem() {
    this.poForm.items.push({ inventoryItemId: '', quantity: 1, unitCost: 0 });
  }

  removeItem(index: number) {
    this.poForm.items.splice(index, 1);
  }

  calculateTotal(): number {
    return this.poForm.items.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);
  }

  submitPO() {
    if (!this.poForm.supplierId) {
      this.formError.set('Please select a supplier.');
      return;
    }
    const hasEmptyItem = this.poForm.items.some((i) => !i.inventoryItemId.trim() || i.quantity <= 0 || i.unitCost < 0);
    if (hasEmptyItem) {
      this.formError.set('Please fill in all item fields with valid values.');
      return;
    }
    this.formError.set('');
    this.saving.set(true);

    this.http.post(`${environment.apiUrl}/purchase-orders`, this.poForm).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeDialog();
        this.loadOrders();
        this.showToast('Purchase order created successfully');
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(err?.error?.message ?? 'Failed to create purchase order.');
      },
    });
  }

  statusBadge(status: string): string {
    const map: Record<string, string> = {
      DRAFT: 'badge-neutral',
      SENT: 'badge-info',
      RECEIVED: 'badge-success',
      CANCELLED: 'badge-error',
    };
    return map[status] ?? 'badge-neutral';
  }

  showToast(msg: string) {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(''), 3000);
  }
}
