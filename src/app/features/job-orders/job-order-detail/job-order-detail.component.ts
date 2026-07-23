import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';

interface Task {
  id: string;
  title: string;
  description?: string;
  status: string;
}

interface JobOrder {
  id: string;
  status: string;
  priority: string;
  description: string;
  estimatedHours: number;
  completedAt: string | null;
  createdAt: string;
  reception: {
    vehicle: { plateNumber: string; make: string; model: string };
    customer: { name: string };
  };
  technicians: Array<{ technician: { id: string; firstName: string; lastName: string } }>;
  tasks: Task[];
}

@Component({
  selector: 'app-job-order-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container">
      <!-- Back -->
      <button (click)="goBack()" class="btn-outline flex items-center gap-2 mb-6">
        <span class="material-icons-round text-base">arrow_back</span>
        Back
      </button>

      @if (loading()) {
        <div class="space-y-4">
          <div class="skeleton h-16 rounded"></div>
          <div class="skeleton h-48 rounded"></div>
          <div class="skeleton h-32 rounded"></div>
        </div>
      } @else if (!jobOrder()) {
        <div class="card p-16 text-center">
          <span class="material-icons-round text-5xl text-neutral-50">error_outline</span>
          <p class="section-title mt-4">Job Order Not Found</p>
        </div>
      } @else {
        <!-- Header -->
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <div class="flex items-center gap-3 flex-wrap">
              <h1 class="section-title">Job Order</h1>
              <span [class]="getStatusBadge(jobOrder()!.status)" class="badge">
                {{ formatStatus(jobOrder()!.status) }}
              </span>
              <span [class]="getPriorityBadge(jobOrder()!.priority)" class="badge">
                {{ jobOrder()!.priority }}
              </span>
            </div>
            <p class="section-subtitle mt-1">
              {{ jobOrder()!.reception?.vehicle?.plateNumber }} &bull;
              Created {{ jobOrder()!.createdAt | date:'dd MMM yyyy' }}
            </p>
          </div>

          <!-- Complete button -->
          @if (jobOrder()!.status !== 'COMPLETED' && jobOrder()!.status !== 'CANCELLED') {
            <button
              (click)="markCompleted()"
              class="btn-primary flex items-center gap-2"
              [disabled]="updatingStatus()"
            >
              <span class="material-icons-round text-base">check_circle</span>
              Mark as Completed
            </button>
          }
        </div>

        <!-- Status Update -->
        <div class="card p-5 mb-6">
          <h2 class="font-semibold text-sm mb-3">Update Status</h2>
          <div class="flex items-center gap-3">
            <select [(ngModel)]="selectedStatus" class="form-input flex-1 max-w-xs">
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="ON_HOLD">On Hold</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <button
              (click)="updateStatus()"
              class="btn-primary flex items-center gap-2"
              [disabled]="updatingStatus()"
            >
              @if (updatingStatus()) {
                <span class="material-icons-round text-base animate-spin">refresh</span>
              }
              Update
            </button>
          </div>
        </div>

        <!-- Info Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <!-- Vehicle -->
          <div class="card p-5">
            <div class="flex items-center gap-2 mb-4">
              <span class="material-icons-round text-primary-800">directions_car</span>
              <h2 class="font-semibold">Vehicle</h2>
            </div>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-neutral-50">Plate Number</span>
                <span class="font-mono font-semibold">{{ jobOrder()!.reception?.vehicle?.plateNumber || 'N/A' }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-neutral-50">Make</span>
                <span>{{ jobOrder()!.reception?.vehicle?.make || 'N/A' }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-neutral-50">Model</span>
                <span>{{ jobOrder()!.reception?.vehicle?.model || 'N/A' }}</span>
              </div>
            </div>
          </div>

          <!-- Customer -->
          <div class="card p-5">
            <div class="flex items-center gap-2 mb-4">
              <span class="material-icons-round text-primary-800">person</span>
              <h2 class="font-semibold">Customer</h2>
            </div>
            <div class="space-y-2 text-sm">
              <div class="flex justify-between">
                <span class="text-neutral-50">Name</span>
                <span>{{ jobOrder()!.reception?.customer?.name || 'Unknown' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Description & Hours -->
        <div class="card p-5 mb-6">
          <div class="flex items-center gap-2 mb-4">
            <span class="material-icons-round text-primary-800">description</span>
            <h2 class="font-semibold">Job Details</h2>
          </div>
          <p class="text-sm mb-4">{{ jobOrder()!.description || 'No description provided.' }}</p>
          <div class="flex items-center gap-2 text-sm">
            <span class="material-icons-round text-base text-neutral-50">schedule</span>
            <span class="text-neutral-50">Estimated Hours:</span>
            <span class="font-semibold">{{ jobOrder()!.estimatedHours ?? 'N/A' }}</span>
          </div>
        </div>

        <!-- Tasks -->
        <div class="card p-5 mb-6">
          <div class="flex items-center gap-2 mb-4">
            <span class="material-icons-round text-primary-800">task_alt</span>
            <h2 class="font-semibold">Tasks</h2>
            <span class="badge badge-info text-xs ml-auto">
              {{ getCompletedTaskCount() }}/{{ jobOrder()!.tasks?.length || 0 }}
            </span>
          </div>

          @if (!jobOrder()!.tasks?.length) {
            <p class="text-sm text-neutral-50">No tasks assigned.</p>
          } @else {
            <div class="space-y-2">
              @for (task of jobOrder()!.tasks; track task.id) {
                <div
                  class="flex items-center gap-3 p-3 rounded border border-[var(--md-sys-color-outline-variant)] hover:bg-[var(--md-sys-color-surface-container)] transition-colors cursor-pointer"
                  (click)="toggleTask(task)"
                >
                  <span class="material-icons-round text-xl"
                    [class.text-success-700]="task.status === 'COMPLETED'"
                    [class.text-neutral-50]="task.status !== 'COMPLETED'"
                  >
                    {{ task.status === 'COMPLETED' ? 'check_circle' : 'radio_button_unchecked' }}
                  </span>
                  <div class="flex-1">
                    <p class="text-sm font-medium" [class.line-through]="task.status === 'COMPLETED'">
                      {{ task.title }}
                    </p>
                    @if (task.description) {
                      <p class="text-xs text-neutral-50">{{ task.description }}</p>
                    }
                  </div>
                  <span [class]="task.status === 'COMPLETED' ? 'badge-success' : 'badge-neutral'" class="badge text-xs">
                    {{ task.status }}
                  </span>
                </div>
              }
            </div>
          }
        </div>

        <!-- Technicians -->
        <div class="card p-5">
          <div class="flex items-center gap-2 mb-4">
            <span class="material-icons-round text-primary-800">engineering</span>
            <h2 class="font-semibold">Assigned Technicians</h2>
          </div>

          @if (!jobOrder()!.technicians?.length) {
            <p class="text-sm text-neutral-50">No technicians assigned.</p>
          } @else {
            <div class="space-y-2">
              @for (t of jobOrder()!.technicians; track t.technician.id) {
                <div class="flex items-center gap-3 p-3 rounded bg-[var(--md-sys-color-surface-container)]">
                  <span class="material-icons-round text-primary-800">account_circle</span>
                  <span class="text-sm font-medium">
                    {{ t.technician.firstName }} {{ t.technician.lastName }}
                  </span>
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class JobOrderDetailComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  jobOrder = signal<JobOrder | null>(null);
  loading = signal(false);
  updatingStatus = signal(false);
  selectedStatus = '';

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) this.load(id);
  }

  load(id: string) {
    this.loading.set(true);
    this.http.get<JobOrder>(`${environment.apiUrl}/job-orders/${id}`).subscribe({
      next: (res) => {
        this.jobOrder.set(res);
        this.selectedStatus = res.status;
        this.loading.set(false);
      },
      error: () => {
        this.jobOrder.set(null);
        this.loading.set(false);
      },
    });
  }

  updateStatus() {
    const order = this.jobOrder();
    if (!order || !this.selectedStatus) return;
    this.updatingStatus.set(true);
    this.http
      .put(`${environment.apiUrl}/job-orders/${order.id}/status`, { status: this.selectedStatus })
      .subscribe({
        next: () => {
          this.load(order.id);
          this.updatingStatus.set(false);
        },
        error: () => this.updatingStatus.set(false),
      });
  }

  markCompleted() {
    const order = this.jobOrder();
    if (!order) return;
    this.updatingStatus.set(true);
    this.http
      .put(`${environment.apiUrl}/job-orders/${order.id}/status`, { status: 'COMPLETED' })
      .subscribe({
        next: () => {
          this.load(order.id);
          this.updatingStatus.set(false);
        },
        error: () => this.updatingStatus.set(false),
      });
  }

  toggleTask(task: Task) {
    const newStatus = task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    this.http
      .put(`${environment.apiUrl}/job-orders/tasks/${task.id}/status`, { status: newStatus })
      .subscribe({
        next: () => {
          const order = this.jobOrder();
          if (order) {
            const updatedTasks = order.tasks.map((t) =>
              t.id === task.id ? { ...t, status: newStatus } : t
            );
            this.jobOrder.set({ ...order, tasks: updatedTasks });
          }
        },
      });
  }

  getCompletedTaskCount(): number {
    return this.jobOrder()?.tasks?.filter((t) => t.status === 'COMPLETED').length ?? 0;
  }

  goBack() {
    this.router.navigate(['/job-orders']);
  }

  formatStatus(status: string): string {
    return status.replace(/_/g, ' ');
  }

  getPriorityBadge(priority: string): string {
    const map: Record<string, string> = {
      LOW: 'badge-neutral',
      NORMAL: 'badge-info',
      HIGH: 'badge-warning',
      URGENT: 'badge-error',
    };
    return map[priority] ?? 'badge-neutral';
  }

  getStatusBadge(status: string): string {
    const map: Record<string, string> = {
      PENDING: 'badge-neutral',
      IN_PROGRESS: 'badge-info',
      ON_HOLD: 'badge-warning',
      COMPLETED: 'badge-success',
      CANCELLED: 'badge-error',
    };
    return map[status] ?? 'badge-neutral';
  }
}
