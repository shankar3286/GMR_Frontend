import {
  Component,
  signal,
  computed,
  inject,
  OnInit,
  OnDestroy,
  HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  roles?: string[];
  children?: NavItem[];
  badge?: number;
}

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './main-layout.component.html',
})
export class MainLayoutComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly currentUser = this.authService.currentUser;
  readonly userDisplayName = this.authService.userDisplayName;

  sidebarOpen = signal(false);
  sidebarCollapsed = signal(false);
  darkMode = signal(false);
  notificationsOpen = signal(false);
  profileMenuOpen = signal(false);
  unreadNotifications = signal(0);
  mobileBreakpoint = 900;
  isMobile = signal(window.innerWidth < this.mobileBreakpoint);

  readonly navItems: NavItem[] = [
    {
      label: 'Dashboard',
      icon: 'dashboard',
      route: '/dashboard',
    },
    {
      label: 'Reception',
      icon: 'car_repair',
      route: '/reception',
      roles: ['MANAGER', 'RECEPTIONIST'],
    },
    {
      label: 'Job Orders',
      icon: 'build',
      route: '/job-orders',
      roles: ['MANAGER', 'RECEPTIONIST', 'TECHNICIAN'],
      children: [
        { label: 'All Jobs', icon: 'list', route: '/job-orders' },
        { label: 'Kanban Board', icon: 'view_kanban', route: '/job-orders/kanban' },
      ],
    },
    {
      label: 'Quotations',
      icon: 'request_quote',
      route: '/quotations',
      roles: ['MANAGER', 'RECEPTIONIST', 'ACCOUNTANT'],
    },
    {
      label: 'Inventory',
      icon: 'inventory_2',
      route: '/inventory',
      roles: ['MANAGER', 'STOREKEEPER', 'TECHNICIAN', 'ACCOUNTANT'],
      children: [
        { label: 'Items', icon: 'list', route: '/inventory' },
        { label: 'Transactions', icon: 'swap_horiz', route: '/inventory/transactions' },
        { label: 'Low Stock', icon: 'warning', route: '/inventory/alerts' },
        { label: 'Parts Requests', icon: 'handyman', route: '/inventory/spare-parts' },
      ],
    },
    {
      label: 'Suppliers',
      icon: 'local_shipping',
      route: '/suppliers',
      roles: ['MANAGER', 'STOREKEEPER', 'ACCOUNTANT'],
    },
    {
      label: 'Purchase Orders',
      icon: 'shopping_cart',
      route: '/purchase-orders',
      roles: ['MANAGER', 'STOREKEEPER', 'ACCOUNTANT'],
    },
    {
      label: 'Billing',
      icon: 'receipt_long',
      route: '/billing',
      roles: ['MANAGER', 'RECEPTIONIST', 'ACCOUNTANT'],
      children: [
        { label: 'Invoices', icon: 'description', route: '/billing/invoices' },
        { label: 'Payments', icon: 'payments', route: '/billing/payments' },
      ],
    },
    {
      label: 'Gate Security',
      icon: 'security',
      route: '/gate-security',
      roles: ['MANAGER', 'GATE_SECURITY'],
    },
    {
      label: 'Reports',
      icon: 'bar_chart',
      route: '/reports',
      roles: ['MANAGER', 'ACCOUNTANT', 'STOREKEEPER'],
      children: [
        { label: 'Analytics', icon: 'insights', route: '/reports/analytics' },
        { label: 'Vehicle History', icon: 'history', route: '/reports/vehicle-history' },
        { label: 'Revenue', icon: 'attach_money', route: '/reports/revenue' },
        { label: 'Inventory', icon: 'inventory', route: '/reports/inventory' },
      ],
    },
    {
      label: 'Settings',
      icon: 'settings',
      route: '/settings',
      roles: ['MANAGER'],
      children: [
        { label: 'Users', icon: 'people', route: '/settings/users' },
        { label: 'System', icon: 'tune', route: '/settings/system' },
      ],
    },
  ];

  readonly visibleNavItems = computed(() => {
    const role = this.currentUser()?.role;
    return this.navItems.filter(
      (item) => !item.roles || (role && item.roles.includes(role)),
    );
  });

  expandedItems = signal<Set<string>>(new Set());

  ngOnInit() {
    const savedTheme = localStorage.getItem('gms_theme');
    if (savedTheme === 'dark') {
      this.setDarkMode(true);
    }
  }

  ngOnDestroy() {}

  @HostListener('window:resize', ['$event'])
  onResize() {
    this.isMobile.set(window.innerWidth < this.mobileBreakpoint);
    if (window.innerWidth >= this.mobileBreakpoint) {
      this.sidebarOpen.set(false);
    }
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

  toggleNavItem(route: string) {
    this.expandedItems.update((items) => {
      const newSet = new Set(items);
      if (newSet.has(route)) {
        newSet.delete(route);
      } else {
        newSet.add(route);
      }
      return newSet;
    });
  }

  isExpanded(route: string): boolean {
    return this.expandedItems().has(route);
  }

  toggleDarkMode() {
    this.setDarkMode(!this.darkMode());
  }

  private setDarkMode(value: boolean) {
    this.darkMode.set(value);
    if (value) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('gms_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('gms_theme', 'light');
    }
  }

  toggleNotifications() {
    this.notificationsOpen.update((v) => !v);
  }

  toggleProfileMenu() {
    this.profileMenuOpen.update((v) => !v);
  }

  logout() {
    this.authService.logout();
  }
}
