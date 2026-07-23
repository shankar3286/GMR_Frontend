import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface PurchaseOrderDetail {
  id: string;
  poNumber: string;
  status: string;
  subtotal: number;
  total: number;
  notes?: string;
  createdAt: string;
  supplier: { name: string; phone: string; email?: string; contactPerson?: string };
  createdBy: { firstName: string; lastName: string };
  items: Array<{
    id: string;
    quantity: number;
    unitCost: number;
    total: number;
    inventoryItem: { name: string; sku: string; unit: string };
  }>;
}

@Component({
  selector: 'app-purchase-order-detail',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-container animate-enter">
      <!-- Back -->
      <button class="btn-outline mb-6 flex items-center gap-2" (click)="router.navigate(['/purchase-orders'])">
        <span class="material-icons-round text-sm">arrow_back</span>
        Back to Purchase Orders
      </button>

      @if (loading()) {
        <div class="space-y-4">
          <div class="skeleton h-10 w-64 rounded"></div>
          <div class="skeleton h-48 rounded-xl"></div>
          <div class="skeleton h-64 rounded-xl"></div>
        </div>
      } @else if (po()) {
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div class="flex items-center gap-3">
              <h1 class="text-2xl font-semibold text-primary-800">{{ po()!.poNumber }}</h1>
              <span [class]="'badge ' + statusBadge(po()!.status)">{{ po()!.status }}</span>
            </div>
            <p class="text-sm text-gray-500 mt-1">Created {{ po()!.createdAt | date:'longDate' }}</p>
          </div>
          <!-- Status Actions -->
          <div class="flex gap-2">
            @if (po()!.status === 'DRAFT') {
              <button class="btn-primary" (click)="updateStatus('SENT')" [disabled]="actionLoading()">
                @if (actionLoading()) { <span class="material-icons-round animate-spin text-sm">refresh</span> }
                <span class="material-icons-round text-sm">send</span>
                Send to Supplier
              </button>
            }
            @if (po()!.status === 'SENT') {
              <button class="btn-primary" (click)="updateStatus('RECEIVED')" [disabled]="actionLoading()">
                @if (actionLoading()) { <span class="material-icons-round animate-spin text-sm">refresh</span> }
                <span class="material-icons-round text-sm">inventory</span>
                Mark Received
              </button>
              <button class="btn-danger" (click)="updateStatus('CANCELLED')" [disabled]="actionLoading()">
                <span class="material-icons-round text-sm">cancel</span>
                Cancel
              </button>
            }
            @if (po()!.status === 'RECEIVED') {
              <span class="flex items-center gap-1 text-success-700 font-medium text-sm">
                <span class="material-icons-round text-sm">check_circle</span>
                Order Received
              </span>
            }
            @if (po()!.status === 'CANCELLED') {
              <span class="flex items-center gap-1 text-error-700 font-medium text-sm">
                <span class="material-icons-round text-sm">cancel</span>
                Order Cancelled
              </span>
            }
          </div>
        </div>

        @if (actionError()) {
          <div class="bg-error-50 text-error-700 text-sm p-3 rounded-lg mb-4">{{ actionError() }}</div>
        }

        <!-- Info Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <!-- Supplier Info -->
          <div class="card">
            <h2 class="section-title mb-3">Supplier Information</h2>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-gray-500">Name</span>
                <span class="font-medium text-gray-800">{{ po()!.supplier.name }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Phone</span>
                <span class="font-medium text-gray-800">{{ po()!.supplier.phone }}</span>
              </div>
              @if (po()!.supplier.email) {
                <div class="flex justify-between">
                  <span class="text-gray-500">Email</span>
                  <span class="font-medium text-gray-800">{{ po()!.supplier.email }}</span>
                </div>
              }
              @if (po()!.supplier.contactPerson) {
                <div class="flex justify-between">
                  <span class="text-gray-500">Contact Person</span>
                  <span class="font-medium text-gray-800">{{ po()!.supplier.contactPerson }}</span>
                </div>
              }
            </div>
          </div>

          <!-- Order Info -->
          <div class="card">
            <h2 class="section-title mb-3">Order Information</h2>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-gray-500">Created By</span>
                <span class="font-medium text-gray-800">{{ po()!.createdBy.firstName }} {{ po()!.createdBy.lastName }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Created Date</span>
                <span class="font-medium text-gray-800">{{ po()!.createdAt | date:'mediumDate' }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Status</span>
                <span [class]="'badge ' + statusBadge(po()!.status)">{{ po()!.status }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Items Table -->
        <div class="card mb-6">
          <h2 class="section-title mb-4">Order Items</h2>
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-primary-50 text-primary-800">
                <tr>
                  <th class="px-4 py-3 text-left font-semibold">Item Name</th>
                  <th class="px-4 py-3 text-left font-semibold">SKU</th>
                  <th class="px-4 py-3 text-center font-semibold">Qty</th>
                  <th class="px-4 py-3 text-right font-semibold">Unit Cost</th>
                  <th class="px-4 py-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (item of po()!.items; track item.id) {
                  <tr class="hover:bg-gray-50">
                    <td class="px-4 py-3 font-medium text-gray-900">{{ item.inventoryItem.name }}</td>
                    <td class="px-4 py-3 text-gray-500 font-mono text-xs">{{ item.inventoryItem.sku }}</td>
                    <td class="px-4 py-3 text-center text-gray-800">{{ item.quantity }} {{ item.inventoryItem.unit }}</td>
                    <td class="px-4 py-3 text-right text-gray-800">{{ item.unitCost | currency:'USD':'symbol':'1.2-2' }}</td>
                    <td class="px-4 py-3 text-right font-semibold text-gray-900">{{ item.total | currency:'USD':'symbol':'1.2-2' }}</td>
                  </tr>
                }
                @empty {
                  <tr>
                    <td colspan="5" class="px-4 py-8 text-center text-gray-400">No items found</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Summary -->
          <div class="flex justify-end mt-4 pt-4 border-t">
            <div class="space-y-2 text-sm w-64">
              <div class="flex justify-between">
                <span class="text-gray-500">Subtotal</span>
                <span class="font-medium">{{ po()!.subtotal | currency:'USD':'symbol':'1.2-2' }}</span>
              </div>
              <div class="flex justify-between text-base font-bold border-t pt-2">
                <span>Total</span>
                <span class="text-primary-800">{{ po()!.total | currency:'USD':'symbol':'1.2-2' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Notes -->
        @if (po()!.notes) {
          <div class="card">
            <h2 class="section-title mb-2">Notes</h2>
            <p class="text-gray-700 whitespace-pre-line text-sm">{{ po()!.notes }}</p>
          </div>
        }
      } @else {
        <div class="card text-center py-12">
          <span class="material-icons-round text-5xl text-gray-300 block mb-2">error_outline</span>
          <p class="text-gray-500">Purchase order not found.</p>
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
export class PurchaseOrderDetailComponent implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  router = inject(Router);

  po = signal<PurchaseOrderDetail | null>(null);
  loading = signal(true);
  actionLoading = signal(false);
  actionError = signal('');
  toast = signal('');

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.loadPO(id);
  }

  loadPO(id: string) {
    this.loading.set(true);
    this.http.get<any>(`${environment.apiUrl}/purchase-orders/${id}`).subscribe({
      next: (res) => {
        this.po.set(res.data ?? res);
        this.loading.set(false);
      },
      error: () => {
        this.po.set(null);
        this.loading.set(false);
      },
    });
  }

  updateStatus(status: string) {
    const current = this.po();
    if (!current) return;
    this.actionLoading.set(true);
    this.actionError.set('');
    this.http.put(`${environment.apiUrl}/purchase-orders/${current.id}/status`, { status }).subscribe({
      next: () => {
        this.actionLoading.set(false);
        this.loadPO(current.id);
        this.showToast(`Status updated to ${status}`);
      },
      error: (err) => {
        this.actionLoading.set(false);
        this.actionError.set(err?.error?.message ?? 'Failed to update status.');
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
