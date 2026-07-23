import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { GridModule, PageService, SortService, FilterService, ToolbarService } from '@syncfusion/ej2-angular-grids';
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

@Component({
  selector: 'app-supplier-list',
  standalone: true,
  imports: [CommonModule, FormsModule, GridModule],
  providers: [PageService, SortService, FilterService, ToolbarService],
  template: `
    <div class="page-container animate-enter">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 class="text-2xl font-semibold text-primary-800">Suppliers</h1>
          <p class="text-sm text-gray-500 mt-1">Manage your supplier directory</p>
        </div>
        <button class="btn-primary" (click)="openCreateDialog()">
          <span class="material-icons-round text-xl">add</span>
          Add Supplier
        </button>
      </div>

      <!-- Search -->
      <div class="card mb-6">
        <div class="flex gap-3 items-center">
          <span class="material-icons-round text-gray-400">search</span>
          <input
            type="text"
            placeholder="Search suppliers by name, phone or email..."
            class="form-input flex-1"
            [(ngModel)]="searchTerm"
            (input)="onSearch()"
          />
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
            [dataSource]="suppliers()"
            [allowPaging]="true"
            [pageSettings]="{ pageSize: 20 }"
            [allowSorting]="true"
            cssClass="e-grid-compact">
            <e-columns>
              <e-column field="name" headerText="Name" width="200">
                <ng-template #template let-data>
                  <button
                    class="font-medium text-primary-700 hover:underline text-left"
                    (click)="viewSupplier(data.id)">
                    {{ data.name }}
                  </button>
                </ng-template>
              </e-column>
              <e-column field="contactPerson" headerText="Contact Person" width="150">
                <ng-template #template let-data>
                  <span class="text-gray-600">{{ data.contactPerson || '—' }}</span>
                </ng-template>
              </e-column>
              <e-column field="phone" headerText="Phone" width="130">
                <ng-template #template let-data>
                  <span class="text-gray-600">{{ data.phone }}</span>
                </ng-template>
              </e-column>
              <e-column field="email" headerText="Email" width="180">
                <ng-template #template let-data>
                  <span class="text-gray-600">{{ data.email || '—' }}</span>
                </ng-template>
              </e-column>
              <e-column field="address" headerText="Address" width="200">
                <ng-template #template let-data>
                  <span class="text-gray-600 truncate block max-w-xs">{{ data.address || '—' }}</span>
                </ng-template>
              </e-column>
              <e-column field="createdAt" headerText="Date" width="120">
                <ng-template #template let-data>
                  <span class="text-gray-600">{{ data.createdAt | date:'dd MMM yy' }}</span>
                </ng-template>
              </e-column>
              <e-column headerText="Actions" width="140" [allowSorting]="false">
                <ng-template #template let-data>
                  <div class="flex gap-2">
                    <button class="btn-outline text-xs px-3 py-1" (click)="viewSupplier(data.id)">
                      <span class="material-icons-round text-sm">visibility</span>
                      View
                    </button>
                    <button class="btn-secondary text-xs px-3 py-1" (click)="openEditDialog(data)">
                      <span class="material-icons-round text-sm">edit</span>
                      Edit
                    </button>
                  </div>
                </ng-template>
              </e-column>
            </e-columns>
          </ejs-grid>
        }
      </div>

      <!-- Dialog -->
      @if (showDialog()) {
        <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between p-6 border-b">
              <h2 class="text-lg font-semibold text-gray-900">
                {{ editingSupplier() ? 'Edit Supplier' : 'Add Supplier' }}
              </h2>
              <button class="text-gray-400 hover:text-gray-600" (click)="closeDialog()">
                <span class="material-icons-round">close</span>
              </button>
            </div>
            <div class="p-6 space-y-4">
              <div>
                <label class="form-label">Name <span class="text-red-500">*</span></label>
                <input type="text" class="form-input" [(ngModel)]="formData.name" placeholder="Supplier name" />
              </div>
              <div>
                <label class="form-label">Phone <span class="text-red-500">*</span></label>
                <input type="tel" class="form-input" [(ngModel)]="formData.phone" placeholder="+1234567890" />
              </div>
              <div>
                <label class="form-label">Contact Person</label>
                <input type="text" class="form-input" [(ngModel)]="formData.contactPerson" placeholder="Primary contact name" />
              </div>
              <div>
                <label class="form-label">Email</label>
                <input type="email" class="form-input" [(ngModel)]="formData.email" placeholder="supplier@example.com" />
              </div>
              <div>
                <label class="form-label">Address</label>
                <input type="text" class="form-input" [(ngModel)]="formData.address" placeholder="Street address" />
              </div>
              <div>
                <label class="form-label">Notes</label>
                <textarea class="form-input" rows="3" [(ngModel)]="formData.notes" placeholder="Additional notes..."></textarea>
              </div>

              @if (formError()) {
                <div class="bg-error-50 text-error-700 text-sm p-3 rounded-lg">{{ formError() }}</div>
              }
            </div>
            <div class="flex justify-end gap-3 p-6 border-t">
              <button class="btn-outline" (click)="closeDialog()" [disabled]="saving()">Cancel</button>
              <button class="btn-primary" (click)="saveSupplier()" [disabled]="saving()">
                @if (saving()) {
                  <span class="material-icons-round animate-spin text-sm">refresh</span>
                }
                {{ editingSupplier() ? 'Update' : 'Create' }} Supplier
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
export class SupplierListComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);

  suppliers = signal<Supplier[]>([]);
  loading = signal(true);
  showDialog = signal(false);
  editingSupplier = signal<Supplier | null>(null);
  saving = signal(false);
  formError = signal('');
  toast = signal('');

  searchTerm = '';

  formData = {
    name: '',
    phone: '',
    contactPerson: '',
    email: '',
    address: '',
    notes: '',
  };

  ngOnInit() {
    this.loadSuppliers();
  }

  loadSuppliers(search = '') {
    this.loading.set(true);
    const url = `${environment.apiUrl}/suppliers?page=1&limit=20${search ? '&search=' + encodeURIComponent(search) : ''}`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        const data = res.data ?? res.suppliers ?? res ?? [];
        this.suppliers.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: () => {
        this.suppliers.set([]);
        this.loading.set(false);
      },
    });
  }

  onSearch() {
    this.loadSuppliers(this.searchTerm);
  }

  viewSupplier(id: string) {
    this.router.navigate(['/suppliers', id]);
  }

  openCreateDialog() {
    this.editingSupplier.set(null);
    this.formData = { name: '', phone: '', contactPerson: '', email: '', address: '', notes: '' };
    this.formError.set('');
    this.showDialog.set(true);
  }

  openEditDialog(supplier: Supplier) {
    this.editingSupplier.set(supplier);
    this.formData = {
      name: supplier.name,
      phone: supplier.phone,
      contactPerson: supplier.contactPerson ?? '',
      email: supplier.email ?? '',
      address: supplier.address ?? '',
      notes: supplier.notes ?? '',
    };
    this.formError.set('');
    this.showDialog.set(true);
  }

  closeDialog() {
    this.showDialog.set(false);
    this.editingSupplier.set(null);
  }

  saveSupplier() {
    if (!this.formData.name.trim()) {
      this.formError.set('Supplier name is required.');
      return;
    }
    if (!this.formData.phone.trim()) {
      this.formError.set('Phone number is required.');
      return;
    }
    this.formError.set('');
    this.saving.set(true);

    const editing = this.editingSupplier();
    const request$ = editing
      ? this.http.put(`${environment.apiUrl}/suppliers/${editing.id}`, this.formData)
      : this.http.post(`${environment.apiUrl}/suppliers`, this.formData);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.closeDialog();
        this.loadSuppliers(this.searchTerm);
        this.showToast(editing ? 'Supplier updated successfully' : 'Supplier created successfully');
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(err?.error?.message ?? 'An error occurred. Please try again.');
      },
    });
  }

  showToast(msg: string) {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(''), 3000);
  }
}
