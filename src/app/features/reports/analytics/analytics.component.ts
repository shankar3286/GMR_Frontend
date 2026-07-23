import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AccumulationChartModule } from '@syncfusion/ej2-angular-charts';
import {
  AccumulationDataLabelService,
  AccumulationTooltipService,
  AccumulationLegendService,
} from '@syncfusion/ej2-angular-charts';
import { environment } from '../../../../environments/environment';

interface KpiData {
  vehiclesToday: number;
  activeJobs: number;
  revenueToday: number;
  revenueMonth: number;
}

interface PipelineEntry {
  status: string;
  count: number;
}

interface TechnicianPerformance {
  id: string;
  name: string;
  completedJobs: number;
  activeJobs: number;
  totalRevenue?: number;
}

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule, AccumulationChartModule],
  providers: [AccumulationDataLabelService, AccumulationTooltipService, AccumulationLegendService],
  template: `
    <div class="page-container animate-enter">
      <!-- Header -->
      <div class="mb-6">
        <h1 class="text-2xl font-semibold text-primary-800">Analytics Dashboard</h1>
        <p class="text-sm text-gray-500 mt-1">Performance overview and key metrics</p>
      </div>

      <!-- KPI Cards -->
      @if (kpiLoading()) {
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          @for (i of [1,2,3,4]; track i) {
            <div class="kpi-card">
              <div class="skeleton h-4 w-24 rounded mb-3"></div>
              <div class="skeleton h-8 w-16 rounded"></div>
            </div>
          }
        </div>
      } @else {
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div class="kpi-card">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Vehicles Today</p>
            <p class="text-3xl font-bold text-primary-800">{{ kpis()?.vehiclesToday ?? 0 }}</p>
          </div>
          <div class="kpi-card">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Active Jobs</p>
            <p class="text-3xl font-bold text-warning-700">{{ kpis()?.activeJobs ?? 0 }}</p>
          </div>
          <div class="kpi-card">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Revenue Today</p>
            <p class="text-3xl font-bold text-success-700">{{ (kpis()?.revenueToday ?? 0) | currency:'USD':'symbol':'1.0-0' }}</p>
          </div>
          <div class="kpi-card">
            <p class="text-xs text-gray-500 uppercase tracking-wider mb-1">Revenue This Month</p>
            <p class="text-3xl font-bold text-primary-800">{{ (kpis()?.revenueMonth ?? 0) | currency:'USD':'symbol':'1.0-0' }}</p>
          </div>
        </div>
      }

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <!-- Vehicle Pipeline Pie Chart -->
        <div class="card">
          <h2 class="section-title mb-4">Vehicle Pipeline</h2>
          @if (pipelineLoading()) {
            <div class="skeleton h-64 rounded-lg"></div>
          } @else if (pipelineData().length > 0) {
            <ejs-accumulationchart height="250px" background="transparent">
              <e-accumulation-series-collection>
                <e-accumulation-series
                  [dataSource]="pipelineData()"
                  xName="status"
                  yName="count"
                  [dataLabel]="{ visible: true, position: 'Inside' }"
                  innerRadius="40%">
                </e-accumulation-series>
              </e-accumulation-series-collection>
            </ejs-accumulationchart>
          } @else {
            <div class="flex items-center justify-center h-48 text-gray-400">
              <div class="text-center">
                <span class="material-icons-round text-4xl block mb-2">donut_large</span>
                <p>No pipeline data available</p>
              </div>
            </div>
          }
        </div>

        <!-- Pipeline Summary Table -->
        <div class="card">
          <h2 class="section-title mb-4">Pipeline Breakdown</h2>
          @if (pipelineLoading()) {
            <div class="space-y-2">
              @for (i of [1,2,3,4]; track i) {
                <div class="skeleton h-8 rounded"></div>
              }
            </div>
          } @else {
            <div class="space-y-2">
              @for (entry of pipelineData(); track entry.status) {
                <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span class="text-sm font-medium text-gray-700">{{ entry.status }}</span>
                  <div class="flex items-center gap-3">
                    <div class="w-32 bg-gray-200 rounded-full h-2">
                      <div class="bg-primary-800 h-2 rounded-full"
                        [style.width.%]="pipelineTotal() > 0 ? (entry.count / pipelineTotal()) * 100 : 0">
                      </div>
                    </div>
                    <span class="text-sm font-bold text-gray-900 w-8 text-right">{{ entry.count }}</span>
                  </div>
                </div>
              }
              @empty {
                <p class="text-center text-gray-400 py-4">No data available</p>
              }
            </div>
          }
        </div>
      </div>

      <!-- Technician Performance -->
      <div class="card">
        <h2 class="section-title mb-4">Technician Performance</h2>
        @if (techLoading()) {
          <div class="space-y-3">
            @for (i of [1,2,3]; track i) {
              <div class="skeleton h-12 rounded"></div>
            }
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-primary-50 text-primary-800">
                <tr>
                  <th class="px-4 py-3 text-left font-semibold">Technician</th>
                  <th class="px-4 py-3 text-center font-semibold">Active Jobs</th>
                  <th class="px-4 py-3 text-center font-semibold">Completed Jobs</th>
                  @if (hasTechRevenue()) {
                    <th class="px-4 py-3 text-right font-semibold">Revenue</th>
                  }
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                @for (tech of techPerformance(); track tech.id) {
                  <tr class="hover:bg-gray-50">
                    <td class="px-4 py-3 font-medium text-gray-900">{{ tech.name }}</td>
                    <td class="px-4 py-3 text-center">
                      <span class="badge badge-warning">{{ tech.activeJobs }}</span>
                    </td>
                    <td class="px-4 py-3 text-center">
                      <span class="badge badge-success">{{ tech.completedJobs }}</span>
                    </td>
                    @if (hasTechRevenue()) {
                      <td class="px-4 py-3 text-right font-semibold text-gray-900">
                        {{ (tech.totalRevenue ?? 0) | currency:'USD':'symbol':'1.2-2' }}
                      </td>
                    }
                  </tr>
                }
                @empty {
                  <tr>
                    <td [attr.colspan]="hasTechRevenue() ? 4 : 3" class="px-4 py-8 text-center text-gray-400">
                      No technician data available
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `,
})
export class AnalyticsComponent implements OnInit {
  private http = inject(HttpClient);

