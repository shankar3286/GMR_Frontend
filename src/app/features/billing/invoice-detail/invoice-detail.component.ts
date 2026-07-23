import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface InvoiceDetail {
  id: string;
  invoiceNumber: string;
  status: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  amountPaid: number;
  dueDate: string;
  createdAt: string;
  notes?: string;
  reception: {
    id: string;
    vehicle: { plateNumber: string; make: string; model: string; year: number; color: string };
    customer: { name: string; phone: string; email?: string };
  };
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
    type: string;
  }>;
  payments: Array<{
    id: string;
    amount: number;
    method: string;
    paidAt: string;
    reference?: string;
    notes?: string;
  }>;
}

@Component({
  selector: 'app-invoice-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container animate-enter">
      <!-- Back -->
      <button class="btn-outline mb-6 flex items-center gap-2" (click)="router.navigate(['/billing/invoices'])">
        <span class="material-icons-round text-sm">arrow_back</span>
        Back to Invoices
      </button>

      @if (loading()) {
        <div class="space-y-4">
          <div class="skeleton h-10 w-80 rounded"></div>
          <div class="skeleton h-48 rounded-xl"></div>
          <div class="skeleton h-64 rounded-xl"></div>
        </div>
      } @else if (invoice()) {
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div class="flex items-center gap-3 flex-wrap">
            <h1 class="text-2xl font-semibold text-primary-800">Invoice {{ invoice()!.invoiceNumber }}</h1>
            <span [class]="'badge ' + statusBadge(invoice()!.status)">{{ invoice()!.status }}</span>
          </div>
          <button class="btn-outline flex items-center gap-2" (click)="downloadPDF()">
            <span class="material-icons-round text-sm">download</span>
            Download PDF
          </button>
        </div>

        <!-- Vehicle & Customer Cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div class="card">
            <h2 class="section-title mb-3">Vehicle Information</h2>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-gray-500">Plate Number</span>
                <span class="font-mono font-bold text-gray-900">{{ invoice()!.reception.vehicle.plateNumber }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Make / Model</span>
                <span class="font-medium text-gray-800">{{ invoice()!.reception.vehicle.make }} {{ invoice()!.reception.vehicle.model }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Year</span>
                <span class="font-medium text-gray-800">{{ invoice()!.reception.vehicle.year }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Color</span>
                <span class="font-medium text-gray-800">{{ invoice()!.reception.vehicle.color }}</span>
              </div>
            </div>
          </div>
          <div class="card">
            <h2 class="section-title mb-3">Customer Information</h2>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-gray-500">Name</span>
                <span class="font-medium text-gray-800">{{ invoice()!.reception.customer.name }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Phone</span>
                <span class="font-medium text-gray-800">{{ invoice()!.reception.customer.phone }}</span>
              </div>
              @if (invoice()!.reception.customer.email) {
                <div class="flex justify-between">
                  <span class="text-gray-500">Email</span>
                  <span class="font-medium text-gray-800">{{ invoice()!.reception.customer.email }}</span>
                </div>
              }
              <div class="flex justify-between">
                <span class="text-gray-500">Invoice Date</span>
                <span class="font-medium text-gray-800">{{ invoice()!.createdAt | date:'mediumDate' }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Due Date</span>
                <span class="font-medium text-gray-800">{{ invoice()!.dueDate | date:'mediumDate' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Line Items -->
        <div class="card mb-6">
          <h2 class="section-title mb-4">Line Items</h2>
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-primary-50 text-primary-800">
                <tr>
                  <th class="px-4 py-3 text-left font-semibold">Description</th>
                  <th class="px-4 py-3 text-left font-semibold">Type</th>
                  <th class="px-4 py-3 text-center font-semibold">Qty</th>
                  <th class="px-4 py-3 text-right font-semibold">Unit Price</th>
                  <th class="px-4 py-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (item of invoice()!.items; track $index) {
                  <tr class="hover:bg-gray-50">
                    <td class="px-4 py-3 text-gray-900">{{ item.description }}</td>
                    <td class="px-4 py-3">
                      <span class="badge badge-neutral text-xs">{{ item.type }}</span>
                    </td>
                    <td class="px-4 py-3 text-center text-gray-800">{{ item.quantity }}</td>
                    <td class="px-4 py-3 text-right text-gray-800">{{ item.unitPrice | currency:'USD':'symbol':'1.2-2' }}</td>
                    <td class="px-4 py-3 text-right font-semibold text-gray-900">{{ item.total | currency:'USD':'symbol':'1.2-2' }}</td>
                  </tr>
                }
                @empty {
                  <tr>
                    <td colspan="5" class="px-4 py-8 text-center text-gray-400">No items</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Financial Summary -->
          <div class="flex justify-end mt-6 pt-4 border-t">
            <div class="space-y-2 text-sm w-72">
              <div class="flex justify-between">
                <span class="text-gray-500">Subtotal</span>
                <span>{{ invoice()!.subtotal | currency:'USD':'symbol':'1.2-2' }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-500">Tax ({{ invoice()!.taxRate }}%)</span>
                <span>{{ invoice()!.taxAmount | currency:'USD':'symbol':'1.2-2' }}</span>
              </div>
              <div class="flex justify-between font-bold text-base border-t pt-2">
                <span>Total</span>
                <span>{{ invoice()!.total | currency:'USD':'symbol':'1.2-2' }}</span>
              </div>
              <div class="flex justify-between text-success-700">
                <span>Amount Paid</span>
                <span>- {{ invoice()!.amountPaid | currency:'USD':'symbol':'1.2-2' }}</span>
              </div>
              <div class="flex justify-between font-bold text-base border-t pt-2"
                [class.text-error-700]="balanceDue() > 0">
                <span>Balance Due</span>
                <span>{{ balanceDue() | currency:'USD':'symbol':'1.2-2' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Notes -->
        @if (invoice()!.notes) {
          <div class="card mb-6">
            <h2 class="section-title mb-2">Notes</h2>
            <p class="text-gray-700 whitespace-pre-line text-sm">{{ invoice()!.notes }}</p>
          </div>
        }

        <!-- Payments Section -->
        <div class="card mb-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="section-title">Payment History</h2>
            @if (balanceDue() > 0) {
              <button class="btn-primary" (click)="openPaymentDialog()">
                <span class="material-icons-round text-sm">add</span>
                Record Payment
              </button>
            }
          </div>
          @if (invoice()!.payments.length > 0) {
            <div class="space-y-3">
              @for (payment of invoice()!.payments; track payment.id) {
                <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg text-sm">
                  <div class="flex items-center gap-3">
                    <span class="material-icons-round text-success-700">check_circle</span>
                    <div>
                      <p class="font-medium text-gray-900">{{ payment.method | titlecase }}</p>
                      @if (payment.reference) {
                        <p class="text-xs text-gray-500">Ref: {{ payment.reference }}</p>
                      }
                    </div>
                  </div>
                  <div class="text-right">
                    <p class="font-bold text-success-700">{{ payment.amount | currency:'USD':'symbol':'1.2-2' }}</p>
                    <p class="text-xs text-gray-500">{{ payment.paidAt | date:'mediumDate' }}</p>
                  </div>
                </div>
              }
            </div>
          } @else {
            <p class="text-center text-gray-400 py-6">No payments recorded yet.</p>
          }
        </div>

        <!-- Payment Dialog -->
        @if (showPaymentDialog()) {
          <div class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div class="bg-white rounded-xl shadow-2xl w-full max-w-md">
              <div class="flex items-center justify-between p-6 border-b">
                <h2 class="text-lg font-semibold text-gray-900">Record Payment</h2>
                <button class="text-gray-400 hover:text-gray-600" (click)="closePaymentDialog()">
                  <span class="material-icons-round">close</span>
                </button>
              </div>
              <div class="p-6 space-y-4">
                <div>
                  <label class="form-label">Amount <span class="text-red-500">*</span></label>
                  <input type="number" class="form-input" [(ngModel)]="paymentForm.amount" min="0.01" step="0.01" />
                </div>
                <div>
                  <label class="form-label">Payment Method <span class="text-red-500">*</span></label>
                  <select class="form-input" [(ngModel)]="paymentForm.method">
                    <option value="CASH">Cash</option>
                    <option value="CARD">Card</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="CHEQUE">Cheque</option>
                  </select>
                </div>
                <div>
                  <label class="form-label">Reference</label>
                  <input type="text" class="form-input" [(ngModel)]="paymentForm.reference" placeholder="Transaction reference" />
                </div>
                <div>
                  <label class="form-label">Notes</label>
                  <textarea class="form-input" rows="2" [(ngModel)]="paymentForm.notes" placeholder="Payment notes..."></textarea>
                </div>
                @if (paymentError()) {
                  <div class="bg-error-50 text-error-700 text-sm p-3 rounded-lg">{{ paymentError() }}</div>
                }
              </div>
              <div class="flex justify-end gap-3 p-6 border-t">
                <button class="btn-outline" (click)="closePaymentDialog()" [disabled]="paymentSaving()">Cancel</button>
                <button class="btn-primary" (click)="submitPayment()" [disabled]="paymentSaving()">
                  @if (paymentSaving()) { <span class="material-icons-round animate-spin text-sm">refresh</span> }
                  Record Payment
                </button>
              </div>
            </div>
          </div>
        }
      } @else {
        <div class="card text-center py-12">
          <span class="material-icons-round text-5xl text-gray-300 block mb-2">error_outline</span>
          <p class="text-gray-500">Invoice not found.</p>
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
export class InvoiceDetailComponent implements OnInit {
  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  router = inject(Router);

  invoice = signal<InvoiceDetail | null>(null);
  loading = signal(true);
  showPaymentDialog = signal(false);
  paymentSaving = signal(false);
  paymentError = signal('');
  toast = signal('');

  balanceDue = computed(() => {
    const inv = this.invoice();
    return inv ? Math.max(0, inv.total - inv.amountPaid) : 0;
  });

  paymentForm: { amount: number; method: string; reference: string; notes: string } = {
    amount: 0,
    method: 'CASH',
    reference: '',
    notes: '',
  };

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.loadInvoice(id);
  }

  loadInvoice(id: string) {
    this.loading.set(true);
    this.http.get<any>(`${environment.apiUrl}/billing/${id}`).subscribe({
      next: (res) => {
        this.invoice.set(res.data ?? res);
        this.loading.set(false);
      },
      error: () => {
        this.invoice.set(null);
        this.loading.set(false);
      },
    });
  }

  openPaymentDialog() {
    this.paymentForm = {
      amount: this.balanceDue(),
      method: 'CASH',
      reference: '',
      notes: '',
    };
    this.paymentError.set('');
    this.showPaymentDialog.set(true);
  }

  closePaymentDialog() {
    this.showPaymentDialog.set(false);
  }

  submitPayment() {
    if (!this.paymentForm.amount || this.paymentForm.amount <= 0) {
      this.paymentError.set('Please enter a valid payment amount.');
      return;
    }
    this.paymentSaving.set(true);
    this.paymentError.set('');
    const inv = this.invoice()!;
    const body = {
      invoiceId: inv.id,
      amount: this.paymentForm.amount,
      method: this.paymentForm.method,
      reference: this.paymentForm.reference,
      notes: this.paymentForm.notes,
    };
    this.http.post(`${environment.apiUrl}/payments`, body).subscribe({
      next: () => {
        this.paymentSaving.set(false);
        this.closePaymentDialog();
        this.loadInvoice(inv.id);
        this.showToast('Payment recorded successfully');
      },
      error: (err) => {
        this.paymentSaving.set(false);
        this.paymentError.set(err?.error?.message ?? 'Failed to record payment.');
      },
    });
  }

  downloadPDF() {
    const inv = this.invoice();
    if (inv) window.open(`${environment.apiUrl}/billing/${inv.id}/pdf`, '_blank');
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

  showToast(msg: string) {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(''), 3000);
  }
}
