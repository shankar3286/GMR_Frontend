import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { GridModule } from '@syncfusion/ej2-angular-grids';
import { environment } from '../../../environments/environment';

interface GateLog {
  id: string;
  type: 'ENTRY' | 'EXIT';
  timestamp: string;
  clearanceGranted: boolean;
  clearanceDeniedReason?: string;
  notes?: string;
  vehicle: {
    plateNumber: string;
    make: string;
    model: string;
    year: number;
    customer?: { name: string; phone: string };
  };
  officer: { firstName: string; lastName: string };
}

interface ClearanceResult {
  cleared: boolean;
  reason?: string;
  message?: string;
  invoice?: {
    invoiceNumber: string;
    status: string;
    amountDue: number;
    total: number;
  };
}

@Component({
  selector: 'app-gate-security',
  standalone: true,
  imports: [CommonModule, FormsModule, GridModule],
  template: `
    <div class="page-container animate-enter">
      <div class="mb-6">
        <h1 class="text-headline-small font-semibold">Gate Security</h1>
        <p class="text-body-medium text-[var(--md-sys-color-on-surface-variant)]">
          Log vehicle entries and exits. Verify payment clearance before allowing exit.
        </p>
      </div>

      <!-- Main Gate Actions -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">

        <!-- Vehicle ENTRY -->
        <div class="card p-6 border-l-4 border-success-700">
          <div class="flex items-center gap-3 mb-5">
            <div class="w-11 h-11 rounded-full bg-success-50 flex items-center justify-center">
              <span class="material-icons-round text-success-700 text-2xl">login</span>
            </div>
            <div>
              <h2 class="text-title-large font-medium">Vehicle ENTRY</h2>
              <p class="text-body-small text-[var(--md-sys-color-on-surface-variant)]">Log a vehicle entering the premises</p>
            </div>
          </div>

          <div class="space-y-4">
            <div>
              <label class="form-label">License Plate Number *</label>
              <input
                type="text"
                class="form-input uppercase font-mono text-xl tracking-widest text-center"
                placeholder="ABC-1234"
                [(ngModel)]="entryPlate"
                (input)="entryPlate = entryPlate.toUpperCase()"
                maxlength="12">
            </div>
            <div>
              <label class="form-label">Notes (Optional)</label>
              <input type="text" class="form-input" placeholder="Purpose of visit..." [(ngModel)]="entryNotes">
            </div>
          </div>

          <button
            type="button"
            class="mt-5 w-full flex items-center justify-center gap-2 px-6 py-3 rounded-lg
                   bg-success-700 text-white text-label-large font-medium
                   hover:bg-success-900 transition-colors shadow-elevation-1"
            [disabled]="logging()"
            (click)="logEntry()">
            @if (logging()) {
              <span class="material-icons-round animate-spin-slow">sync</span>
            } @else {
              <span class="material-icons-round">login</span>
            }
            Log Entry
          </button>

          @if (entryResult()) {
            <div class="mt-4 p-3 rounded-lg animate-enter"
                 [class.bg-success-50]="entryResult()!.success"
                 [class.bg-error-50]="!entryResult()!.success">
              <p class="text-label-medium font-semibold"
                 [class.text-success-700]="entryResult()!.success"
                 [class.text-error-700]="!entryResult()!.success">
                {{ entryResult()!.message }}
              </p>
            </div>
          }
        </div>

        <!-- Vehicle EXIT -->
        <div class="card p-6 border-l-4 border-error-700">
          <div class="flex items-center gap-3 mb-5">
            <div class="w-11 h-11 rounded-full bg-error-50 flex items-center justify-center">
              <span class="material-icons-round text-error-700 text-2xl">logout</span>
            </div>
            <div>
              <h2 class="text-title-large font-medium">Vehicle EXIT</h2>
              <p class="text-body-small text-[var(--md-sys-color-on-surface-variant)]">Check clearance and log exit</p>
            </div>
          </div>

          <div class="space-y-4">
            <div>
              <label class="form-label">License Plate Number *</label>
              <input
                type="text"
                class="form-input uppercase font-mono text-xl tracking-widest text-center"
                placeholder="ABC-1234"
                [(ngModel)]="exitPlate"
                (input)="exitPlate = exitPlate.toUpperCase()"
                (input)="clearanceResult.set(null)"
                maxlength="12">
            </div>
            <div>
              <label class="form-label">Notes (Optional)</label>
              <input type="text" class="form-input" placeholder="Notes..." [(ngModel)]="exitNotes">
            </div>
          </div>

          <!-- Check Clearance First -->
          <div class="flex gap-2 mt-5">
            <button
              type="button"
              class="btn-outline flex-1"
              [disabled]="!exitPlate"
              (click)="checkClearance()">
              <span class="material-icons-round">verified</span>
              Check Clearance
            </button>
            <button
              type="button"
              class="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-full
                     text-label-large font-medium transition-colors shadow-elevation-1"
              [class.bg-error-700]="clearanceResult()?.cleared !== false"
              [class.bg-neutral-60]="clearanceResult()?.cleared === false"
              [class.text-white]="true"
              [disabled]="logging() || clearanceResult()?.cleared === false"
              (click)="logExit()">
              @if (logging()) {
                <span class="material-icons-round animate-spin-slow">sync</span>
              } @else {
                <span class="material-icons-round">logout</span>
              }
              Log Exit
            </button>
          </div>

          <!-- Clearance Result -->
          @if (clearanceResult()) {
            <div class="mt-4 p-4 rounded-lg animate-enter border-2"
                 [class.bg-success-50]="clearanceResult()!.cleared"
                 [class.border-success-700]="clearanceResult()!.cleared"
                 [class.bg-error-50]="!clearanceResult()!.cleared"
                 [class.border-error-700]="!clearanceResult()!.cleared">

              <div class="flex items-start gap-2">
                <span class="material-icons-round text-xl mt-0.5"
                      [class.text-success-700]="clearanceResult()!.cleared"
                      [class.text-error-700]="!clearanceResult()!.cleared">
                  {{ clearanceResult()!.cleared ? 'check_circle' : 'cancel' }}
                </span>
                <div>
                  <p class="text-label-large font-bold"
                     [class.text-success-700]="clearanceResult()!.cleared"
                     [class.text-error-700]="!clearanceResult()!.cleared">
                    {{ clearanceResult()!.cleared ? 'CLEARANCE GRANTED' : 'CLEARANCE DENIED' }}
                  </p>
                  @if (clearanceResult()!.reason) {
                    <p class="text-body-medium text-neutral-30 mt-1">
                      {{ clearanceResult()!.reason }}
                    </p>
                  }
                  @if (clearanceResult()!.invoice) {
                    <div class="mt-2 space-y-0.5">
                      <p class="text-body-small text-neutral-50">
                        Invoice: {{ clearanceResult()!.invoice!.invoiceNumber }}
                      </p>
                      <p class="text-body-small text-neutral-50">
                        Status: <span class="font-semibold">{{ clearanceResult()!.invoice!.status }}</span>
                      </p>
                      @if (!clearanceResult()!.cleared) {
                        <p class="text-label-medium font-bold text-error-700">
                          Balance Due: {{ clearanceResult()!.invoice!.amountDue | currency }}
                        </p>
                      }
                    </div>
                  }
                </div>
              </div>
            </div>
          }

          @if (exitResult()) {
            <div class="mt-3 p-3 rounded-lg animate-enter"
                 [class.bg-success-50]="exitResult()!.success"
                 [class.bg-error-50]="!exitResult()!.success">
              <p class="text-label-medium font-semibold"
                 [class.text-success-700]="exitResult()!.success"
                 [class.text-error-700]="!exitResult()!.success">
                {{ exitResult()!.message }}
              </p>
            </div>
          }
        </div>
      </div>

      <!-- Today's Log Summary -->
      <div class="grid grid-cols-3 gap-4 mb-6">
        <div class="kpi-card text-center">
          <span class="material-icons-round text-success-700 text-2xl">login</span>
          <p class="text-display-small font-bold text-neutral-10 mt-1">{{ todaySummary().entries }}</p>
          <p class="text-label-small text-neutral-50">Entries Today</p>
        </div>
        <div class="kpi-card text-center">
          <span class="material-icons-round text-error-700 text-2xl">logout</span>
          <p class="text-display-small font-bold text-neutral-10 mt-1">{{ todaySummary().exits }}</p>
          <p class="text-label-small text-neutral-50">Exits Today</p>
        </div>
        <div class="kpi-card text-center">
          <span class="material-icons-round text-warning-700 text-2xl">warning</span>
          <p class="text-display-small font-bold text-warning-700 mt-1">{{ todaySummary().denied }}</p>
          <p class="text-label-small text-neutral-50">Denied Exits</p>
        </div>
      </div>

      <!-- Today's Gate Logs -->
      <div class="card overflow-hidden">
        <div class="p-4 border-b border-[var(--md-sys-color-outline-variant)] flex items-center justify-between">
          <h3 class="text-title-medium font-medium">Today's Gate Log</h3>
          <button type="button" class="btn-text" (click)="loadTodayLogs()">
            <span class="material-icons-round">refresh</span> Refresh
          </button>
        </div>

        <ejs-grid
          [dataSource]="todayLogs()"
          [allowPaging]="true"
          [pageSettings]="{ pageSize: 15 }"
          [allowSorting]="true"
          height="400px">
          <e-columns>
            <e-column field="timestamp" headerText="Time" width="120" type="date"
                      [format]="{ type: 'dateTime', format: 'HH:mm:ss' }"></e-column>
            <e-column field="type" headerText="Type" width="90">
              <ng-template #template let-data>
                <span class="badge" [class.badge-success]="data.type === 'ENTRY'" [class.badge-error]="data.type === 'EXIT'">
                  {{ data.type }}
                </span>
              </ng-template>
            </e-column>
            <e-column field="vehicle.plateNumber" headerText="Plate" width="110"></e-column>
            <e-column headerText="Vehicle" width="180">
              <ng-template #template let-data>
                {{ data.vehicle.year }} {{ data.vehicle.make }} {{ data.vehicle.model }}
              </ng-template>
            </e-column>
            <e-column headerText="Customer" width="160">
              <ng-template #template let-data>
                {{ data.vehicle.customer?.name ?? 'Unknown' }}
              </ng-template>
            </e-column>
            <e-column field="clearanceGranted" headerText="Clearance" width="120">
              <ng-template #template let-data>
                @if (data.type === 'EXIT') {
                  <span class="badge" [class.badge-success]="data.clearanceGranted" [class.badge-error]="!data.clearanceGranted">
                    {{ data.clearanceGranted ? 'Granted' : 'Denied' }}
                  </span>
                } @else {
                  <span class="text-neutral-50 text-label-small">—</span>
                }
              </ng-template>
            </e-column>
            <e-column field="notes" headerText="Notes" width="200"></e-column>
            <e-column headerText="Officer" width="140">
              <ng-template #template let-data>
                {{ data.officer.firstName }} {{ data.officer.lastName }}
              </ng-template>
            </e-column>
          </e-columns>
        </ejs-grid>
      </div>
    </div>
  `,
})
export class GateSecurityComponent implements OnInit {
  private readonly http = inject(HttpClient);

