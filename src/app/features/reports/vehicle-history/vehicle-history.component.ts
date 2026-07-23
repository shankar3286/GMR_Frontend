import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { TimelineModule } from '@syncfusion/ej2-angular-layouts';
import { AccordionModule } from '@syncfusion/ej2-angular-navigations';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-vehicle-history',
  standalone: true,
  imports: [CommonModule, FormsModule, TimelineModule, AccordionModule],
  template: `
    <div class="page-container animate-enter">
      <div class="mb-6">
        <h1 class="text-headline-small font-semibold">Vehicle History</h1>
        <p class="text-body-medium text-[var(--md-sys-color-on-surface-variant)]">
          Enter a license plate number to view complete service history
        </p>
      </div>

      <!-- Search Box -->
      <div class="card p-6 mb-6">
        <div class="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
          <div class="flex-1">
            <input
              type="text"
              class="form-input uppercase font-mono text-xl tracking-widest text-center w-full"
              placeholder="Enter Plate Number"
              [(ngModel)]="searchPlate"
              (input)="searchPlate = searchPlate.toUpperCase()"
              (keydown.enter)="search()"
              maxlength="12">
          </div>
          <button
            type="button"
            class="btn-primary px-8"
            [disabled]="!searchPlate || loading()"
            (click)="search()">
            @if (loading()) {
              <span class="material-icons-round animate-spin-slow">sync</span>
            } @else {
              <span class="material-icons-round">search</span>
            }
            Search
          </button>
        </div>
      </div>

      @if (vehicleData()) {
        <!-- Vehicle Info Banner -->
        <div class="card p-5 mb-6 border-l-4 border-primary-800 animate-enter">
          <div class="flex flex-col sm:flex-row sm:items-center gap-4">
            <div class="w-14 h-14 rounded-full bg-primary-50 flex items-center justify-center flex-shrink-0">
              <span class="material-icons-round text-primary-800 text-3xl">directions_car</span>
            </div>
            <div class="flex-1">
              <p class="text-headline-small font-bold text-[var(--md-sys-color-on-surface)]">
                {{ vehicleData()!.plateNumber }}
              </p>
              <p class="text-title-medium text-[var(--md-sys-color-on-surface-variant)]">
                {{ vehicleData()!.year }} {{ vehicleData()!.make }} {{ vehicleData()!.model }}
                @if (vehicleData()!.color) { — {{ vehicleData()!.color }} }
              </p>
            </div>
            <div class="text-right">
              <p class="text-body-small text-[var(--md-sys-color-on-surface-variant)]">Customer</p>
              <p class="text-title-small font-semibold">{{ vehicleData()!.customer.name }}</p>
              <p class="text-body-medium text-[var(--md-sys-color-on-surface-variant)]">{{ vehicleData()!.customer.phone }}</p>
            </div>
          </div>

          <!-- Stats -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-[var(--md-sys-color-outline-variant)]">
            <div class="text-center">
              <p class="text-display-small font-bold text-primary-800">{{ vehicleData()!.receptions.length }}</p>
              <p class="text-label-small text-neutral-50">Total Visits</p>
            </div>
            <div class="text-center">
              <p class="text-display-small font-bold text-neutral-10">{{ vehicleData()!.mileage | number }}</p>
              <p class="text-label-small text-neutral-50">Current km</p>
            </div>
            <div class="text-center">
              <p class="text-display-small font-bold text-success-700">
                {{ totalSpend() | currency }}
              </p>
              <p class="text-label-small text-neutral-50">Total Spent</p>
            </div>
            <div class="text-center">
              <p class="text-display-small font-bold text-neutral-10">{{ vehicleData()!.gateLogs.length }}</p>
              <p class="text-label-small text-neutral-50">Gate Logs</p>
            </div>
          </div>
        </div>

        <!-- Service History Timeline -->
        <div class="card p-5 mb-6 animate-enter">
          <h2 class="text-title-large font-medium mb-5">Service History</h2>

          @if (vehicleData()!.receptions.length === 0) {
            <div class="text-center py-8">
              <span class="material-icons-round text-neutral-60 text-5xl">history</span>
              <p class="text-body-large text-neutral-50 mt-2">No service history found</p>
            </div>
          }

          <ejs-accordion [expandMode]="'Multiple'">
            <e-accordionitems>
              @for (reception of vehicleData()!.receptions; track reception.id; let i = $index) {
                <e-accordionitem [expanded]="i === 0">
                  <ng-template #header>
                    <div class="flex items-center gap-3 py-1">
                      <span class="badge"
                            [class.badge-success]="reception.status === 'DELIVERED'"
                            [class.badge-error]="reception.status === 'CANCELLED'"
                            [class.badge-warning]="['IN_PROGRESS','QUOTED','APPROVED'].includes(reception.status)"
                            [class.badge-neutral]="!['DELIVERED','CANCELLED','IN_PROGRESS','QUOTED','APPROVED'].includes(reception.status)">
                        {{ reception.status }}
                      </span>
                      <span class="text-label-large font-medium">
                        {{ reception.createdAt | date:'mediumDate' }}
                      </span>
                      <span class="text-body-medium text-neutral-50">
                        — Mileage: {{ reception.mileageAtReception | number }} km
                      </span>
                      @if (reception.invoice) {
                        <span class="ml-auto text-label-medium font-bold text-success-700">
                          {{ reception.invoice.total | currency }}
                        </span>
                      }
                    </div>
                  </ng-template>
                  <ng-template #content>
                    <div class="p-4 grid grid-cols-1 sm:grid-cols-2 gap-6">

                      <!-- Complaints -->
                      @if (reception.complaintsNotes) {
                        <div>
                          <p class="text-label-medium font-semibold text-neutral-40 uppercase mb-2">
                            Customer Complaints
                          </p>
                          <p class="text-body-medium text-neutral-20">{{ reception.complaintsNotes }}</p>
                        </div>
                      }

                      <!-- Inspection -->
                      @if (reception.inspection) {
                        <div>
                          <p class="text-label-medium font-semibold text-neutral-40 uppercase mb-2">
                            Inspection
                          </p>
                          <p class="text-body-medium">Condition: {{ reception.inspection.overallCondition }}</p>
                          @if (reception.inspection.photos.length > 0) {
                            <div class="flex flex-wrap gap-2 mt-2">
                              @for (photo of reception.inspection.photos.slice(0, 4); track photo.id) {
                                <img [src]="photo.url" [alt]="photo.caption"
                                     class="w-16 h-16 object-cover rounded border border-neutral-90 cursor-pointer"
                                     (click)="openPhoto(photo.url)">
                              }
                              @if (reception.inspection.photos.length > 4) {
                                <div class="w-16 h-16 rounded border border-neutral-90 bg-neutral-90
                                            flex items-center justify-center text-label-medium text-neutral-50">
                                  +{{ reception.inspection.photos.length - 4 }}
                                </div>
                              }
                            </div>
                          }
                        </div>
                      }

                      <!-- Invoice -->
                      @if (reception.invoice) {
                        <div class="sm:col-span-2">
                          <p class="text-label-medium font-semibold text-neutral-40 uppercase mb-2">
                            Invoice
                          </p>
                          <div class="grid grid-cols-3 gap-4 text-center">
                            <div>
                              <p class="text-body-small text-neutral-50">Subtotal</p>
                              <p class="text-label-large font-bold">{{ reception.invoice.subtotal | currency }}</p>
                            </div>
                            <div>
                              <p class="text-body-small text-neutral-50">Tax</p>
                              <p class="text-label-large font-bold">{{ reception.invoice.taxAmount | currency }}</p>
                            </div>
                            <div>
                              <p class="text-body-small text-neutral-50">Total</p>
                              <p class="text-label-large font-bold text-success-700">{{ reception.invoice.total | currency }}</p>
                            </div>
                          </div>
                        </div>
                      }
                    </div>
                  </ng-template>
                </e-accordionitem>
              }
            </e-accordionitems>
          </ejs-accordion>
        </div>

        <!-- Gate Logs -->
        @if (vehicleData()!.gateLogs.length > 0) {
          <div class="card p-5 animate-enter">
            <h2 class="text-title-large font-medium mb-4">Gate Access Log</h2>
            <div class="overflow-x-auto">
              <table class="w-full text-left">
                <thead>
                  <tr class="border-b border-[var(--md-sys-color-outline-variant)]">
                    <th class="py-2 pr-4 text-label-medium text-neutral-50 uppercase">Date/Time</th>
                    <th class="py-2 pr-4 text-label-medium text-neutral-50 uppercase">Type</th>
                    <th class="py-2 pr-4 text-label-medium text-neutral-50 uppercase">Clearance</th>
                    <th class="py-2 pr-4 text-label-medium text-neutral-50 uppercase">Officer</th>
                    <th class="py-2 text-label-medium text-neutral-50 uppercase">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  @for (log of vehicleData()!.gateLogs; track log.id) {
                    <tr class="border-b border-[var(--md-sys-color-surface-container)]
                               hover:bg-[var(--md-sys-color-surface-container-low)]">
                      <td class="py-2.5 pr-4 text-body-medium">
                        {{ log.timestamp | date:'short' }}
                      </td>
                      <td class="py-2.5 pr-4">
                        <span class="badge"
                              [class.badge-success]="log.type === 'ENTRY'"
                              [class.badge-error]="log.type === 'EXIT'">
                          {{ log.type }}
                        </span>
                      </td>
                      <td class="py-2.5 pr-4">
                        @if (log.type === 'EXIT') {
                          <span class="badge"
                                [class.badge-success]="log.clearanceGranted"
                                [class.badge-error]="!log.clearanceGranted">
                            {{ log.clearanceGranted ? 'Granted' : 'Denied' }}
                          </span>
                        } @else {
                          <span class="text-neutral-50">—</span>
                        }
                      </td>
                      <td class="py-2.5 pr-4 text-body-medium">
                        {{ log.officer.firstName }} {{ log.officer.lastName }}
                      </td>
                      <td class="py-2.5 text-body-small text-neutral-50">{{ log.notes ?? '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }
      }

      @if (notFound()) {
        <div class="card p-8 text-center animate-enter">
          <span class="material-icons-round text-neutral-60 text-5xl">search_off</span>
          <h2 class="text-title-large text-neutral-30 mt-3">No vehicle found</h2>
          <p class="text-body-medium text-neutral-50 mt-1">
            No vehicle with plate number "{{ searchPlate }}" found in the system.
          </p>
        </div>
      }
    </div>
  `,
})
export class VehicleHistoryComponent {
  private readonly http = inject(HttpClient);

  searchPlate = '';
  loading = signal(false);
  vehicleData = signal<any>(null);
  notFound = signal(false);

  totalSpend = () => {
    const data = this.vehicleData();
    if (!data) return 0;
    return data.receptions.reduce(
      (acc: number, r: any) => acc + (r.invoice ? Number(r.invoice.total) : 0),
      0,
    );
  };

  search() {
    if (!this.searchPlate || this.loading()) return;
    this.loading.set(true);
    this.vehicleData.set(null);
    this.notFound.set(false);

    this.http
      .get<any>(`${environment.apiUrl}/vehicles/history/${this.searchPlate}`)
      .subscribe({
        next: (data) => {
          this.vehicleData.set(data);
          this.loading.set(false);
        },
        error: () => {
          this.notFound.set(true);
          this.loading.set(false);
        },
      });
  }

  openPhoto(url: string) {
    window.open(url, '_blank');
  }
}
