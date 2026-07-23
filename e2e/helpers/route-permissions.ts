import { AppRole } from './auth';

/**
 * Single source of truth for route ↔ role permissions.
 * Derived directly from app.routes.ts `data.roles` arrays.
 *
 * 'allowed' = roles that CAN access the route
 * 'blocked' = all other roles (auto-computed below)
 */
export interface RoutePermission {
  path: string;
  label: string;
  allowed: AppRole[];
}

const ALL_ROLES: AppRole[] = [
  'MANAGER',
  'RECEPTIONIST',
  'TECHNICIAN',
  'STOREKEEPER',
  'ACCOUNTANT',
  'GATE_SECURITY',
];

export const ROUTE_PERMISSIONS: RoutePermission[] = [
  {
    path: '/reception',
    label: 'Reception',
    allowed: ['MANAGER', 'RECEPTIONIST'],
  },
  {
    path: '/quotations',
    label: 'Quotations',
    allowed: ['MANAGER', 'RECEPTIONIST', 'ACCOUNTANT'],
  },
  {
    path: '/job-orders',
    label: 'Job Orders',
    allowed: ['MANAGER', 'RECEPTIONIST', 'TECHNICIAN'],
  },
  {
    path: '/inventory',
    label: 'Inventory',
    allowed: ['MANAGER', 'STOREKEEPER', 'TECHNICIAN', 'ACCOUNTANT'],
  },
  {
    path: '/suppliers',
    label: 'Suppliers',
    allowed: ['MANAGER', 'STOREKEEPER', 'ACCOUNTANT'],
  },
  {
    path: '/purchase-orders',
    label: 'Purchase Orders',
    allowed: ['MANAGER', 'STOREKEEPER', 'ACCOUNTANT'],
  },
  {
    path: '/billing/invoices',
    label: 'Billing',
    allowed: ['MANAGER', 'RECEPTIONIST', 'ACCOUNTANT'],
  },
  {
    path: '/gate-security',
    label: 'Gate Security',
    allowed: ['MANAGER', 'GATE_SECURITY'],
  },
  {
    path: '/reports/analytics',
    label: 'Reports',
    allowed: ['MANAGER', 'ACCOUNTANT', 'STOREKEEPER'],
  },
  {
    path: '/settings/users',
    label: 'Settings',
    allowed: ['MANAGER'],
  },
];

/** Returns routes this role is NOT allowed to access. */
export function blockedRoutes(role: AppRole): RoutePermission[] {
  return ROUTE_PERMISSIONS.filter((r) => !r.allowed.includes(role));
}

/** Returns routes this role IS allowed to access. */
export function allowedRoutes(role: AppRole): RoutePermission[] {
  return ROUTE_PERMISSIONS.filter((r) => r.allowed.includes(role));
}
