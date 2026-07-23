import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';

interface Reception {
  id: string;
  status: string;
  mileageAtReception: number;
  complaintsNotes: string;
  estimatedCompletion: string | null;
  createdAt: string;
  updatedAt: string;
  vehicle: {
    plateNumber: string;
    make: string;
    model: string;
    year: number;
    color: string;
  };
  customer: {
    name: string;
    phone: string;
    email?: string;
    address?: string;
  };
}

@Component({
  selector: 'app-reception-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="page-container">

      <!-- Loading Skeleton -->
      @if (loading()) {
        <div class="space-y-4">
          <div class="skeleton h-10 w-64 rounded"></div>
          <div class="grid grid-cols-2 gap-4">
            @for (c of [1,2,3,4]; track c) {
              <div class="card p-6 space-y-3">
                <div class="skeleton h-5 w-32 rounded"></div>
                <div class="skeleton h-4 w-full rounded"></div>
                <div class="skeleton h-4 w-3/4 rounded"></div>
              </div>
            }
          </div>
        </div>
      }

      <!-- Error State -->
      @if (!loading() && error()) {
        <div class="card p-12 flex flex-col items-center gap-4 text-center">
          <span class="material-icons-round text-5xl text-error-700">error_outline</span>
          <h2 class="text-lg font-semibold text-error-700">Failed to load reception</h2>
          <p class="text-neutral-500">{{ error() }}</p>
          <button class="btn-primary" (click)="loadReception()">Retry</button>
        </div>
      }

      @if (!loading() && !error() && reception()) {
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div class="flex items-center gap-4">
            <button class="btn-outline flex items-center gap-1" (click)="goBack()">
              <span class="material-icons-round text-lg">arrow_back</span>
              Back
            </button>
            <div>
              <div class="flex items-center gap-3">
                <h1 class="section-title mb-0">{{ reception()!.vehicle.plateNumber }}</h1>
                <span [class]="getStatusBadge(reception()!.status)">{{ reception()!.status }}</span>
              </div>
              <p class="section-subtitle mt-0">Reception #{{ reception()!.id.slice(0, 8).toUpperCase() }} &middot; {{ formatDate(reception()!.createdAt) }}</p>
            </div>
          </div>

          <!-- Start Inspection -->
          @if (reception()!.status === 'PENDING' || reception()!.status === 'INSPECTING') {
            <button
              class="btn-primary flex items-center gap-2"
              (click)="startInspection()"
            >
              <span class="material-icons-round text-lg">build</span>
              Start Inspection
            </button>
          }
        </div>

        <!-- Info Cards Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

          <!-- Vehicle Info -->
          <div class="card p-6">
            <div class="flex items-center gap-2 mb-4">
              <span class="material-icons-round text-primary-800">directions_car</span>
              <h2 class="font-semibold text-neutral-800">Vehicle Information</h2>
            </div>
            <dl class="space-y-3">
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Plate Number</dt>
                <dd class="font-mono font-semibold text-primary-800">{{ reception()!.vehicle.plateNumber }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Make &amp; Model</dt>
                <dd class="font-medium">{{ reception()!.vehicle.make }} {{ reception()!.vehicle.model }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Year</dt>
                <dd>{{ reception()!.vehicle.year }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Color</dt>
                <dd>{{ reception()!.vehicle.color }}</dd>
              </div>
            </dl>
          </div>

          <!-- Customer Info -->
          <div class="card p-6">
            <div class="flex items-center gap-2 mb-4">
              <span class="material-icons-round text-primary-800">person</span>
              <h2 class="font-semibold text-neutral-800">Customer Information</h2>
            </div>
            <dl class="space-y-3">
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Name</dt>
                <dd class="font-medium">{{ reception()!.customer.name }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Phone</dt>
                <dd>{{ reception()!.customer.phone }}</dd>
              </div>
              @if (reception()!.customer.email) {
                <div class="flex justify-between">
                  <dt class="text-sm text-neutral-500">Email</dt>
                  <dd>{{ reception()!.customer.email }}</dd>
                </div>
              }
              @if (reception()!.customer.address) {
                <div class="flex justify-between">
                  <dt class="text-sm text-neutral-500">Address</dt>
                  <dd class="text-right max-w-[180px]">{{ reception()!.customer.address }}</dd>
                </div>
              }
            </dl>
          </div>

          <!-- Service Info -->
          <div class="card p-6">
            <div class="flex items-center gap-2 mb-4">
              <span class="material-icons-round text-primary-800">miscellaneous_services</span>
              <h2 class="font-semibold text-neutral-800">Service Information</h2>
            </div>
            <dl class="space-y-3">
              <div class="flex justify-between">
                <dt class="text-sm text-neutral-500">Mileage at Reception</dt>
                <dd class="font-medium">{{ reception()!.mileageAtReception | number }} km</dd>
              </div>
              @if (reception()!.estimatedCompletion) {
                <div class="flex justify-between">
                  <dt class="text-sm text-neutral-500">Est. Completion</dt>
                  <dd>{{ formatDate(reception()!.estimatedCompletion!) }}</dd>
                </div>
              }
              @if (reception()!.complaintsNotes) {
                <div class="flex flex-col gap-1">
                  <dt class="text-sm text-neutral-500">Customer Complaints</dt>
                  <dd class="text-sm bg-neutral-50 rounded p-2 leading-relaxed">{{ reception()!.complaintsNotes }}</dd>
                </div>
              }
            </dl>
          </div>

          <!-- Status Timeline -->
          <div class="card p-6">
            <div class="flex items-center gap-2 mb-4">
              <span class="material-icons-round text-primary-800">timeline</span>
              <h2 class="font-semibold text-neutral-800">Status Timeline</h2>
            </div>
            <div class="flex flex-col gap-2">
              @for (step of statusSteps; track step.key) {
                <div class="flex items-center gap-3">
                  <div
                    class="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                    [class]="getStepClass(step.key)"
                  >
                    <span class="material-icons-round text-sm">{{ step.icon }}</span>
                  </div>
                  <div class="flex flex-col">
                    <span class="text-sm font-medium" [class]="isCurrentStatus(step.key) ? 'text-primary-800' : 'text-neutral-500'">
                      {{ step.label }}
                    </span>
                    @if (isCurrentStatus(step.key)) {
                      <span class="text-xs text-neutral-400">Current Status</span>
                    }
                  </div>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Update Status Section -->
        <div class="card p-6">
          <h2 class="font-semibold text-neutral-800 mb-4">Update Status</h2>

          <!-- Toast notification -->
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

          <div class="flex flex-wrap gap-4 items-end">
            <div class="flex-1 min-w-[180px]">
              <label class="form-label">New Status</label>
              <select class="form-input" [(ngModel)]="selectedStatus">
                @for (s of statusOptions; track s) {
                  <option [value]="s" [selected]="s === reception()!.status">{{ s }}</option>
                }
              </select>
            </div>
            <button
              class="btn-primary flex items-center gap-2"
              [disabled]="updatingStatus() || selectedStatus === reception()!.status"
              (click)="updateStatus()"
            >
              @if (updatingStatus()) {
                <span class="material-icons-round text-lg animate-spin">refresh</span>
                Updating...
              } @else {
                <span class="material-icons-round text-lg">sync</span>
                Update Status
              }
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class ReceptionDetailComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly receptionId = this.route.snapshot.paramMap.get('id') ?? '';

  reception = signal<Reception | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);
  updatingStatus = signal(false);
  toastMessage = signal<string | null>(null);
  toastType = signal<'success' | 'error'>('success');

  selectedStatus = '';

  readonly statusOptions = [
    'PENDING',
    'INSPECTING',
    'QUOTED',
    'APPROVED',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
  ];

  readonly statusSteps: { key: string; label: string; icon: string }[] = [
    { key: 'PENDING', label: 'Pending', icon: 'schedule' },
    { key: 'INSPECTING', label: 'Inspecting', icon: 'search' },
    { key: 'QUOTED', label: 'Quoted', icon: 'receipt_long' },
    { key: 'APPROVED', label: 'Approved', icon: 'thumb_up' },
    { key: 'IN_PROGRESS', label: 'In Progress', icon: 'build' },
    { key: 'COMPLETED', label: 'Completed', icon: 'check_circle' },
  ];

  ngOnInit(): void {
    this.loadReception();
  }

  loadReception(): void {
    this.loading.set(true);
    this.error.set(null);

    this.http
      .get<Reception>(`${environment.apiUrl}/reception/${this.receptionId}`)
      .subscribe({
        next: (data) => {
          this.reception.set(data);
          this.selectedStatus = data.status;
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(err?.error?.message ?? 'Could not load reception details.');
          this.loading.set(false);
        },
      });
  }

  startInspection(): void {
    this.router.navigate(['/inspection', this.receptionId]);
  }

  updateStatus(): void {
    if (!this.selectedStatus || this.selectedStatus === this.reception()?.status) return;

    this.updatingStatus.set(true);

    this.http
      .put<Reception>(
        `${environment.apiUrl}/reception/${this.receptionId}/status`,
        { status: this.selectedStatus },
      )
      .subscribe({
        next: (updated) => {
          this.reception.set(updated);
          this.selectedStatus = updated.status;
          this.updatingStatus.set(false);
          this.showToast('Status updated successfully.', 'success');
        },
        error: (err) => {
          this.updatingStatus.set(false);
          this.showToast(err?.error?.message ?? 'Failed to update status.', 'error');
        },
      });
  }

  goBack(): void {
    this.router.navigate(['/reception']);
  }

  isCurrentStatus(key: string): boolean {
    return this.reception()?.status === key;
  }

  getStepClass(key: string): string {
    const current = this.reception()?.status;
    const currentIndex = this.statusSteps.findIndex((s) => s.key === current);
    const stepIndex = this.statusSteps.findIndex((s) => s.key === key);

    if (key === current) return 'bg-primary-800 text-neutral-50';
    if (stepIndex < currentIndex) return 'bg-success-50 text-success-700';
    return 'bg-neutral-100 text-neutral-400';
  }

  getStatusBadge(status: string): string {
    const map: Record<string, string> = {
      PENDING: 'badge badge-neutral',
      INSPECTING: 'badge badge-info',
      QUOTED: 'badge badge-warning',
      APPROVED: 'badge badge-info',
      IN_PROGRESS: 'badge badge-warning',
      COMPLETED: 'badge badge-success',
      CANCELLED: 'badge badge-error',
    };
    return map[status] ?? 'badge badge-neutral';
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  private showToast(message: string, type: 'success' | 'error'): void {
    this.toastMessage.set(message);
    this.toastType.set(type);
    setTimeout(() => this.toastMessage.set(null), 4000);
  }
}
