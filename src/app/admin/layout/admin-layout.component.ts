import {
  Component,
  signal,
  computed,
  inject,
  OnInit,
  HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AdminAuthService } from '../services/admin-auth.service';

interface AdminNavItem {
  label: string;
  icon: string;
  route: string;
  children?: AdminNavItem[];
}

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <!-- Support Mode Banner — always visible when impersonating -->
    @if (isImpersonating()) {
      <div class="fixed top-0 left-0 right-0 z-50 bg-amber-500 text-amber-950 px-4 py-2 flex items-center justify-between text-sm font-semibold">
        <div class="flex items-center gap-2">
          <span class="material-icons text-base">support_agent</span>
          <span>SUPPORT MODE — Viewing tenant: <strong>{{ impersonationSession()?.tenantName }}</strong></span>
          <span class="text-xs font-normal opacity-75">Session expires {{ impersonationSession()?.expiresAt | date:'HH:mm' }}</span>
        </div>
        <button (click)="endImpersonation()" class="flex items-center gap-1 bg-amber-700 text-white px-3 py-1 rounded text-xs hover:bg-amber-800 transition">
          <span class="material-icons text-xs">close</span>
          End Support Mode
        </button>
      </div>
    }

    <div class="flex h-screen bg-slate-950 overflow-hidden" [class.pt-10]="isImpersonating()">

      <!-- Sidebar overlay (mobile) -->
      @if (sidebarOpen() && isMobile()) {
        <div class="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm" (click)="closeSidebar()"></div>
      }

      <!-- Sidebar -->
      <aside
        class="fixed inset-y-0 left-0 z-30 flex flex-col bg-slate-900 border-r border-slate-700/50 transition-all duration-300"
        [class.w-64]="!sidebarCollapsed() || isMobile()"
        [class.w-16]="sidebarCollapsed() && !isMobile()"
        [class.translate-x-0]="sidebarOpen() || !isMobile()"
        [class.-translate-x-full]="!sidebarOpen() && isMobile()"
        [class.pt-10]="isImpersonating()"
      >
        <!-- Logo -->
        <div class="flex items-center gap-3 px-4 h-16 border-b border-slate-700/50 flex-shrink-0">
          <div class="flex-shrink-0 w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <span class="material-icons text-white text-lg">admin_panel_settings</span>
          </div>
          @if (!sidebarCollapsed() || isMobile()) {
            <div class="overflow-hidden">
              <p class="text-white font-bold text-sm leading-tight">Platform Admin</p>
              <p class="text-slate-400 text-xs">SUPER_ADMIN Portal</p>
            </div>
          }
        </div>

        <!-- Navigation -->
        <nav class="flex-1 overflow-y-auto py-4 px-2">
          @for (item of navItems; track item.route) {
            <a
              [routerLink]="item.route"
              routerLinkActive="bg-indigo-600 text-white"
              [routerLinkActiveOptions]="{ exact: item.route === '/admin' }"
              class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition mb-0.5 group"
              [title]="sidebarCollapsed() && !isMobile() ? item.label : ''"
            >
              <span class="material-icons text-xl flex-shrink-0">{{ item.icon }}</span>
              @if (!sidebarCollapsed() || isMobile()) {
                <span class="text-sm font-medium truncate">{{ item.label }}</span>
              }
            </a>
          }
        </nav>

        <!-- Admin User Profile -->
        <div class="border-t border-slate-700/50 p-3 flex-shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-full bg-indigo-700 flex items-center justify-center flex-shrink-0">
              <span class="text-white text-xs font-bold">{{ adminInitials() }}</span>
            </div>
            @if (!sidebarCollapsed() || isMobile()) {
              <div class="overflow-hidden flex-1 min-w-0">
                <p class="text-white text-sm font-medium truncate">{{ displayName() }}</p>
                <p class="text-slate-400 text-xs truncate">Super Admin</p>
              </div>
              <button (click)="logout()" class="text-slate-400 hover:text-red-400 transition" title="Logout">
                <span class="material-icons text-lg">logout</span>
              </button>
            }
          </div>
        </div>
      </aside>

      <!-- Main area -->
      <div
        class="flex flex-col flex-1 overflow-hidden transition-all duration-300"
        [class.ml-64]="!sidebarCollapsed() && !isMobile()"
        [class.ml-16]="sidebarCollapsed() && !isMobile()"
        [class.ml-0]="isMobile()"
      >
        <!-- Top bar -->
        <header class="h-16 bg-slate-900 border-b border-slate-700/50 flex items-center px-4 gap-4 flex-shrink-0">
          <button (click)="toggleSidebar()" class="text-slate-400 hover:text-white transition">
            <span class="material-icons">{{ isMobile() ? 'menu' : (sidebarCollapsed() ? 'menu_open' : 'menu') }}</span>
          </button>
          <div class="flex-1"></div>
          <span class="text-slate-500 text-xs">Platform Administration Portal</span>
        </header>

        <!-- Page content -->
        <main class="flex-1 overflow-y-auto bg-slate-950 p-6">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class AdminLayoutComponent implements OnInit {
  private readonly auth = inject(AdminAuthService);
  private readonly router = inject(Router);

  sidebarOpen = signal(false);
  sidebarCollapsed = signal(false);
  isMobile = signal(window.innerWidth < 900);

  readonly isImpersonating = this.auth.isImpersonating;
  readonly impersonationSession = this.auth.impersonationSession;
  readonly displayName = this.auth.displayName;

  readonly adminInitials = computed(() => {
    const a = this.auth.currentAdmin();
    if (!a) return 'SA';
    return `${a.firstName[0]}${a.lastName[0]}`.toUpperCase();
  });

  readonly navItems: AdminNavItem[] = [
    { label: 'Dashboard', icon: 'dashboard', route: '/admin/dashboard' },
    { label: 'Tenant Management', icon: 'business', route: '/admin/tenants' },
    { label: 'Platform Users', icon: 'manage_accounts', route: '/admin/users' },
    { label: 'Audit Log', icon: 'receipt_long', route: '/admin/audit' },
    { label: 'System Monitoring', icon: 'monitor_heart', route: '/admin/monitoring' },
  ];

  ngOnInit(): void {}

  @HostListener('window:resize')
  onResize() {
    this.isMobile.set(window.innerWidth < 900);
    if (window.innerWidth >= 900) this.sidebarOpen.set(false);
  }

  toggleSidebar() {
    if (this.isMobile()) {
      this.sidebarOpen.update((v) => !v);
    } else {
      this.sidebarCollapsed.update((v) => !v);
    }
  }

  closeSidebar() {
    this.sidebarOpen.set(false);
  }

  endImpersonation() {
    this.auth.endImpersonation();
  }

  logout() {
    this.auth.logout();
  }
}
