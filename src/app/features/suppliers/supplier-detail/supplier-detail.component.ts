import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface Supplier {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  contactPerson?: string;
  notes?: string;
  createdAt: string;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  status: string;
  total: number;
  createdAt: string;
  supplier: { id: string; name: string };
}

@Component({
  selector: 'app-supplier-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container animate-enter">
      <!-- Back -->
      <button class="btn-outline mb-6 flex items-center gap-2" (click)="router.navigate(['/suppliers'])">
        <span class="material-icons-round text-sm">arrow_back</span>
        Back to Suppliers
      </button>

      @if (loading()) {
        <div class="space-y-4">
          <div class="skeleton h-10 w-64 rounded"></div>
          <div class="skeleton h-48 rounded-xl"></div>
        </div>
      } @else if (supplier()) {
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 class="text-2xl font-semibold text-primary-800">{{ supplier()!.name }}</h1>
            <p class="text-sm text-gray-500 mt-1">{{ supplier()!.phone }}{{ supplier()!.email ? ' · ' + supplier()!.email : '' }}</p>
          </div>
          <button class="btn-secondary" (click)="toggleEdit()">
            <span class="material-icons-round text-sm">{{ editing() ? 'close' : 'edit' }}</span>
            {{ editing() ? 'Cancel Edit' : 'Edit Supplier' }}
          </button>
        </div>

        <!-- Edit Form -->
        @if (editing()) {
          <div class="card mb-6">
            <h2 class="section-title mb-4">Edit Supplier</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="form-label">Name <span class="text-red-500">*</span></label>
                <input type="text" class="form-input" [(ngModel)]="editForm.name" />
              </div>
              <div>
                <label class="form-label">Phone <span class="text-red-500">*</span></label>
                <input type="tel" class="form-input" [(ngModel)]="editForm.phone" />
              </div>
              <div>
                <label class="form-label">Contact Person</label>
                <input type="text" class="form-input" [(ngModel)]="editForm.contactPerson" />
              </div>
              <div>
                <label class="form-label">Email</label>
                <input type="email" class="form-input" [(ngModel)]="editForm.email" />
              </div>
              <div class="md:col-span-2">
                <label class="form-label">Address</label>
                <input type="text" class="form-input" [(ngModel)]="editForm.address" />
              </div>
              <div class="md:col-span-2">
                <label class="form-label">Notes</label>
                <textarea class="form-input" rows="3" [(ngModel)]="editForm.notes"></textarea>
              </div>
            </div>
            @if (saveError()) {
              <div class="bg-error-50 text-error-700 text-sm p-3 rounded-lg mt-4">{{ saveError() }}</div>
            }
            <div class="flex justify-end gap-3 mt-4">
              <button class="btn-outline" (click)="toggleEdit()">Cancel</button>
              <button class="btn-primary" (click)="saveEdit()" [disabled]="saving()">
                @if (saving()) { <span class="material-icons-round animate-spin text-sm">refresh</span> }
                Save Changes
              </button>
            </div>
          </div>
        }

        <!-- Info Card -->
        <div class="card mb-6">
          <h2 class="section-title mb-4">Supplier Information</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="space-y-4">
              <div>
                <p class="text-xs text-gray-400 uppercase tracking-wider mb-1">Contact Person</p>
                <p class="font-medium text-gray-800">{{ supplier()!.contactPerson || '—' }}</p>
              </div>
              <div>
                <p class="text-xs text-gray-400 uppercase tracking-wider mb-1">Phone</p>
                <p class="font-medium text-gray-800">{{ supplier()!.phone }}</p>
              </div>
              <div>
                <p class="text-xs text-gray-400 uppercase tracking-wider mb-1">Email</p>
                <p class="font-medium text-gray-800">{{ supplier()!.email || '—' }}</p>
              </div>
            </div>
            <div class="space-y-4">
              <div>
                <p class="text-xs text-gray-400 uppercase tracking-wider mb-1">Address</p>
                <p class="font-medium text-gray-800">{{ supplier()!.address || '—' }}</p>
              </div>
              <div>
                <p class="text-xs text-gray-400 uppercase tracking-wider mb-1">Member Since</p>
                <p class="font-medium text-gray-800">{{ supplier()!.createdAt | date:'longDate' }}</p>
              </div>
            </div>
            @if (supplier()!.notes) {
              <div class="md:col-span-2">
                <p class="text-xs text-gray-400 uppercase tracking-wider mb-1">Notes</p>
                <p class="text-gray-800 whitespace-pre-line">{{ supplier()!.notes }}</p>
              </div>
            }
          </div>
        </div>

        <!-- Purchase Orders -->
        <div class="card">
          <h2 class="section-title mb-4">Recent Purchase Orders</h2>
          @if (poLoading()) {
            <div class="space-y-2">
              @for (i of [1,2,3]; track i) {
                <div class="skeleton h-10 rounded"></div>
              }
            </div>
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full text-sm">
                <thead class="bg-primary-50 text-primary-800">
                  <tr>
                    <th class="px-4 py-2 text-left font-semibold">PO Number</th>
                    <th class="px-4 py-2 text-left font-semibold">Status</th>
                    <th class="px-4 py-2 text-left font-semibold">Total</th>
                    <th class="px-4 py-2 text-left font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  @for (po of supplierPOs(); track po.id) {
                    <tr class="hover:bg-gray-50">
                      <td class="px-4 py-2 font-medium text-primary-800">{{ po.poNumber }}</td>
                      <td class="px-4 py-2">
                        <span [class]="'badge ' + poStatusBadge(po.status)">{{ po.status }}</span>
                      </td>
                      <td class="px-4 py-2 font-medium">{{ po.total | currency:'USD':'symbol':'1.2-2' }}</td>
                      <td class="px-4 py-2 text-gray-500">{{ po.createdAt | date:'mediumDate' }}</td>
                    </tr>
                  }
                  @empty {
                    <tr>
                      <td colspan="4" class="px-4 py-8 text-center text-gray-400">
                        No purchase orders found for this supplier
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else {
        <div class="card text-center py-12">
          <span class="material-icons-round text-5xl text-gray-300 block mb-2">error_outline</span>
          <p class="text-gray-500">Supplier not found.</p>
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
export class SupplierDetailComponent implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  router = inject(Router);

  supplier = signal<Supplier | null>(null);
  loading = signal(true);
  editing = signal(false);
  saving = signal(false);
  saveError = signal('');
  toast = signal('');
  poLoading = signal(true);
  supplierPOs = signal<PurchaseOrder[]>([]);

  editForm = {
    name: '',
    phone: '',
    contactPerson: '',
    email: '',
    address: '',
    notes: '',
  };

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.loadSupplier(id);
    this.loadPOs(id);
  }

  loadSupplier(id: string) {
    this.loading.set(true);
    this.http.get<any>(`${environment.apiUrl}/suppliers/${id}`).subscribe({
      next: (res) => {
        const s = res.data ?? res;
        this.supplier.set(s);
        this.loading.set(false);
      },
      error: () => {
        this.supplier.set(null);
        this.loading.set(false);
      },
    });
  }

  loadPOs(supplierId: string) {
    this.poLoading.set(true);
    this.http.get<any>(`${environment.apiUrl}/purchase-orders?page=1&limit=20`).subscribe({
      next: (res) => {
        const list: PurchaseOrder[] = res.data ?? res.purchaseOrders ?? res ?? [];
        const s = this.supplier();
        const filtered = Array.isArray(list)
          ? list.filter((po) => po.supplier?.id === supplierId || po.supplier?.name === s?.name)
          : [];
        this.supplierPOs.set(filtered);
        this.poLoading.set(false);
      },
      error: () => {
        this.supplierPOs.set([]);
        this.poLoading.set(false);
      },
    });
  }

  toggleEdit() {
    const s = this.supplier();
    if (!this.editing() && s) {
      this.editForm = {
        name: s.name,
        phone: s.phone,
        contactPerson: s.contactPerson ?? '',
        email: s.email ?? '',
        address: s.address ?? '',
        notes: s.notes ?? '',
      };
    }
    this.editing.set(!this.editing());
    this.saveError.set('');
  }

  saveEdit() {
    if (!this.editForm.name.trim() || !this.editForm.phone.trim()) {
      this.saveError.set('Name and phone are required.');
      return;
    }
    this.saving.set(true);
    const s = this.supplier()!;
    this.http.put(`${environment.apiUrl}/suppliers/${s.id}`, this.editForm).subscribe({
      next: () => {
        this.saving.set(false);
        this.editing.set(false);
        this.loadSupplier(s.id);
        this.showToast('Supplier updated successfully');
      },
      error: (err) => {
        this.saving.set(false);
        this.saveError.set(err?.error?.message ?? 'Failed to save changes.');
      },
    });
  }

  poStatusBadge(status: string): string {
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
