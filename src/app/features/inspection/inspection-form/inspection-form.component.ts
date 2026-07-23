import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

interface Vehicle {
  plateNumber: string;
  make: string;
  model: string;
  year: number;
  color: string;
}

interface ReceptionResponse {
  id: string;
  status: string;
  mileageAtReception: number;
  complaintsNotes: string;
  vehicle: Vehicle;
  customer: { name: string; phone: string };
}

interface Inspection {
  id: string;
  receptionId: string;
  technicianId: string;
  notes: string;
  status: string;
  completedAt: string | null;
  photos: InspectionPhoto[];
}

interface InspectionPhoto {
  id: string;
  url: string;
  description: string;
}

interface FluidLevel {
  label: string;
  key: string;
  value: string;
}

@Component({
  selector: 'app-inspection-form',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="page-container">

      <!-- Header -->
      <div class="flex items-center gap-4 mb-6">
        <button class="btn-outline flex items-center gap-1" (click)="goBack()">
          <span class="material-icons-round text-lg">arrow_back</span>
          Back
        </button>
        <div>
          <h1 class="section-title mb-0">Vehicle Inspection</h1>
          @if (reception()) {
            <p class="section-subtitle mt-0">
              {{ reception()!.vehicle.plateNumber }} &mdash;
              {{ reception()!.vehicle.make }} {{ reception()!.vehicle.model }} ({{ reception()!.vehicle.year }})
            </p>
          }
        </div>
      </div>

      <!-- Loading -->
      @if (loading()) {
        <div class="card p-6 space-y-4">
          <div class="skeleton h-6 w-48 rounded"></div>
          <div class="skeleton h-32 w-full rounded"></div>
          <div class="skeleton h-20 w-full rounded"></div>
        </div>
      }

      <!-- Toast -->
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

      @if (!loading()) {
        <div class="space-y-6">

          <!-- Inspection Status Banner -->
          @if (inspection()) {
            <div class="card p-4 flex items-center gap-3 bg-primary-50">
              <span class="material-icons-round text-primary-800">info</span>
              <div>
                <span class="font-medium text-primary-800">Existing inspection loaded</span>
                <span class="ml-2 text-sm text-neutral-500">Status: {{ inspection()!.status }}</span>
              </div>
            </div>
          }

          <!-- General Notes -->
          <div class="card p-6">
            <h2 class="font-semibold text-neutral-800 mb-4 flex items-center gap-2">
              <span class="material-icons-round text-primary-800">description</span>
              General Notes
            </h2>
            <div class="space-y-4">
              <div>
                <label class="form-label">Technician Name</label>
                <input
                  type="text"
                  class="form-input"
                  placeholder="Enter technician name"
                  [(ngModel)]="technicianName"
                />
              </div>
              <div>
                <label class="form-label">Inspection Notes</label>
                <textarea
                  class="form-input min-h-[120px] resize-y"
                  placeholder="Detailed inspection notes, observations, findings..."
                  [(ngModel)]="notes"
                ></textarea>
              </div>
            </div>
          </div>

          <!-- External Condition -->
          <div class="card p-6">
            <h2 class="font-semibold text-neutral-800 mb-4 flex items-center gap-2">
              <span class="material-icons-round text-primary-800">car_crash</span>
              External Condition
            </h2>
            <p class="text-sm text-neutral-500 mb-4">Select all that apply:</p>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
              @for (condition of externalConditions; track condition.key) {
                <label
                  class="flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors"
                  [class]="isConditionSelected(condition.key)
                    ? 'border-primary-800 bg-primary-50'
                    : 'border-neutral-200 hover:border-neutral-300'"
                >
                  <input
                    type="checkbox"
                    class="w-4 h-4 accent-current"
                    [checked]="isConditionSelected(condition.key)"
                    (change)="toggleCondition(condition.key)"
                  />
                  <span class="material-icons-round text-lg"
                    [class]="isConditionSelected(condition.key) ? 'text-primary-800' : 'text-neutral-400'">
                    {{ condition.icon }}
                  </span>
                  <span class="text-sm font-medium">{{ condition.label }}</span>
                </label>
              }
            </div>
          </div>

          <!-- Fluid Levels -->
          <div class="card p-6">
            <h2 class="font-semibold text-neutral-800 mb-4 flex items-center gap-2">
              <span class="material-icons-round text-primary-800">opacity</span>
              Fluid Levels
            </h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              @for (fluid of fluidLevels; track fluid.key) {
                <div>
                  <label class="form-label">{{ fluid.label }}</label>
                  <select class="form-input" [(ngModel)]="fluid.value">
                    <option value="OK">OK</option>
                    <option value="LOW">Low</option>
                    <option value="EMPTY">Empty</option>
                  </select>
                </div>
              }
            </div>
          </div>

          <!-- Photos Section -->
          <div class="card p-6">
            <h2 class="font-semibold text-neutral-800 mb-4 flex items-center gap-2">
              <span class="material-icons-round text-primary-800">photo_camera</span>
              Photos
            </h2>

            <!-- Existing Photos -->
            @if (inspection() && inspection()!.photos.length > 0) {
              <div class="mb-4">
                <p class="text-sm text-neutral-500 mb-3">Existing photos ({{ inspection()!.photos.length }})</p>
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  @for (photo of inspection()!.photos; track photo.id) {
                    <div class="rounded-lg overflow-hidden border border-neutral-200">
                      <img [src]="photo.url" [alt]="photo.description" class="w-full h-28 object-cover" />
                      @if (photo.description) {
                        <p class="text-xs text-neutral-500 p-2">{{ photo.description }}</p>
                      }
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Add New Photo -->
            @if (inspection()) {
              <div class="border-t border-neutral-100 pt-4">
                <p class="text-sm font-medium text-neutral-700 mb-3">Add Photo</p>
                <div class="flex flex-col sm:flex-row gap-3">
                  <input
                    type="url"
                    class="form-input flex-1"
                    placeholder="Photo URL"
                    [(ngModel)]="newPhotoUrl"
                  />
                  <input
                    type="text"
                    class="form-input flex-1"
                    placeholder="Description (optional)"
                    [(ngModel)]="newPhotoDescription"
                  />
                  <button
                    class="btn-secondary flex items-center gap-2 whitespace-nowrap"
                    [disabled]="!newPhotoUrl || uploadingPhoto()"
                    (click)="addPhoto()"
                  >
                    <span class="material-icons-round text-lg">add_photo_alternate</span>
                    Add Photo
                  </button>
                </div>
              </div>
            } @else {
              <p class="text-sm text-neutral-400 italic">Save the inspection first to add photos.</p>
            }
          </div>

          <!-- Action Buttons -->
          <div class="card p-6">
            <div class="flex flex-wrap gap-3 justify-between">
              <div class="flex gap-3">
                <button
                  class="btn-primary flex items-center gap-2"
                  [disabled]="saving()"
                  (click)="saveInspection()"
                >
                  @if (saving()) {
                    <span class="material-icons-round text-lg animate-spin">refresh</span>
                    Saving...
                  } @else {
                    <span class="material-icons-round text-lg">save</span>
                    {{ inspection() ? 'Update Inspection' : 'Save Inspection' }}
                  }
                </button>
              </div>

              @if (inspection() && inspection()!.status !== 'COMPLETED') {
                <button
                  class="btn-danger flex items-center gap-2"
                  [disabled]="completing()"
                  (click)="completeInspection()"
                >
                  @if (completing()) {
                    <span class="material-icons-round text-lg animate-spin">refresh</span>
                    Completing...
                  } @else {
                    <span class="material-icons-round text-lg">check_circle</span>
                    Complete Inspection
                  }
                </button>
              }

              @if (inspection()?.status === 'COMPLETED') {
                <div class="flex items-center gap-2 text-success-700">
                  <span class="material-icons-round">check_circle</span>
                  <span class="font-medium">Inspection Completed</span>
                </div>
              }
            </div>
          </div>

        </div>
      }
    </div>
  `,
})
export class InspectionFormComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  private readonly receptionId = this.route.snapshot.paramMap.get('receptionId') ?? '';

  reception = signal<ReceptionResponse | null>(null);
  inspection = signal<Inspection | null>(null);
  loading = signal(false);
  saving = signal(false);
  completing = signal(false);
  uploadingPhoto = signal(false);
  toastMessage = signal<string | null>(null);
  toastType = signal<'success' | 'error'>('success');

  // Form fields
  technicianName = '';
  notes = '';
  newPhotoUrl = '';
  newPhotoDescription = '';

  selectedConditions: Set<string> = new Set();

  readonly externalConditions = [
    { key: 'BODY_DAMAGE', label: 'Body Damage', icon: 'car_crash' },
    { key: 'SCRATCHES', label: 'Scratches', icon: 'texture' },
    { key: 'DENTS', label: 'Dents', icon: 'deblur' },
    { key: 'RUST', label: 'Rust', icon: 'water_damage' },
    { key: 'BROKEN_GLASS', label: 'Broken Glass', icon: 'broken_image' },
  ];

  fluidLevels: FluidLevel[] = [
    { label: 'Engine Oil', key: 'ENGINE_OIL', value: 'OK' },
    { label: 'Coolant', key: 'COOLANT', value: 'OK' },
    { label: 'Brake Fluid', key: 'BRAKE_FLUID', value: 'OK' },
    { label: 'Transmission', key: 'TRANSMISSION', value: 'OK' },
  ];

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);

    // Load reception info first
    this.http
      .get<ReceptionResponse>(`${environment.apiUrl}/reception/${this.receptionId}`)
      .subscribe({
        next: (reception) => {
          this.reception.set(reception);
          this.loadInspection();
        },
        error: () => {
          this.showToast('Failed to load reception data.', 'error');
          this.loading.set(false);
        },
      });
  }

  private loadInspection(): void {
    this.http
      .get<Inspection>(`${environment.apiUrl}/inspection/reception/${this.receptionId}`)
      .subscribe({
        next: (inspection) => {
          this.inspection.set(inspection);
          this.notes = inspection.notes ?? '';
          this.loading.set(false);
        },
        error: (err) => {
          // 404 means no inspection yet — that is expected
          if (err.status === 404) {
            this.inspection.set(null);
          } else {
            this.showToast('Failed to load inspection data.', 'error');
          }
          this.loading.set(false);
        },
      });
  }

  saveInspection(): void {
    this.saving.set(true);

    const currentUser = this.authService.currentUser();
    const technicianId = currentUser?.id ?? '';

    // Build combined notes with external conditions and fluid levels
    const conditionLines = this.selectedConditions.size > 0
      ? `External Conditions: ${Array.from(this.selectedConditions).join(', ')}`
      : '';

    const fluidLines = this.fluidLevels
      .map((f) => `${f.label}: ${f.value}`)
      .join(', ');

    const combinedNotes = [
      this.technicianName ? `Technician: ${this.technicianName}` : '',
      this.notes,
      conditionLines,
      fluidLines ? `Fluid Levels — ${fluidLines}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const existing = this.inspection();

    if (existing) {
      // Update
      this.http
        .put<Inspection>(`${environment.apiUrl}/inspection/${existing.id}`, {
          notes: combinedNotes,
        })
        .subscribe({
          next: (updated) => {
            this.inspection.set(updated);
            this.saving.set(false);
            this.showToast('Inspection updated successfully.', 'success');
          },
          error: (err) => {
            this.saving.set(false);
            this.showToast(err?.error?.message ?? 'Failed to update inspection.', 'error');
          },
        });
    } else {
      // Create
      this.http
        .post<Inspection>(`${environment.apiUrl}/inspection`, {
          receptionId: this.receptionId,
          technicianId,
          notes: combinedNotes,
        })
        .subscribe({
          next: (created) => {
            this.inspection.set(created);
            this.saving.set(false);
            this.showToast('Inspection created successfully.', 'success');
          },
          error: (err) => {
            this.saving.set(false);
            this.showToast(err?.error?.message ?? 'Failed to create inspection.', 'error');
          },
        });
    }
  }

  completeInspection(): void {
    const existing = this.inspection();
    if (!existing) return;

    this.completing.set(true);

    this.http
      .put<Inspection>(`${environment.apiUrl}/inspection/${existing.id}/complete`, {})
      .subscribe({
        next: (updated) => {
          this.inspection.set(updated);
          this.completing.set(false);
          this.showToast('Inspection marked as complete.', 'success');
          setTimeout(() => this.goBack(), 1500);
        },
        error: (err) => {
          this.completing.set(false);
          this.showToast(err?.error?.message ?? 'Failed to complete inspection.', 'error');
        },
      });
  }

  addPhoto(): void {
    const existing = this.inspection();
    if (!existing || !this.newPhotoUrl) return;

    this.uploadingPhoto.set(true);

    this.http
      .post<Inspection>(`${environment.apiUrl}/inspection/${existing.id}/photos`, {
        url: this.newPhotoUrl,
        description: this.newPhotoDescription,
      })
      .subscribe({
        next: (updated) => {
          this.inspection.set(updated);
          this.newPhotoUrl = '';
          this.newPhotoDescription = '';
          this.uploadingPhoto.set(false);
          this.showToast('Photo added successfully.', 'success');
        },
        error: () => {
          this.uploadingPhoto.set(false);
          this.showToast('Failed to add photo.', 'error');
        },
      });
  }

  toggleCondition(key: string): void {
    if (this.selectedConditions.has(key)) {
      this.selectedConditions.delete(key);
    } else {
      this.selectedConditions.add(key);
    }
  }

  isConditionSelected(key: string): boolean {
    return this.selectedConditions.has(key);
  }

  goBack(): void {
    this.router.navigate(['/reception', this.receptionId]);
  }

  private showToast(message: string, type: 'success' | 'error'): void {
    this.toastMessage.set(message);
    this.toastType.set(type);
    setTimeout(() => this.toastMessage.set(null), 4000);
  }
}
