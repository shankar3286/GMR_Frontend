import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface RevenueReport {
  totalRevenue: number;
  totalPaid: number;
  totalPending: number;
  byPaymentMethod?: Array<{ method: string; total: number }>;
}

@Component({
  selector: 'app-revenue',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container animate-enter">
      <!-- Header -->
      <div class="mb-6">
        <h1 class="text-2xl font-semibold text-primary-800">Revenue Report</h1>
        <p class="text-sm text-gray-500 mt-1">Analyse revenue and payment collections by date range</p>
      </div>

      <!-- Date Range Form -->
      <div class="card mb-6">
        <div class="flex flex-wrap gap-4 items-end">
          <div>
            <label class="form-label">From Date</label>
            <input type="date" class="form-input" [(ngModel)]="fromDate" />
          </div>
          <div>
            <label class="form-label">To Date</label>
            <input type="date" class="form-input" [(ngModel)]="toDate" />
          </div>
          <button class="btn-primary" (click)="generate()" [disabled]="loading()">
            @if (loading()) {
              <span class="material-icons-round animate-spin text-sm">refresh</span>
            } @else {
              <span class="material-icons-round text-sm">bar_chart</span>
            }
            Generate Report
          </button>
        </div>
        @if (error()) {
          <div class="bg-error-50 text-error-700 text-sm p-3 rounded-lg mt-3">{{ error() }}</div>
        }
      </div>

      @if (report()) {
        <!-- Summary Cards -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div class="kpi-card">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Billed</p>
            <p class="text-3xl font-bold text-primary-800">{{ report()!.totalRevenue | currency:'USD':'symbol':'1.2-2' }}</p>
          </div>
          <div class="kpi-card">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Collected</p>
            <p class="text-3xl font-bold text-success-700">{{ report()!.totalPaid | currency:'USD':'symbol':'1.2-2' }}</p>
          </div>
          <div class="kpi-card">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Pending</p>
            <p class="text-3xl font-bold text-warning-700">{{ report()!.totalPending | currency:'USD':'symbol':'1.2-2' }}</p>
          </div>
        </div>

        <!-- Collection Rate -->
        <div class="card mb-6">
          <h2 class="section-title mb-3">Collection Rate</h2>
          <div class="flex items-center gap-4">
            <div class="flex-1 bg-gray-200 rounded-full h-4">
              <div class="bg-success-700 h-4 rounded-full transition-all duration-500"
                [style.width.%]="collectionRate()">
              </div>
            </div>
            <span class="font-bold text-success-700 text-lg w-16 text-right">{{ collectionRate() | number:'1.1-1' }}%</span>
          </div>
          <p class="text-xs text-gray-500 mt-2">
            {{ report()!.totalPaid | currency:'USD':'symbol':'1.2-2' }} collected out of {{ report()!.totalRevenue | currency:'USD':'symbol':'1.2-2' }} billed
          </p>
        </div>

        <!-- Payment Method Breakdown -->
        @if (report()!.byPaymentMethod && report()!.byPaymentMethod!.length > 0) {
          <div class="card">
            <h2 class="section-title mb-4">Payment Method Breakdown</h2>
            <div class="overflow-x-auto">
              <table class="w-full text-sm">
                <thead class="bg-primary-50 text-primary-800">
                  <tr>
                    <th class="px-4 py-3 text-left font-semibold">Payment Method</th>
                    <th class="px-4 py-3 text-right font-semibold">Total Amount</th>
                    <th class="px-4 py-3 text-right font-semibold">Share</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  @for (entry of report()!.byPaymentMethod!; track entry.method) {
                    <tr class="hover:bg-gray-50">
                      <td class="px-4 py-3 font-medium text-gray-800">{{ entry.method | titlecase }}</td>
                      <td class="px-4 py-3 text-right font-semibold text-gray-900">{{ entry.total | currency:'USD':'symbol':'1.2-2' }}</td>
                      <td class="px-4 py-3 text-right text-gray-600">
                        {{ report()!.totalPaid > 0 ? ((entry.total / report()!.totalPaid) * 100 | number:'1.1-1') : '0.0' }}%
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }
      } @else if (!loading() && generated()) {
        <div class="card text-center py-12">
          <span class="material-icons-round text-5xl text-gray-300 block mb-2">bar_chart</span>
          <p class="text-gray-500">No revenue data available for the selected date range.</p>
        </div>
      } @else if (!generated()) {
        <div class="card text-center py-12">
          <span class="material-icons-round text-5xl text-gray-300 block mb-2">date_range</span>
          <p class="text-gray-500">Select a date range and click "Generate Report" to view revenue data.</p>
        </div>
      }
    </div>
  `,
})
export class RevenueComponent {
  private http = inject(HttpClient);

  report = signal<RevenueReport | null>(null);
  loading = signal(false);
  error = signal('');
  generated = signal(false);

  fromDate = this.getDefaultFrom();
  toDate = new Date().toISOString().slice(0, 10);

  collectionRate(): number {
    const r = this.report();
    if (!r || r.totalRevenue === 0) return 0;
    return Math.min(100, (r.totalPaid / r.totalRevenue) * 100);
  }

  generate() {
    if (!this.fromDate || !this.toDate) {
      this.error.set('Please select both from and to dates.');
      return;
    }
    if (new Date(this.fromDate) > new Date(this.toDate)) {
      this.error.set('"From" date must be before "To" date.');
      return;
    }
    this.error.set('');
    this.loading.set(true);
    this.generated.set(true);
    this.report.set(null);

    this.http
      .get<any>(`${environment.apiUrl}/reports/revenue?from=${this.fromDate}&to=${this.toDate}`)
      .subscribe({
        next: (res) => {
          const data = res.data ?? res;
          if (data && (data.totalRevenue !== undefined || data.totalPaid !== undefined)) {
            this.report.set({
              totalRevenue: data.totalRevenue ?? 0,
              totalPaid: data.totalPaid ?? 0,
              totalPending: data.totalPending ?? Math.max(0, (data.totalRevenue ?? 0) - (data.totalPaid ?? 0)),
              byPaymentMethod: data.byPaymentMethod ?? [],
            });
          }
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.error.set('Failed to load revenue report. Please try again.');
        },
      });
  }

  private getDefaultFrom(): string {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 10);
  }
}
