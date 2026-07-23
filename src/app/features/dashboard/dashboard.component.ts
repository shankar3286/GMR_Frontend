import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import {
  ChartModule,
  AccumulationChartModule,
} from '@syncfusion/ej2-angular-charts';
import { DashboardLayoutModule } from '@syncfusion/ej2-angular-layouts';
import { ProgressBarModule } from '@syncfusion/ej2-angular-progressbar';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';

interface KpiData {
  vehiclesToday: number;
  activeJobs: number;
  revenueToday: number;
  revenueMonth: number;
  pendingQuotations: number;
  lowStockCount: number;
  overdueInvoices: number;
  technicianWorkload: Array<{ id: string; name: string; activeTasks: number }>;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ChartModule,
    AccumulationChartModule,
    DashboardLayoutModule,
    ProgressBarModule,
  ],
  template: `
    <div class="page-container animate-enter">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 class="text-headline-small text-[var(--md-sys-color-on-surface)] font-semibold">
            Good {{ greeting() }}, {{ firstName() }} 👋
          </h1>
          <p class="text-body-medium text-[var(--md-sys-color-on-surface-variant)] mt-1">
            {{ today() }} — Here's what's happening at the garage
          </p>
        </div>
        <a routerLink="/reception/new" class="btn-primary">
          <span class="material-icons-round text-xl">add</span>
          New Reception
        </a>
      </div>

      @if (loading()) {
        <!-- Skeleton Loading -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          @for (i of [1,2,3,4]; track i) {
            <div class="kpi-card">
              <div class="skeleton h-4 w-24 rounded mb-3"></div>
              <div class="skeleton h-8 w-16 rounded mb-2"></div>
              <div class="skeleton h-3 w-32 rounded"></div>
            </div>
          }
        </div>
      } @else if (kpis()) {
        <!-- KPI Cards Row 1 -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">

          <!-- Vehicles Today -->
          <div class="kpi-card">
            <div class="flex items-start justify-between">
              <p class="text-label-medium text-[var(--md-sys-color-on-surface-variant)] uppercase tracking-wide">
                Vehicles Today
              </p>
              <div class="w-9 h-9 rounded-full bg-primary-50 flex items-center justify-center">
                <span class="material-icons-round text-primary-800 text-xl">directions_car</span>
              </div>
            </div>
            <p class="text-display-small font-bold text-[var(--md-sys-color-on-surface)] mt-2">
              {{ kpis()!.vehiclesToday }}
            </p>
            <a routerLink="/reception" class="text-label-small text-primary-800 hover:underline mt-1">
              View all receptions →
            </a>
          </div>

          <!-- Active Jobs -->
          <div class="kpi-card">
            <div class="flex items-start justify-between">
              <p class="text-label-medium text-[var(--md-sys-color-on-surface-variant)] uppercase tracking-wide">
                Active Jobs
              </p>
              <div class="w-9 h-9 rounded-full bg-warning-50 flex items-center justify-center">
                <span class="material-icons-round text-warning-700 text-xl">build</span>
              </div>
            </div>
            <p class="text-display-small font-bold text-[var(--md-sys-color-on-surface)] mt-2">
              {{ kpis()!.activeJobs }}
            </p>
            <a routerLink="/job-orders/kanban" class="text-label-small text-primary-800 hover:underline mt-1">
              View Kanban →
            </a>
          </div>

          <!-- Revenue Today -->
          <div class="kpi-card">
            <div class="flex items-start justify-between">
              <p class="text-label-medium text-[var(--md-sys-color-on-surface-variant)] uppercase tracking-wide">
                Revenue Today
              </p>
              <div class="w-9 h-9 rounded-full bg-success-50 flex items-center justify-center">
                <span class="material-icons-round text-success-700 text-xl">attach_money</span>
              </div>
            </div>
            <p class="text-display-small font-bold text-[var(--md-sys-color-on-surface)] mt-2">
              {{ kpis()!.revenueToday | currency }}
            </p>
            <p class="text-label-small text-[var(--md-sys-color-on-surface-variant)] mt-1">
              Month: {{ kpis()!.revenueMonth | currency }}
            </p>
          </div>

          <!-- Low Stock Alert -->
          <div class="kpi-card" [class.border-l-4]="kpis()!.lowStockCount > 0"
               [class.border-error-700]="kpis()!.lowStockCount > 0">
            <div class="flex items-start justify-between">
              <p class="text-label-medium text-[var(--md-sys-color-on-surface-variant)] uppercase tracking-wide">
                Low Stock
              </p>
              <div class="w-9 h-9 rounded-full flex items-center justify-center"
                   [class.bg-error-50]="kpis()!.lowStockCount > 0"
                   [class.bg-neutral-90]="kpis()!.lowStockCount === 0">
                <span class="material-icons-round text-xl"
                      [class.text-error-700]="kpis()!.lowStockCount > 0"
                      [class.text-neutral-50]="kpis()!.lowStockCount === 0">
                  warning
                </span>
              </div>
            </div>
            <p class="text-display-small font-bold mt-2"
               [class.text-error-700]="kpis()!.lowStockCount > 0"
               [class.text-neutral-30]="kpis()!.lowStockCount === 0">
              {{ kpis()!.lowStockCount }}
            </p>
            <a routerLink="/inventory/alerts" class="text-label-small text-primary-800 hover:underline mt-1">
              View alerts →
            </a>
          </div>
        </div>

        <!-- KPI Cards Row 2 -->
        <div class="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
          <div class="kpi-card">
            <p class="text-label-medium text-[var(--md-sys-color-on-surface-variant)] uppercase">Pending Quotes</p>
            <p class="text-headline-medium font-bold text-warning-700 mt-2">{{ kpis()!.pendingQuotations }}</p>
            <a routerLink="/quotations" class="text-label-small text-primary-800 hover:underline">Review →</a>
          </div>
          <div class="kpi-card">
            <p class="text-label-medium text-[var(--md-sys-color-on-surface-variant)] uppercase">Overdue Invoices</p>
            <p class="text-headline-medium font-bold mt-2"
               [class.text-error-700]="kpis()!.overdueInvoices > 0"
               [class.text-neutral-30]="kpis()!.overdueInvoices === 0">
              {{ kpis()!.overdueInvoices }}
            </p>
            <a routerLink="/billing/invoices" class="text-label-small text-primary-800 hover:underline">Collect →</a>
          </div>
          <div class="kpi-card col-span-2 md:col-span-1">
            <p class="text-label-medium text-[var(--md-sys-color-on-surface-variant)] uppercase mb-3">
              Technician Workload
            </p>
            <div class="space-y-2">
              @for (tech of kpis()!.technicianWorkload; track tech.id) {
                <div class="flex items-center gap-2">
                  <span class="text-label-small text-[var(--md-sys-color-on-surface)] w-24 truncate">
                    {{ tech.name }}
                  </span>
                  <div class="flex-1 h-2 bg-neutral-90 rounded-full overflow-hidden">
                    <div class="h-full bg-primary-800 rounded-full transition-all"
                         [style.width.%]="Math.min((tech.activeTasks / 5) * 100, 100)">
                    </div>
                  </div>
                  <span class="text-label-small text-[var(--md-sys-color-on-surface-variant)] w-8 text-right">
                    {{ tech.activeTasks }}
                  </span>
                </div>
              }
              @empty {
                <p class="text-body-small text-[var(--md-sys-color-on-surface-variant)]">No technicians</p>
              }
            </div>
          </div>
        </div>

        <!-- Charts Row -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <!-- Vehicle Status Pipeline -->
          <div class="card p-5">
            <h3 class="section-title mb-4">Vehicle Status Pipeline</h3>
            <ejs-accumulationchart
              [id]="'pipeline-chart'"
              [legendSettings]="pieChartLegend"
              [tooltip]="chartTooltip"
              height="250px"
              background="transparent">
              <e-accumulation-series-collection>
                <e-accumulation-series
                  [dataSource]="pipelineData()"
                  xName="status"
                  yName="count"
                  [dataLabel]="pieDataLabel"
                  innerRadius="40%"
                  radius="80%"
                  [palettes]="pipelinePalettes">
                </e-accumulation-series>
              </e-accumulation-series-collection>
            </ejs-accumulationchart>
          </div>

          <!-- Quick Actions -->
          <div class="card p-5">
            <h3 class="section-title mb-4">Quick Actions</h3>
            <div class="grid grid-cols-2 gap-3">
              @for (action of quickActions; track action.label) {
                <a [routerLink]="action.route"
                   class="flex flex-col items-center gap-2 p-4 rounded-lg
                          bg-[var(--md-sys-color-surface-container-low)]
                          hover:bg-[var(--md-sys-color-surface-container)]
                          transition-colors group cursor-pointer">
                  <div class="w-12 h-12 rounded-full flex items-center justify-center"
                       [class]="action.bgClass">
                    <span class="material-icons-round text-2xl" [class]="action.iconClass">
                      {{ action.icon }}
                    </span>
                  </div>
                  <span class="text-label-medium text-center text-[var(--md-sys-color-on-surface)]">
                    {{ action.label }}
                  </span>
                </a>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly http = inject(HttpClient);
  readonly authService = inject(AuthService);

  loading = signal(true);
  kpis = signal<KpiData | null>(null);
  pipelineData = signal<Array<{ status: string; count: number }>>([]);

  readonly Math = Math;

  readonly pieChartLegend = {
    visible: true,
    position: 'Right',
    textStyle: { size: '12px' },
  };

  readonly chartTooltip = { enable: true };

  readonly pieDataLabel = {
    visible: true,
    name: 'count',
    position: 'Inside',
    font: { fontWeight: '600', color: '#fff' },
  };

  readonly pipelinePalettes = [
    '#90CAF9', '#42A5F5', '#1976D2', '#0D47A1',
    '#26A69A', '#00897B', '#004D40',
  ];

  readonly quickActions = [
    { label: 'New Reception', icon: 'add_circle', route: '/reception/new', bgClass: 'bg-primary-50', iconClass: 'text-primary-800' },
    { label: 'Job Kanban', icon: 'view_kanban', route: '/job-orders/kanban', bgClass: 'bg-warning-50', iconClass: 'text-warning-700' },
    { label: 'Gate Log', icon: 'security', route: '/gate-security', bgClass: 'bg-success-50', iconClass: 'text-success-700' },
    { label: 'Vehicle History', icon: 'history', route: '/reports/vehicle-history', bgClass: 'bg-secondary-50', iconClass: 'text-secondary-700' },
    { label: 'Low Stock', icon: 'warning', route: '/inventory/alerts', bgClass: 'bg-error-50', iconClass: 'text-error-700' },
    { label: 'Revenue', icon: 'bar_chart', route: '/reports/revenue', bgClass: 'bg-neutral-90', iconClass: 'text-neutral-40' },
  ];

  greeting = signal('');
  firstName = signal('');
  today = signal('');

  ngOnInit() {
    const hour = new Date().getHours();
    this.greeting.set(hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening');
    this.firstName.set(this.authService.currentUser()?.firstName ?? 'there');
    this.today.set(new Date().toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    }));

    this.loadKpis();
    this.loadPipelineData();
  }

  private loadKpis() {
    this.http
      .get<KpiData>(`${environment.apiUrl}/reports/dashboard-kpis`)
      .subscribe({
        next: (data) => {
          this.kpis.set(data);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  private loadPipelineData() {
    this.http
      .get<Array<{ status: string; count: number }>>(
        `${environment.apiUrl}/reports/vehicle-pipeline`
      )
      .subscribe({
        next: (data) => this.pipelineData.set(data),
      });
  }
}
