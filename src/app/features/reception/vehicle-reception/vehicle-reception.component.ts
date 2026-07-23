import {
  Component,
  OnInit,
  inject,
  signal,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormsModule,
  FormBuilder,
  Validators,
  FormGroup,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { SignatureComponent, SignatureModule, UploaderModule } from '@syncfusion/ej2-angular-inputs';
import { environment } from '../../../../environments/environment';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs';

interface PlateSearchResult {
  found: boolean;
  vehicle?: {
    id: string;
    plateNumber: string;
    make: string;
    model: string;
    year: number;
    color: string;
    mileage: number;
    fuelType: string;
    customer: { id: string; name: string; phone: string; email?: string };
    activeReceptions: Array<{ id: string; status: string }>;
  };
}

@Component({
  selector: 'app-vehicle-reception',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink, SignatureModule, UploaderModule],
  template: `
    <div class="page-container max-w-4xl mx-auto animate-enter">
      <!-- Header -->
      <div class="flex items-center gap-3 mb-6">
        <button type="button" class="btn-text p-2" onclick="history.back()">
          <span class="material-icons-round">arrow_back</span>
        </button>
        <div>
          <h1 class="text-headline-small font-semibold">New Vehicle Reception</h1>
          <p class="text-body-medium text-[var(--md-sys-color-on-surface-variant)]">
            Enter plate number to start the reception workflow
          </p>
        </div>
      </div>

      <!-- Progress Steps -->
      <div class="flex items-center gap-0 mb-8">
        @for (step of steps; track step.label; let i = $index) {
          <div class="flex items-center" [class.flex-1]="i < steps.length - 1">
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 rounded-full flex items-center justify-center text-label-small font-bold transition-colors"
                   [class.bg-primary-800]="currentStep() >= i + 1"
                   [class.text-white]="currentStep() >= i + 1"
                   [class.bg-neutral-90]="currentStep() < i + 1"
                   [class.text-neutral-50]="currentStep() < i + 1">
                @if (currentStep() > i + 1) {
                  <span class="material-icons-round text-sm">check</span>
                } @else {
                  {{ i + 1 }}
                }
              </div>
              <span class="text-label-medium hidden sm:block"
                    [class.text-primary-800]="currentStep() >= i + 1"
                    [class.text-neutral-50]="currentStep() < i + 1">
                {{ step.label }}
              </span>
            </div>
            @if (i < steps.length - 1) {
              <div class="flex-1 h-0.5 mx-3 transition-colors"
                   [class.bg-primary-800]="currentStep() > i + 1"
                   [class.bg-neutral-90]="currentStep() <= i + 1">
              </div>
            }
          </div>
        }
      </div>

      <!-- Step 1: Plate Number Lookup -->
      @if (currentStep() === 1) {
        <div class="card p-6 animate-enter">
          <h2 class="text-title-large font-medium mb-6">
            <span class="material-icons-round text-primary-800 align-middle mr-2">pin</span>
            Enter Plate Number
          </h2>

          <div class="max-w-sm mx-auto">
            <label class="form-label">License Plate Number *</label>
            <div class="flex gap-2">
              <input
                #plateInput
                type="text"
                placeholder="e.g. ABC-1234"
                [formControl]="plateControl"
                class="form-input flex-1 uppercase font-mono text-xl tracking-wider text-center"
                (input)="onPlateInput($event)"
                (keydown.enter)="searchPlate()"
                maxlength="12"
                autocomplete="off"
                autocorrect="off"
                spellcheck="false">
              <button
                type="button"
                class="btn-primary"
                [disabled]="searching()"
                (click)="searchPlate()">
                @if (searching()) {
                  <span class="material-icons-round animate-spin-slow text-xl">sync</span>
                } @else {
                  <span class="material-icons-round text-xl">search</span>
                }
              </button>
            </div>

            <!-- Search Result -->
            @if (searchResult()) {
              <div class="mt-4 animate-enter">
                @if (searchResult()!.found && searchResult()!.vehicle) {
                  <div class="p-4 rounded-lg border-2 border-success-700 bg-success-50">
                    <div class="flex items-start gap-3">
                      <span class="material-icons-round text-success-700 text-2xl mt-0.5">check_circle</span>
                      <div class="flex-1">
                        <p class="text-label-large font-semibold text-success-700">Vehicle Found</p>
                        <p class="text-body-large font-bold text-neutral-10 mt-1">
                          {{ searchResult()!.vehicle!.year }} {{ searchResult()!.vehicle!.make }} {{ searchResult()!.vehicle!.model }}
                        </p>
                        <p class="text-body-medium text-neutral-40">
                          Color: {{ searchResult()!.vehicle!.color }} | Fuel: {{ searchResult()!.vehicle!.fuelType }}
                        </p>
                        <p class="text-body-medium text-neutral-40">
                          Last mileage: {{ searchResult()!.vehicle!.mileage | number }} km
                        </p>
                        <div class="mt-2 pt-2 border-t border-success-200">
                          <p class="text-label-medium font-semibold text-neutral-30">Customer:</p>
                          <p class="text-body-medium text-neutral-20">{{ searchResult()!.vehicle!.customer.name }}</p>
                          <p class="text-body-medium text-neutral-40">{{ searchResult()!.vehicle!.customer.phone }}</p>
                        </div>

                        @if (searchResult()!.vehicle!.activeReceptions.length > 0) {
                          <div class="mt-2 p-2 bg-warning-50 rounded border border-warning-400">
                            <p class="text-label-small text-warning-700 font-medium">
                              ⚠️ Vehicle has an active service in progress
                            </p>
                          </div>
                        }
                      </div>
                    </div>

                    <div class="flex gap-2 mt-4">
                      <button type="button" class="btn-primary flex-1" (click)="proceedWithExistingVehicle()">
                        Proceed with This Vehicle
                      </button>
                    </div>
                  </div>
                } @else {
                  <div class="p-4 rounded-lg border-2 border-primary-200 bg-primary-50">
                    <div class="flex items-start gap-3">
                      <span class="material-icons-round text-primary-800 text-2xl mt-0.5">info</span>
                      <div class="flex-1">
                        <p class="text-label-large font-semibold text-primary-900">New Vehicle</p>
                        <p class="text-body-medium text-primary-700 mt-1">
                          No record found for plate <strong>{{ plateControl.value }}</strong>.
                          Register this as a new vehicle.
                        </p>
                      </div>
                    </div>
                    <button type="button" class="btn-primary w-full mt-4" (click)="registerNewVehicle()">
                      Register New Vehicle
                    </button>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      }

      <!-- Step 2: Vehicle & Customer Info -->
      @if (currentStep() === 2) {
        <form [formGroup]="vehicleForm" class="space-y-6 animate-enter">
          <div class="card p-6">
            <h2 class="text-title-large font-medium mb-6">
              <span class="material-icons-round text-primary-800 align-middle mr-2">directions_car</span>
              Vehicle Information
            </h2>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="form-label">Plate Number *</label>
                <input type="text" formControlName="plateNumber"
                       class="form-input uppercase font-mono tracking-wider" readonly>
              </div>
              <div>
                <label class="form-label">Make (Brand) *</label>
                <input type="text" formControlName="make" class="form-input" placeholder="Toyota, Honda...">
              </div>
              <div>
                <label class="form-label">Model *</label>
                <input type="text" formControlName="model" class="form-input" placeholder="Corolla, Civic...">
              </div>
              <div>
                <label class="form-label">Year *</label>
                <input type="number" formControlName="year" class="form-input" placeholder="2020">
              </div>
              <div>
                <label class="form-label">Color</label>
                <input type="text" formControlName="color" class="form-input" placeholder="White, Black...">
              </div>
              <div>
                <label class="form-label">Fuel Type *</label>
                <select formControlName="fuelType" class="form-input">
                  <option value="PETROL">Petrol</option>
                  <option value="DIESEL">Diesel</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="ELECTRIC">Electric</option>
                  <option value="LPG">LPG</option>
                </select>
              </div>
              <div>
                <label class="form-label">VIN (Optional)</label>
                <input type="text" formControlName="vin" class="form-input uppercase" placeholder="17-char VIN">
              </div>
              <div>
                <label class="form-label">Current Mileage (km) *</label>
                <input type="number" formControlName="mileage" class="form-input" placeholder="50000">
              </div>
            </div>
          </div>

          <div class="card p-6">
            <h2 class="text-title-large font-medium mb-6">
              <span class="material-icons-round text-secondary-700 align-middle mr-2">person</span>
              Customer Information
            </h2>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="sm:col-span-2">
                <label class="form-label">Full Name *</label>
                <input type="text" formControlName="customerName" class="form-input" placeholder="Customer full name">
              </div>
              <div>
                <label class="form-label">Phone Number *</label>
                <input type="tel" formControlName="customerPhone" class="form-input" placeholder="+1 234 567 8900">
              </div>
              <div>
                <label class="form-label">Email</label>
                <input type="email" formControlName="customerEmail" class="form-input" placeholder="customer@email.com">
              </div>
              <div class="sm:col-span-2">
                <label class="form-label">Address</label>
                <input type="text" formControlName="customerAddress" class="form-input" placeholder="Street, City...">
              </div>
              <div>
                <label class="form-label">National ID</label>
                <input type="text" formControlName="customerNationalId" class="form-input">
              </div>
            </div>
          </div>

          <div class="flex justify-between gap-3">
            <button type="button" class="btn-outline" (click)="currentStep.set(1)">
              <span class="material-icons-round">arrow_back</span> Back
            </button>
            <button type="button" class="btn-primary" [disabled]="vehicleForm.invalid" (click)="nextStep()">
              Next <span class="material-icons-round">arrow_forward</span>
            </button>
          </div>
        </form>
      }

      <!-- Step 3: Complaints & Signature -->
      @if (currentStep() === 3) {
        <div class="space-y-6 animate-enter">
          <div class="card p-6">
            <h2 class="text-title-large font-medium mb-6">
              <span class="material-icons-round text-warning-700 align-middle mr-2">report_problem</span>
              Customer Complaints
            </h2>

            <div>
              <label class="form-label">Complaints & Notes *</label>
              <textarea
                class="form-input resize-none"
                rows="5"
                placeholder="Describe what the customer reported: unusual noises, warning lights, performance issues, etc."
                [(ngModel)]="complaintsText">
              </textarea>
            </div>

            <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="form-label">Estimated Completion</label>
                <input type="datetime-local" class="form-input" [(ngModel)]="estimatedCompletion">
              </div>
              <div>
                <label class="form-label">Current Mileage at Reception</label>
                <input type="number" class="form-input" [(ngModel)]="mileageAtReception"
                       placeholder="Enter odometer reading">
              </div>
            </div>
          </div>

          <div class="card p-6">
            <h2 class="text-title-large font-medium mb-6">
              <span class="material-icons-round text-primary-800 align-middle mr-2">draw</span>
              Customer Signature
            </h2>
            <p class="text-body-medium text-[var(--md-sys-color-on-surface-variant)] mb-4">
              Please have the customer sign below to confirm vehicle reception and authorize work assessment.
            </p>

            <div class="border-2 border-dashed border-[var(--md-sys-color-outline-variant)] rounded-lg overflow-hidden">
              <canvas ejs-signature
                #signature
                style="height:200px;width:100%"
                backgroundColor="transparent"
                strokeColor="#1565C0">
              </canvas>
            </div>

            <div class="flex gap-2 mt-3">
              <button type="button" class="btn-outline" (click)="signatureComp.clear()">
                <span class="material-icons-round">refresh</span> Clear
              </button>
              <p class="text-body-small text-[var(--md-sys-color-on-surface-variant)] self-center">
                Draw signature above using mouse or touch
              </p>
            </div>
          </div>

          <div class="flex justify-between gap-3">
            <button type="button" class="btn-outline" (click)="currentStep.set(2)">
              <span class="material-icons-round">arrow_back</span> Back
            </button>
            <button type="button" class="btn-primary" (click)="submitReception()" [disabled]="submitting()">
              @if (submitting()) {
                <span class="material-icons-round animate-spin-slow">sync</span> Submitting...
              } @else {
                <span class="material-icons-round">check</span> Complete Reception
              }
            </button>
          </div>
        </div>
      }

      <!-- Step 4: Success -->
      @if (currentStep() === 4) {
        <div class="card p-8 text-center animate-enter">
          <div class="w-20 h-20 rounded-full bg-success-50 flex items-center justify-center mx-auto mb-4">
            <span class="material-icons-round text-success-700 text-5xl">check_circle</span>
          </div>
          <h2 class="text-headline-small font-semibold text-neutral-10 mb-2">
            Vehicle Received Successfully!
          </h2>
          <p class="text-body-large text-neutral-50 mb-6">
            Reception #{{ createdReceptionId() }} has been created.
            The vehicle is now queued for inspection.
          </p>
          <div class="flex flex-col sm:flex-row gap-3 justify-center">
            <a [routerLink]="['/inspection', createdReceptionId()]" class="btn-primary">
              <span class="material-icons-round">search</span> Start Inspection
            </a>
            <a routerLink="/reception" class="btn-outline">
              <span class="material-icons-round">list</span> All Receptions
            </a>
            <button type="button" class="btn-text" (click)="resetForm()">
              <span class="material-icons-round">add</span> New Reception
            </button>
          </div>
        </div>
      }
    </div>
  `,
})
export class VehicleReceptionComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  @ViewChild('signature') signatureComp!: SignatureComponent;

  currentStep = signal(1);
  searching = signal(false);
  submitting = signal(false);
  searchResult = signal<PlateSearchResult | null>(null);
  createdReceptionId = signal<string>('');

  complaintsText = '';
  estimatedCompletion = '';
  mileageAtReception = 0;

  readonly steps = [
    { label: 'Plate Lookup' },
    { label: 'Vehicle Info' },
    { label: 'Complaints' },
    { label: 'Done' },
  ];

  readonly plateControl = this.fb.control('', [
    Validators.required,
    Validators.minLength(3),
    Validators.maxLength(12),
  ]);

  vehicleForm!: FormGroup;

  ngOnInit() {
    this.vehicleForm = this.fb.group({
      plateNumber: ['', Validators.required],
      make: ['', Validators.required],
      model: ['', Validators.required],
      year: [new Date().getFullYear(), [Validators.required, Validators.min(1900)]],
      color: [''],
      fuelType: ['PETROL', Validators.required],
      vin: [''],
      mileage: [0, Validators.required],
      customerId: [null],
      customerName: ['', Validators.required],
      customerPhone: ['', Validators.required],
      customerEmail: [''],
      customerAddress: [''],
      customerNationalId: [''],
    });
  }

  onPlateInput(event: Event) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.toUpperCase();
    this.plateControl.setValue(input.value);
    this.searchResult.set(null);
  }

  searchPlate() {
    const plate = this.plateControl.value?.trim();
    if (!plate || this.searching()) return;

    this.searching.set(true);
    this.http
      .get<PlateSearchResult>(`${environment.apiUrl}/vehicles/lookup/${plate}`)
      .subscribe({
        next: (result) => {
          this.searchResult.set(result);
          this.searching.set(false);
        },
        error: () => this.searching.set(false),
      });
  }

  proceedWithExistingVehicle() {
    const vehicle = this.searchResult()?.vehicle;
    if (!vehicle) return;

    this.vehicleForm.patchValue({
      plateNumber: vehicle.plateNumber,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      color: vehicle.color,
      fuelType: vehicle.fuelType,
      mileage: vehicle.mileage,
      customerId: vehicle.customer.id,
      customerName: vehicle.customer.name,
      customerPhone: vehicle.customer.phone,
    });
    this.mileageAtReception = vehicle.mileage;
    this.currentStep.set(3); // Skip step 2 for existing vehicles
  }

  registerNewVehicle() {
    this.vehicleForm.patchValue({ plateNumber: this.plateControl.value?.toUpperCase() });
    this.currentStep.set(2);
  }

  nextStep() {
    if (this.vehicleForm.valid) {
      this.currentStep.update((s) => s + 1);
    }
  }

  async submitReception() {
    this.submitting.set(true);

    try {
      // Get signature as data URL
      let signatureUrl: string | undefined;
      if (this.signatureComp && !this.signatureComp.isEmpty()) {
        signatureUrl = this.signatureComp.getSignature();
      }

      const formValue = this.vehicleForm.getRawValue();

      // Create or get customer/vehicle
      let customerId = formValue.customerId;
      let vehicleId: string;

      if (!customerId) {
        // Create customer
        const customer = await this.http
          .post<{ id: string }>(`${environment.apiUrl}/customers`, {
            name: formValue.customerName,
            phone: formValue.customerPhone,
            email: formValue.customerEmail,
            address: formValue.customerAddress,
            nationalId: formValue.customerNationalId,
          })
          .toPromise();
        customerId = customer!.id;
      }

      if (!this.searchResult()?.vehicle?.id) {
        // Create vehicle
        const vehicle = await this.http
          .post<{ id: string }>(`${environment.apiUrl}/vehicles`, {
            plateNumber: formValue.plateNumber,
            make: formValue.make,
            model: formValue.model,
            year: formValue.year,
            color: formValue.color,
            fuelType: formValue.fuelType,
            vin: formValue.vin,
            mileage: formValue.mileage,
            customerId,
          })
          .toPromise();
        vehicleId = vehicle!.id;
      } else {
        vehicleId = this.searchResult()!.vehicle!.id;
      }

      // Create reception
      const reception = await this.http
        .post<{ id: string }>(`${environment.apiUrl}/reception`, {
          vehicleId,
          customerId,
          complaintsNotes: this.complaintsText,
          mileageAtReception: this.mileageAtReception || formValue.mileage,
          estimatedCompletion: this.estimatedCompletion || null,
          customerSignatureUrl: signatureUrl,
        })
        .toPromise();

      this.createdReceptionId.set(reception!.id);
      this.currentStep.set(4);
    } catch (err) {
      console.error('Reception creation failed:', err);
    } finally {
      this.submitting.set(false);
    }
  }

  resetForm() {
    this.vehicleForm.reset();
    this.plateControl.reset();
    this.searchResult.set(null);
    this.complaintsText = '';
    this.mileageAtReception = 0;
    this.estimatedCompletion = '';
    this.currentStep.set(1);
  }
}
