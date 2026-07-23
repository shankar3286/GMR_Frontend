import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  // ── Platform Super Admin Portal ──────────────────────────────────────────
  // Completely isolated from the tenant application.
  // Uses AdminAuthService (separate tokens), SuperAdminGuard, AdminApiService.
  // No tenant business data is accessible from these routes.
  {
    path: 'admin',
    loadChildren: () =>
      import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },

  // ── Tenant Auth ──────────────────────────────────────────────────────────
  {
    path: 'auth',
    loadChildren: () =>
      import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },

  // Protected routes
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/main-layout/main-layout.component').then(
        (m) => m.MainLayoutComponent
      ),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },

      // Dashboard
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent
          ),
        data: { title: 'Dashboard', icon: 'dashboard' },
      },

      // Reception
      {
        path: 'reception',
        canActivate: [roleGuard],
        data: {
          title: 'Vehicle Reception',
          icon: 'car_repair',
          roles: ['MANAGER', 'RECEPTIONIST'],
        },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/reception/reception-list/reception-list.component').then(
                (m) => m.ReceptionListComponent
              ),
          },
          {
            path: 'new',
            loadComponent: () =>
              import('./features/reception/vehicle-reception/vehicle-reception.component').then(
                (m) => m.VehicleReceptionComponent
              ),
            data: { title: 'New Reception' },
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/reception/reception-detail/reception-detail.component').then(
                (m) => m.ReceptionDetailComponent
              ),
            data: { title: 'Reception Detail' },
          },
        ],
      },

      // Inspection
      {
        path: 'inspection/:receptionId',
        canActivate: [roleGuard],
        data: {
          title: 'Vehicle Inspection',
          icon: 'search',
          roles: ['MANAGER', 'RECEPTIONIST', 'TECHNICIAN'],
        },
        loadComponent: () =>
          import('./features/inspection/inspection-form/inspection-form.component').then(
            (m) => m.InspectionFormComponent
          ),
      },

      // Quotations
      {
        path: 'quotations',
        canActivate: [roleGuard],
        data: {
          title: 'Quotations',
          icon: 'request_quote',
          roles: ['MANAGER', 'RECEPTIONIST', 'ACCOUNTANT'],
        },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/quotation/quotation-list/quotation-list.component').then(
                (m) => m.QuotationListComponent
              ),
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/quotation/quotation-detail/quotation-detail.component').then(
                (m) => m.QuotationDetailComponent
              ),
          },
        ],
      },

      // Job Orders
      {
        path: 'job-orders',
        canActivate: [roleGuard],
        data: {
          title: 'Job Orders',
          icon: 'build',
          roles: ['MANAGER', 'RECEPTIONIST', 'TECHNICIAN'],
        },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/job-orders/job-order-list/job-order-list.component').then(
                (m) => m.JobOrderListComponent
              ),
          },
          {
            path: 'kanban',
            loadComponent: () =>
              import('./features/job-orders/job-order-kanban/job-order-kanban.component').then(
                (m) => m.JobOrderKanbanComponent
              ),
            data: { title: 'Kanban Board' },
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/job-orders/job-order-detail/job-order-detail.component').then(
                (m) => m.JobOrderDetailComponent
              ),
          },
        ],
      },

      // Inventory
      {
        path: 'inventory',
        canActivate: [roleGuard],
        data: {
          title: 'Inventory',
          icon: 'inventory_2',
          roles: ['MANAGER', 'STOREKEEPER', 'TECHNICIAN', 'ACCOUNTANT'],
        },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/inventory/inventory-list/inventory-list.component').then(
                (m) => m.InventoryListComponent
              ),
          },
          {
            path: 'transactions',
            loadComponent: () =>
              import('./features/inventory/inventory-transactions/inventory-transactions.component').then(
                (m) => m.InventoryTransactionsComponent
              ),
            data: { title: 'Stock Transactions' },
          },
          {
            path: 'alerts',
            loadComponent: () =>
              import('./features/inventory/low-stock-alerts/low-stock-alerts.component').then(
                (m) => m.LowStockAlertsComponent
              ),
            data: { title: 'Low Stock Alerts' },
          },
          {
            path: 'spare-parts',
            loadComponent: () =>
              import('./features/inventory/spare-part-requests/spare-part-requests.component').then(
                (m) => m.SparePartRequestsComponent
              ),
            data: { title: 'Spare Part Requests' },
          },
        ],
      },

      // Suppliers
      {
        path: 'suppliers',
        canActivate: [roleGuard],
        data: {
          title: 'Suppliers',
          icon: 'local_shipping',
          roles: ['MANAGER', 'STOREKEEPER', 'ACCOUNTANT'],
        },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/suppliers/supplier-list/supplier-list.component').then(
                (m) => m.SupplierListComponent
              ),
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/suppliers/supplier-detail/supplier-detail.component').then(
                (m) => m.SupplierDetailComponent
              ),
          },
        ],
      },

      // Purchase Orders
      {
        path: 'purchase-orders',
        canActivate: [roleGuard],
        data: {
          title: 'Purchase Orders',
          icon: 'shopping_cart',
          roles: ['MANAGER', 'STOREKEEPER', 'ACCOUNTANT'],
        },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/purchase-orders/purchase-order-list/purchase-order-list.component').then(
                (m) => m.PurchaseOrderListComponent
              ),
          },
          {
            path: ':id',
            loadComponent: () =>
              import('./features/purchase-orders/purchase-order-detail/purchase-order-detail.component').then(
                (m) => m.PurchaseOrderDetailComponent
              ),
          },
        ],
      },

      // Billing
      {
        path: 'billing',
        canActivate: [roleGuard],
        data: {
          title: 'Billing',
          icon: 'receipt_long',
          roles: ['MANAGER', 'RECEPTIONIST', 'ACCOUNTANT'],
        },
        children: [
          {
            path: '',
            redirectTo: 'invoices',
            pathMatch: 'full',
          },
          {
            path: 'invoices',
            loadComponent: () =>
              import('./features/billing/invoice-list/invoice-list.component').then(
                (m) => m.InvoiceListComponent
              ),
            data: { title: 'Invoices' },
          },
          {
            path: 'invoices/:id',
            loadComponent: () =>
              import('./features/billing/invoice-detail/invoice-detail.component').then(
                (m) => m.InvoiceDetailComponent
              ),
            data: { title: 'Invoice Detail' },
          },
          {
            path: 'payments',
            loadComponent: () =>
              import('./features/billing/payment-list/payment-list.component').then(
                (m) => m.PaymentListComponent
              ),
            data: { title: 'Payments' },
          },
        ],
      },

      // Gate Security
      {
        path: 'gate-security',
        canActivate: [roleGuard],
        data: {
          title: 'Gate Security',
          icon: 'security',
          roles: ['MANAGER', 'GATE_SECURITY'],
        },
        loadComponent: () =>
          import('./features/gate-security/gate-security.component').then(
            (m) => m.GateSecurityComponent
          ),
      },

      // Reports
      {
        path: 'reports',
        canActivate: [roleGuard],
        data: {
          title: 'Reports',
          icon: 'bar_chart',
          roles: ['MANAGER', 'ACCOUNTANT', 'STOREKEEPER'],
        },
        children: [
          {
            path: '',
            redirectTo: 'analytics',
            pathMatch: 'full',
          },
          {
            path: 'analytics',
            loadComponent: () =>
              import('./features/reports/analytics/analytics.component').then(
                (m) => m.AnalyticsComponent
              ),
            data: { title: 'Analytics Dashboard' },
          },
          {
            path: 'vehicle-history',
            loadComponent: () =>
              import('./features/reports/vehicle-history/vehicle-history.component').then(
                (m) => m.VehicleHistoryComponent
              ),
            data: { title: 'Vehicle History' },
          },
          {
            path: 'revenue',
            loadComponent: () =>
              import('./features/reports/revenue/revenue.component').then(
                (m) => m.RevenueComponent
              ),
            data: { title: 'Revenue Report' },
          },
          {
            path: 'inventory',
            loadComponent: () =>
              import('./features/reports/inventory-report/inventory-report.component').then(
                (m) => m.InventoryReportComponent
              ),
            data: { title: 'Inventory Report' },
          },
        ],
      },

      // Settings
      {
        path: 'settings',
        canActivate: [roleGuard],
        data: {
          title: 'Settings',
          icon: 'settings',
          roles: ['MANAGER'],
        },
        children: [
          {
            path: 'users',
            loadComponent: () =>
              import('./features/settings/users/users.component').then(
                (m) => m.UsersComponent
              ),
            data: { title: 'User Management' },
          },
          {
            path: 'system',
            loadComponent: () =>
              import('./features/settings/system/system.component').then(
                (m) => m.SystemComponent
              ),
            data: { title: 'System Settings' },
          },
        ],
      },
    ],
  },

  // Wildcard
  { path: '**', redirectTo: 'dashboard' },
];