  kpis = signal<KpiData | null>(null);
  kpiLoading = signal(true);

  pipelineData = signal<PipelineEntry[]>([]);
  pipelineLoading = signal(true);
  pipelineTotal = signal(0);

  techPerformance = signal<TechnicianPerformance[]>([]);
  techLoading = signal(true);

  hasTechRevenue(): boolean {
    return this.techPerformance().some((t) => t.totalRevenue !== undefined);
  }

  ngOnInit() {
    this.loadKPIs();
    this.loadPipeline();
    this.loadTechPerformance();
  }

  loadKPIs() {
    this.kpiLoading.set(true);
    this.http.get<any>(`${environment.apiUrl}/reports/dashboard-kpis`).subscribe({
      next: (res) => {
        this.kpis.set(res.data ?? res);
        this.kpiLoading.set(false);
      },
      error: () => {
        this.kpis.set(null);
        this.kpiLoading.set(false);
      },
    });
  }

  loadPipeline() {
    this.pipelineLoading.set(true);
    this.http.get<any>(`${environment.apiUrl}/reports/vehicle-pipeline`).subscribe({
      next: (res) => {
        const data: PipelineEntry[] = res.data ?? res ?? [];
        const list = Array.isArray(data) ? data : [];
        this.pipelineData.set(list);
        this.pipelineTotal.set(list.reduce((s, e) => s + e.count, 0));
        this.pipelineLoading.set(false);
      },
      error: () => {
        this.pipelineData.set([]);
        this.pipelineLoading.set(false);
      },
    });
  }

  loadTechPerformance() {
    this.techLoading.set(true);
    this.http.get<any>(`${environment.apiUrl}/reports/technician-performance`).subscribe({
      next: (res) => {
        const data = res.data ?? res ?? [];
        this.techPerformance.set(Array.isArray(data) ? data : []);
        this.techLoading.set(false);
      },
      error: () => {
        this.techPerformance.set([]);
        this.techLoading.set(false);
      },
    });
  }
}