  entryPlate = '';
  entryNotes = '';
  exitPlate = '';
  exitNotes = '';

  logging = signal(false);
  clearanceResult = signal<ClearanceResult | null>(null);
  entryResult = signal<{ success: boolean; message: string } | null>(null);
  exitResult = signal<{ success: boolean; message: string } | null>(null);
  todayLogs = signal<GateLog[]>([]);
  todaySummary = signal({ entries: 0, exits: 0, denied: 0 });

  ngOnInit() {
    this.loadTodayLogs();
  }

  checkClearance() {
    if (!this.exitPlate) return;
    this.http
      .get<ClearanceResult>(`${environment.apiUrl}/gate-security/clearance/${this.exitPlate}`)
      .subscribe({
        next: (result) => this.clearanceResult.set(result),
        error: () => this.clearanceResult.set({ cleared: false, reason: 'Vehicle not found' }),
      });
  }

  logEntry() {
    if (!this.entryPlate || this.logging()) return;
    this.logging.set(true);
    this.entryResult.set(null);

    this.http
      .post<GateLog>(`${environment.apiUrl}/gate-security/entry`, {
        plateNumber: this.entryPlate,
        notes: this.entryNotes,
      })
      .subscribe({
        next: (log) => {
          this.entryResult.set({ success: true, message: `Entry logged for ${log.vehicle.plateNumber}` });
          this.entryPlate = '';
          this.entryNotes = '';
          this.logging.set(false);
          this.loadTodayLogs();
        },
        error: (err) => {
          this.entryResult.set({ success: false, message: err.error?.message ?? 'Entry logging failed' });
          this.logging.set(false);
        },
      });
  }

