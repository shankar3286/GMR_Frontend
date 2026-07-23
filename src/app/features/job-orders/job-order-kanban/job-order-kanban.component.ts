import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { KanbanModule } from '@syncfusion/ej2-angular-kanban';
import { environment } from '../../../../environments/environment';

interface JobOrder {
  id: string;
  status: string;
  priority: string;
  description: string;
  reception: {
    vehicle: { plateNumber: string; make: string; model: string };
    customer: { name: string };
  };
  technicians: Array<{ technician: { id: string; firstName: string; lastName: string } }>;
  tasks: Array<{ id: string; status: string }>;
}

interface KanbanCard {
  id: string;
  status: string;
  description: string;
  plateNumber: string;
  customerName: string;
  priority: string;
  technicianNames: string;
}

@Component({
  selector: 'app-job-order-kanban',
  standalone: true,
  imports: [CommonModule, RouterLink, KanbanModule],
  template: `
    <div class="page-container">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="section-title">Job Orders Kanban</h1>
          <p class="section-subtitle">Drag cards to update job order status</p>
        </div>
        <a routerLink="/job-orders" class="btn-outline flex items-center gap-2">
          <span class="material-icons-round text-base">list</span>
          List View
        </a>
      </div>

      @if (loading()) {
        <div class="text-center py-12">
          <span class="material-icons-round text-4xl animate-spin text-primary-800">refresh</span>
          <p class="section-subtitle mt-4">Loading job orders...</p>
        </div>
      } @else {
        <ejs-kanban
          keyField="status"
          [dataSource]="kanbanData()"
          [columns]="columns"
          [cardSettings]="cardSettings"
          (dragStop)="onDragStop($event)"
          height="calc(100vh - 200px)"
        >
          <ng-template #cardSettingsTemplate let-data>
            <div class="p-3">
              <div class="font-semibold text-sm">{{ data.plateNumber }}</div>
              <div class="text-xs text-neutral-50 mt-1">{{ data.customerName }}</div>
              <div class="flex items-center gap-2 mt-2">
                <span [class]="getPriorityBadge(data.priority)" class="badge text-xs">
                  {{ data.priority }}
                </span>
              </div>
              <div class="text-xs text-neutral-50 mt-1">{{ data.technicianNames }}</div>
            </div>
          </ng-template>
        </ejs-kanban>
      }
    </div>
  `,
})
export class JobOrderKanbanComponent implements OnInit {
  private http = inject(HttpClient);

  kanbanData = signal<KanbanCard[]>([]);
  loading = signal(false);

  readonly columns = [
    { headerText: 'Pending', keyField: 'PENDING' },
    { headerText: 'In Progress', keyField: 'IN_PROGRESS' },
    { headerText: 'On Hold', keyField: 'ON_HOLD' },
    { headerText: 'Completed', keyField: 'COMPLETED' },
  ];

  readonly cardSettings = {
    contentField: 'description',
    headerField: 'id',
    template: '#cardSettingsTemplate',
  };

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.http.get<any>(`${environment.apiUrl}/job-orders?limit=200`).subscribe({
      next: (res) => {
        const data: JobOrder[] = Array.isArray(res) ? res : res?.data ?? [];
        this.kanbanData.set(this.transformForKanban(data));
        this.loading.set(false);
      },
      error: () => {
        this.kanbanData.set([]);
        this.loading.set(false);
      },
    });
  }

  private transformForKanban(jobs: JobOrder[]): KanbanCard[] {
    return jobs.map((j) => ({
      id: j.id,
      status: j.status,
      description: j.description || 'No description',
      plateNumber: j.reception?.vehicle?.plateNumber || 'N/A',
      customerName: j.reception?.customer?.name || 'Unknown',
      priority: j.priority,
      technicianNames:
        j.technicians?.map((t) => t.technician.firstName).join(', ') || 'Unassigned',
    }));
  }

  onDragStop(event: any) {
    const { data } = event;
    const newStatus = event.droppedKey;
    if (data && data[0] && newStatus) {
      const jobId = data[0].id;
      this.http
        .put(`${environment.apiUrl}/job-orders/${jobId}/status`, { status: newStatus })
        .subscribe({
          next: () => this.load(),
        });
    }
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
}
