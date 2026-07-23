import { Routes } from '@angular/router';
import { superAdminGuard } from './guards/super-admin.guard';

export const ADMIN_ROUTES: Routes = [
  // Public: Admin login (no guard)
  {
    path: 'login',
    loadComponent: () =>
      import('./auth/admin-login.component').then((m) => m.AdminLoginComponent),
    data: { title: 'Platform Admin Login' },
  },

  // Protected: Admin portal with layout
  {
    path: '',
    canActivate: [superAdminGuard],
    loadComponent: () =>
      import('./layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    children: [
      // Redirect /admin → /admin/dashboard
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      // Dashboard
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./dashboard/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
        data: { title: 'Platform Dashboard' },
      },

      // Tenants
      {
        path: 'tenants',
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./tenants/tenant-list.component').then((m) => m.TenantListComponent),
            data: { title: 'Tenant Management' },
          },
          {
            path: 'new',
            loadComponent: () =>
              import('./tenants/tenant-form.component').then((m) => m.TenantFormComponent),
            data: { title: 'Create Tenant' },
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./tenants/tenant-detail.component').then((m) => m.TenantDetailComponent),
            data: { title: 'Tenant Detail' },
          },
          {
            path: ':id/edit',
            loadComponent: () =>
              import('./tenants/tenant-form.component').then((m) => m.TenantFormComponent),
            data: { title: 'Edit Tenant' },
          },
        ],
      },

      // Platform Users
      {
        path: 'users',
        loadComponent: () =>
          import('./platform-users/platform-users.component').then((m) => m.PlatformUsersComponent),
        data: { title: 'Platform Admin Users' },
      },

      // Audit Log
      {
        path: 'audit',
        loadComponent: () =>
          import('./audit/platform-audit.component').then((m) => m.PlatformAuditComponent),
        data: { title: 'Platform Audit Log' },
      },

      // Monitoring
      {
        path: 'monitoring',
        loadComponent: () =>
          import('./monitoring/system-monitoring.component').then((m) => m.SystemMonitoringComponent),
        data: { title: 'System Monitoring' },
      },
    ],
  },
];