  logExit() {
    if (!this.exitPlate || this.logging()) return;
    if (this.clearanceResult()?.cleared === false) return;

    this.logging.set(true);
    this.exitResult.set(null);

    this.http
      .post<{ clearance: ClearanceResult; vehicle: { plateNumber: string } }>(
        `${environment.apiUrl}/gate-security/exit`,
        { plateNumber: this.exitPlate, notes: this.exitNotes },
      )
      .subscribe({
        next: (result) => {
          this.exitResult.set({
            success: result.clearance.cleared,
            message: result.clearance.cleared
              ? `Exit logged for ${result.vehicle.plateNumber}`
              : `Exit DENIED: ${result.clearance.reason}`,
          });
          this.clearanceResult.set(result.clearance);
          this.exitPlate = '';
          this.exitNotes = '';
          this.logging.set(false);
          this.loadTodayLogs();
        },
        error: (err) => {
          this.exitResult.set({ success: false, message: err.error?.message ?? 'Exit logging failed' });
          this.logging.set(false);
        },
      });
  }

  loadTodayLogs() {
    this.http
      .get<{ data: GateLog[]; summary: { totalEntries: number; totalExits: number; deniedExits: number } }>(
        `${environment.apiUrl}/gate-security/today`
      )
      .subscribe({
        next: (response) => {
          this.todayLogs.set(response.data);
          this.todaySummary.set({
            entries: response.summary.totalEntries,
            exits: response.summary.totalExits,
            denied: response.summary.deniedExits,
          });
        },
      });
  }
}
