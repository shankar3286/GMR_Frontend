import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface QuotationItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  type: string;
}

interface Quotation {
  id: string;
  status: string;
  subtotal: number;
  taxAmount: number;
  taxRate: number;
  total: number;
  validUntil: string;
  createdAt: string;
  items: QuotationItem[];
  reception: {
    id: string;
    vehicle: { plateNumber: string; make: string; model: string; year: number };
    customer: { name: string; phone: string; email?: string };
  };
}

@Component({
  selector: 'app-quotation-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="page-container">

      <!-- Loading Skeleton -->
      @if (loading()) {
        <div class="space-y-4">
          <div class="skeleton h-10 w-72 rounded"></div>
          <div class="grid grid-cols-2 gap-4">
            @for (c of [1,2]; track c) {
              <div class="card p-6 space-y-3">
                <div class="skeleton h-5 w-32 rounded"></div>
                <div class="skeleton h-4 w-full rounded"></div>
                <div class="skeleton h-4 w-3/4 rounded"></div>
              </div>
            }
          </div>
          <div class="card p-6 space-y-3">
            <div class="skeleton h-5 w-28 rounded"></div>
            @for (r of [1,2,3]; track r) {
              <div class="skeleton h-10 w-full rounded"></div>
            }
          </div>
        </div>
      }

      <!-- Error State -->
      @if (!loading() && error()) {
        <div class="card p-12 flex flex-col items-center gap-4 text-center">
          <span class="material-icons-round text-5xl text-error-700">error_outline</span>
          <h2 class="text-lg font-semibold text-error-700">Failed to load quotation</h2>
          <p class="text-neutral-500">{{ error() }}</p>
          <button class="btn-primary" (click)="loadQuotation()">Retry</button>
        </div>
      }

      @if (!loading() && !error() && quotation()) {
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
          <div class="flex items-start gap-4">
            <button class="btn-outline flex items-center gap-1 mt-1" (click)="goBack()">
              <span class="material-icons-round text-lg">arrow_back</span>
              Back
            </button>
            <div>
              <div class="flex items-center gap-3 flex-wrap">
                <h1 class="section-title mb-0">Quotation</h1>
                <span [class]="getStatusBadge(quotation()!.status)">{{ quotation()!.status }}</span>
                @if (isExpired(quotation()!.validUntil) && quotation()!.status !== 'APPROVED' && quotation()!.status !== 'REJECTED') {
                  <span class="badge badge-error">EXPIRED</span>
                }
              </div>
              <p class="section-subtitle mt-0">
                #{{ quotation()!.id.slice(0, 8).toUpperCase() }}
                &middot; Created {{ formatDate(quotation()!.createdAt) }}
                &middot; Valid until
                <span [class]="isExpired(quotation()!.validUntil) ? 'text-error-700 font-medium' : ''">
                  {{ formatDate(quotation()!.validUntil) }}
                </span>
              </p>
            </div>
          </div>
        </div>

        <!-- Toast -->
        @if (toastMessage()) {
          <div
            class="mb-4 flex items-center gap-3 p-3 rounded-lg"
            [class]="toastType() === 'success' ? 'bg-success-50 text-success-700' : 'bg-error-50 text-error-700'"
          >
            <span class="material-icons-round text-lg">
              {{ toastType() === 'success' ? 'check_circle' : 'error' }}
            </span>
            <span class="text-sm font-medium">{{ toastMessage() }}</span>
          </div>
        }

        <!-- Vehicle & Customer Info Cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <!-- Vehicle Info -->
          <div class="card p-6">
            <div class="flex items-center gap-2 mb-4">
              <span class="material-icons-round text-primary-800">directions_car</span>
              <h2 class="font-semibold text-neutral-800">Vehicle</h2>
            </div>
            <dl class="space-y-3">
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Plate Number</dt>
                <dd class="font-mono font-semibold text-primary-800">
                  {{ quotation()!.reception.vehicle.plateNumber }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Make &amp; Model</dt>
                <dd class="font-medium">
                  {{ quotation()!.reception.vehicle.make }} {{ quotation()!.reception.vehicle.model }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Year</dt>
                <dd>{{ quotation()!.reception.vehicle.year }}</dd>
              </div>
            </dl>
          </div>

          <!-- Customer Info -->
          <div class="card p-6">
            <div class="flex items-center gap-2 mb-4">
              <span class="material-icons-round text-primary-800">person</span>
              <h2 class="font-semibold text-neutral-800">Customer</h2>
            </div>
            <dl class="space-y-3">
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Name</dt>
                <dd class="font-medium">{{ quotation()!.reception.customer.name }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Phone</dt>
                <dd>{{ quotation()!.reception.customer.phone }}</dd>
              </div>
              @if (quotation()!.reception.customer.email) {
                <div class="flex justify-between">
                  <dt class="text-sm text-neutral-500">Email</dt>
                  <dd>{{ quotation()!.reception.customer.email }}</dd>
                </div>
              }
            </dl>
          </div>
        </div>

        <!-- Line Items Table -->
        <div class="card mb-6 overflow-hidden">
          <div class="px-6 py-4 border-b border-neutral-100 flex items-center gap-2">
            <span class="material-icons-round text-primary-800">list_alt</span>
            <h2 class="font-semibold text-neutral-800">Line Items</h2>
            <span class="ml-auto badge badge-neutral">{{ quotation()!.items.length }} items</span>
          </div>

          @if (quotation()!.items.length === 0) {
            <div class="p-8 text-center text-neutral-400">
              <span class="material-icons-round text-4xl mb-2">inbox</span>
              <p>No line items added yet.</p>
            </div>
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full text-sm">
                <thead class="bg-neutral-50 text-neutral-500 text-left">
                  <tr>
                    <th class="px-4 py-3 font-medium">Description</th>
                    <th class="px-4 py-3 font-medium">Type</th>
                    <th class="px-4 py-3 font-medium text-right">Qty</th>
                    <th class="px-4 py-3 font-medium text-right">Unit Price</th>
                    <th class="px-4 py-3 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-neutral-100">
                  @for (item of quotation()!.items; track item.id) {
                    <tr class="hover:bg-neutral-50">
                      <td class="px-4 py-3 font-medium">{{ item.description }}</td>
                      <td class="px-4 py-3">
                        <span class="badge badge-neutral text-xs">{{ item.type }}</span>
                      </td>
                      <td class="px-4 py-3 text-right">{{ item.quantity }}</td>
                      <td class="px-4 py-3 text-right">{{ formatCurrency(item.unitPrice) }}</td>
                      <td class="px-4 py-3 text-right font-semibold">{{ formatCurrency(item.total) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <!-- Financial Summary -->
        <div class="card p-6 mb-6">
          <div class="flex items-center gap-2 mb-4">
            <span class="material-icons-round text-primary-800">calculate</span>
            <h2 class="font-semibold text-neutral-800">Financial Summary</h2>
          </div>
          <div class="max-w-sm ml-auto space-y-3">
            <div class="flex justify-between text-sm">
              <span class="text-neutral-500">Subtotal</span>
              <span>{{ formatCurrency(quotation()!.subtotal) }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span class="text-neutral-500">
                Tax
                @if (quotation()!.taxRate) {
                  ({{ quotation()!.taxRate }}%)
                }
              </span>
              <span>{{ formatCurrency(quotation()!.taxAmount) }}</span>
            </div>
            <div class="flex justify-between font-semibold text-base border-t border-neutral-200 pt-3">
              <span>Total</span>
              <span class="text-primary-800 text-lg">{{ formatCurrency(quotation()!.total) }}</span>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="card p-6">
          <h2 class="font-semibold text-neutral-800 mb-4">Actions</h2>

          <div class="flex flex-wrap gap-3 items-center">
            @if (quotation()!.status === 'DRAFT' || quotation()!.status === 'SENT') {
              <button
                class="btn-primary flex items-center gap-2"
                [disabled]="processingAction()"
                (click)="approveQuotation()"
              >
                @if (processingAction() === 'approve') {
                  <span class="material-icons-round text-lg animate-spin">refresh</span>
                  Approving...
                } @else {
                  <span class="material-icons-round text-lg">thumb_up</span>
                  Approve
                }
              </button>

              <button
                class="btn-danger flex items-center gap-2"
                [disabled]="processingAction()"
                (click)="rejectQuotation()"
              >
                @if (processingAction() === 'reject') {
                  <span class="material-icons-round text-lg animate-spin">refresh</span>
                  Rejecting...
                } @else {
                  <span class="material-icons-round text-lg">thumb_down</span>
                  Reject
                }
              </button>
            }

            @if (quotation()!.status === 'APPROVED') {
              <div class="flex items-center gap-2 text-success-700">
                <span class="material-icons-round">check_circle</span>
                <span class="font-medium">Quotation Approved</span>
              </div>
              <button class="btn-primary flex items-center gap-2" (click)="createJobOrder()">
                <span class="material-icons-round text-lg">work</span>
                Create Job Order
              </button>
            }

            @if (quotation()!.status === 'REJECTED') {
              <div class="flex items-center gap-2 text-error-700">
                <span class="material-icons-round">cancel</span>
                <span class="font-medium">Quotation Rejected</span>
              </div>
            }

            @if (quotation()!.status === 'EXPIRED') {
              <div class="flex items-center gap-2 text-neutral-500">
                <span class="material-icons-round">schedule</span>
                <span class="font-medium">Quotation Expired</span>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class QuotationDetailComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly quotationId = this.route.snapshot.paramMap.get('id') ?? '';

  quotation = signal<Quotation | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);
  processingAction = signal<'approve' | 'reject' | null>(null);
  toastMessage = signal<string | null>(null);
  toastType = signal<'success' | 'error'>('success');

  ngOnInit(): void {
    this.loadQuotation();
  }

  loadQuotation(): void {
    this.loading.set(true);
    this.error.set(null);

    this.http
      .get<Quotation>(`${environment.apiUrl}/quotations/${this.quotationId}`)
      .subscribe({
        next: (data) => {
          this.quotation.set(data);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(err?.error?.message ?? 'Could not load quotation details.');
          this.loading.set(false);
        },
      });
  }

  approveQuotation(): void {
    this.processingAction.set('approve');

    this.http
      .put<Quotation>(`${environment.apiUrl}/quotations/${this.quotationId}/status`, {
        status: 'APPROVED',
      })
      .subscribe({
        next: (updated) => {
          this.quotation.set(updated);
          this.processingAction.set(null);
          this.showToast('Quotation approved successfully.', 'success');
        },
        error: (err) => {
          this.processingAction.set(null);
          this.showToast(err?.error?.message ?? 'Failed to approve quotation.', 'error');
        },
      });
  }

  rejectQuotation(): void {
    this.processingAction.set('reject');

    this.http
      .put<Quotation>(`${environment.apiUrl}/quotations/${this.quotationId}/status`, {
        status: 'REJECTED',
      })
      .subscribe({
        next: (updated) => {
          this.quotation.set(updated);
          this.processingAction.set(null);
          this.showToast('Quotation rejected.', 'success');
        },
        error: (err) => {
          this.processingAction.set(null);
          this.showToast(err?.error?.message ?? 'Failed to reject quotation.', 'error');
        },
      });
  }

  createJobOrder(): void {
    // Navigate to job order creation, passing the quotation id as context
    this.router.navigate(['/job-orders/new'], {
      queryParams: { quotationId: this.quotationId },
    });
  }

  goBack(): void {
    this.router.navigate(['/quotations']);
  }

  getStatusBadge(status: string): string {
    const map: Record<string, string> = {
      DRAFT: 'badge badge-neutral',
      SENT: 'badge badge-info',
      APPROVED: 'badge badge-success',
      REJECTED: 'badge badge-error',
      EXPIRED: 'badge badge-neutral',
    };
    return map[status] ?? 'badge badge-neutral';
  }

  formatCurrency(value: number): string {
    if (value == null) return '—';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  isExpired(dateStr: string): boolean {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date();
  }

  private showToast(message: string, type: 'success' | 'error'): void {
    this.toastMessage.set(message);
    this.toastType.set(type);
    setTimeout(() => this.toastMessage.set(null), 4000);
  }
}
