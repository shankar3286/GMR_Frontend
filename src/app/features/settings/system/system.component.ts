import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';

interface GarageInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  vatNumber: string;
}

interface NotificationSettings {
  whatsapp: boolean;
  email: boolean;
  lowStock: boolean;
  jobCompletion: boolean;
}

@Component({
  selector: 'app-system',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container animate-enter">
      <!-- Header -->
      <div class="mb-6">
        <h1 class="text-2xl font-semibold text-primary-800">System Settings</h1>
        <p class="text-sm text-gray-500 mt-1">Configure garage information, notifications, and system preferences</p>
      </div>

      <!-- Tabs -->
      <div class="flex border-b border-gray-200 mb-6 gap-1">
        @for (tab of tabs; track tab.key) {
          <button
            class="px-5 py-2.5 text-sm font-medium transition-colors rounded-t-lg"
            [class.border-b-2]="activeTab() === tab.key"
            [class.border-primary-800]="activeTab() === tab.key"
            [class.text-primary-800]="activeTab() === tab.key"
            [class.text-gray-500]="activeTab() !== tab.key"
            [class.hover:text-gray-700]="activeTab() !== tab.key"
            (click)="activeTab.set(tab.key)">
            <span class="flex items-center gap-2">
              <span class="material-icons-round text-sm">{{ tab.icon }}</span>
              {{ tab.label }}
            </span>
          </button>
        }
      </div>

      <!-- Garage Info Tab -->
      @if (activeTab() === 'garage') {
        <div class="card max-w-2xl">
          <h2 class="section-title mb-4">Garage Information</h2>
          <div class="space-y-4">
            <div>
              <label class="form-label">Garage Name</label>
              <input type="text" class="form-input" [(ngModel)]="garageInfo.name" placeholder="My Garage" />
            </div>
            <div>
              <label class="form-label">Address</label>
              <input type="text" class="form-input" [(ngModel)]="garageInfo.address" placeholder="123 Main St, City" />
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="form-label">Phone</label>
                <input type="tel" class="form-input" [(ngModel)]="garageInfo.phone" placeholder="+1234567890" />
              </div>
              <div>
                <label class="form-label">Email</label>
                <input type="email" class="form-input" [(ngModel)]="garageInfo.email" placeholder="info@garage.com" />
              </div>
            </div>
            <div>
              <label class="form-label">VAT Number</label>
              <input type="text" class="form-input" [(ngModel)]="garageInfo.vatNumber" placeholder="VAT-123456" />
            </div>

            @if (garageSaved()) {
              <div class="bg-success-50 text-success-700 text-sm p-3 rounded-lg flex items-center gap-2">
                <span class="material-icons-round text-sm">check_circle</span>
                Garage information saved successfully.
              </div>
            }

            <div class="flex justify-end pt-2">
              <button class="btn-primary" (click)="saveGarageInfo()">
                <span class="material-icons-round text-sm">save</span>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Notifications Tab -->
      @if (activeTab() === 'notifications') {
        <div class="card max-w-2xl">
          <h2 class="section-title mb-4">Notification Preferences</h2>
          <div class="space-y-4">
            <!-- Toggle Row -->
            <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p class="font-medium text-gray-800">WhatsApp Notifications</p>
                <p class="text-sm text-gray-500">Send alerts via WhatsApp messages</p>
              </div>
              <button
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                [class.bg-primary-800]="notifications.whatsapp"
                [class.bg-gray-300]="!notifications.whatsapp"
                (click)="notifications.whatsapp = !notifications.whatsapp">
                <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                  [class.translate-x-6]="notifications.whatsapp"
                  [class.translate-x-1]="!notifications.whatsapp">
                </span>
              </button>
            </div>
            <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p class="font-medium text-gray-800">Email Notifications</p>
                <p class="text-sm text-gray-500">Receive updates via email</p>
              </div>
              <button
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                [class.bg-primary-800]="notifications.email"
                [class.bg-gray-300]="!notifications.email"
                (click)="notifications.email = !notifications.email">
                <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                  [class.translate-x-6]="notifications.email"
                  [class.translate-x-1]="!notifications.email">
                </span>
              </button>
            </div>
            <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p class="font-medium text-gray-800">Low Stock Alerts</p>
                <p class="text-sm text-gray-500">Get notified when inventory is running low</p>
              </div>
              <button
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                [class.bg-primary-800]="notifications.lowStock"
                [class.bg-gray-300]="!notifications.lowStock"
                (click)="notifications.lowStock = !notifications.lowStock">
                <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                  [class.translate-x-6]="notifications.lowStock"
                  [class.translate-x-1]="!notifications.lowStock">
                </span>
              </button>
            </div>
            <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p class="font-medium text-gray-800">Job Completion Alerts</p>
                <p class="text-sm text-gray-500">Notify when a job is marked as complete</p>
              </div>
              <button
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                [class.bg-primary-800]="notifications.jobCompletion"
                [class.bg-gray-300]="!notifications.jobCompletion"
                (click)="notifications.jobCompletion = !notifications.jobCompletion">
                <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                  [class.translate-x-6]="notifications.jobCompletion"
                  [class.translate-x-1]="!notifications.jobCompletion">
                </span>
              </button>
            </div>

            @if (notifSaved()) {
              <div class="bg-success-50 text-success-700 text-sm p-3 rounded-lg flex items-center gap-2">
                <span class="material-icons-round text-sm">check_circle</span>
                Notification preferences saved.
              </div>
            }

            <div class="flex justify-end pt-2">
              <button class="btn-primary" (click)="saveNotifications()">
                <span class="material-icons-round text-sm">save</span>
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      }

      <!-- System Tab -->
      @if (activeTab() === 'system') {
        <div class="max-w-2xl space-y-4">
          <div class="card">
            <h2 class="section-title mb-4">Application Information</h2>
            <div class="space-y-3 text-sm">
              <div class="flex justify-between py-2 border-b border-gray-100">
                <span class="text-gray-500">Application Version</span>
                <span class="font-mono font-semibold text-gray-800">{{ appVersion }}</span>
              </div>
              <div class="flex justify-between py-2 border-b border-gray-100">
                <span class="text-gray-500">API URL</span>
                <span class="font-mono text-xs text-gray-800 bg-gray-100 px-2 py-0.5 rounded">{{ apiUrl }}</span>
              </div>
              <div class="flex justify-between py-2 border-b border-gray-100">
                <span class="text-gray-500">Environment</span>
                <span [class]="'badge ' + (isProduction ? 'badge-error' : 'badge-success')">
                  {{ isProduction ? 'Production' : 'Development' }}
                </span>
              </div>
              <div class="flex justify-between py-2">
                <span class="text-gray-500">Build Date</span>
                <span class="font-medium text-gray-800">{{ today | date:'longDate' }}</span>
              </div>
            </div>
          </div>

          <div class="card">
            <h2 class="section-title mb-4">Current Session</h2>
            <div class="space-y-3 text-sm">
              @if (currentUser()) {
                <div class="flex justify-between py-2 border-b border-gray-100">
                  <span class="text-gray-500">User</span>
                  <span class="font-medium text-gray-800">{{ currentUser()!.firstName }} {{ currentUser()!.lastName }}</span>
                </div>
                <div class="flex justify-between py-2 border-b border-gray-100">
                  <span class="text-gray-500">Email</span>
                  <span class="font-medium text-gray-800">{{ currentUser()!.email }}</span>
                </div>
                <div class="flex justify-between py-2">
                  <span class="text-gray-500">Role</span>
                  <span class="badge badge-info">{{ currentUser()!.role }}</span>
                </div>
              } @else {
                <p class="text-gray-400">No session information available.</p>
              }
            </div>
          </div>

          <div class="card border border-error-50">
            <h2 class="section-title text-error-700 mb-3">Danger Zone</h2>
            <p class="text-sm text-gray-500 mb-4">These actions cannot be undone. Please be careful.</p>
            <div class="flex gap-3">
              <button class="btn-danger" (click)="clearCache()">
                <span class="material-icons-round text-sm">delete_sweep</span>
                Clear Cache
              </button>
            </div>
            @if (cacheClearedMsg()) {
              <p class="text-sm text-success-700 mt-3 flex items-center gap-1">
                <span class="material-icons-round text-sm">check_circle</span>
                Cache cleared successfully.
              </p>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class SystemComponent {
  activeTab = signal<string>('garage');

  tabs = [
    { key: 'garage', label: 'Garage Info', icon: 'garage' },
    { key: 'notifications', label: 'Notifications', icon: 'notifications' },
    { key: 'system', label: 'System', icon: 'settings' },
  ];

  garageInfo: GarageInfo = {
    name: 'My Garage',
    address: '',
    phone: '',
    email: '',
    vatNumber: '',
  };

  notifications: NotificationSettings = {
    whatsapp: true,
    email: true,
    lowStock: true,
    jobCompletion: false,
  };

  garageSaved = signal(false);
  notifSaved = signal(false);
  cacheClearedMsg = signal(false);

  appVersion = environment.appVersion ?? '1.0.0';
  apiUrl = environment.apiUrl;
  isProduction = environment.production;
  today = new Date();

  currentUser = signal<{ firstName: string; lastName: string; email: string; role: string } | null>(
    this.loadCurrentUser()
  );

  saveGarageInfo() {
    // Persist to localStorage as a fallback (no backend endpoint specified)
    localStorage.setItem('garageInfo', JSON.stringify(this.garageInfo));
    this.garageSaved.set(true);
    setTimeout(() => this.garageSaved.set(false), 3000);
  }

  saveNotifications() {
    localStorage.setItem('notificationSettings', JSON.stringify(this.notifications));
    this.notifSaved.set(true);
    setTimeout(() => this.notifSaved.set(false), 3000);
  }

  clearCache() {
    localStorage.removeItem('garageInfo');
    localStorage.removeItem('notificationSettings');
    this.cacheClearedMsg.set(true);
    setTimeout(() => this.cacheClearedMsg.set(false), 3000);
  }

  private loadCurrentUser() {
    try {
      const raw = localStorage.getItem('currentUser') ?? sessionStorage.getItem('currentUser');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
