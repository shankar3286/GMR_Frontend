import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

const BASE = `${environment.apiUrl}/platform`;

export interface PaginatedResponse<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface Tenant {
  id: string;
  name: string;
  workshopName?: string;
  slug: string;
  logoUrl?: string;
  plan: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';
  currency: string;
  timezone: string;
  country?: string;
  city?: string;
  trn?: string;
  tradeLicense?: string;
  phone?: string;
  email?: string;
  maxUsers: number;
  maxBranches: number;
  storageLimitGb: number;
  expiryDate?: string;
  lastTenantLogin?: string;
  createdAt: string;
  updatedAt: string;
  _count?: { users: number; vehicles: number; receptions: number; jobOrders: number; invoices: number };
}

export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
}

export interface PlatformAuditLog {
  id: string;
  adminId: string;
  action: string;
  targetTenantId?: string;
  description: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  timestamp: string;
  admin: { id: string; firstName: string; lastName: string; email: string };
}

export interface DashboardStats {
  tenants: { total: number; active: number; suspended: number; archived: number };
  users: { total: number; active: number };
  vehicles: number;
  jobOrders: number;
  licenseExpiringSoon: number;
}

export interface SystemHealth {
  status: 'healthy' | 'degraded';
  timestamp: string;
  services: {
    postgresql: { healthy: boolean; latencyMs: number; error?: string };
    redis: { healthy: boolean; latencyMs: number; error?: string };
    bullQueue: { healthy: boolean; failedCount: number; activeCount: number };
  };
}

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  constructor(private readonly http: HttpClient) {}

  // ── Dashboard ────────────────────────────────────────────────────────────

  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${BASE}/tenants/dashboard`);
  }

  // ── Tenants ──────────────────────────────────────────────────────────────

  getTenants(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    plan?: string;
  } = {}): Observable<PaginatedResponse<Tenant>> {
    let httpParams = new HttpParams();
    if (params.page) httpParams = httpParams.set('page', params.page);
    if (params.limit) httpParams = httpParams.set('limit', params.limit);
    if (params.search) httpParams = httpParams.set('search', params.search);
    if (params.status) httpParams = httpParams.set('status', params.status);
    if (params.plan) httpParams = httpParams.set('plan', params.plan);
    return this.http.get<PaginatedResponse<Tenant>>(`${BASE}/tenants`, { params: httpParams });
  }

  getTenant(id: string): Observable<Tenant> {
    return this.http.get<Tenant>(`${BASE}/tenants/${id}`);
  }

  createTenant(data: Record<string, unknown>): Observable<{ tenant: Tenant; manager: AdminUser; inviteLink: string }> {
    return this.http.post<{ tenant: Tenant; manager: AdminUser; inviteLink: string }>(`${BASE}/tenants`, data);
  }

  updateTenant(id: string, data: Record<string, unknown>): Observable<Tenant> {
    return this.http.put<Tenant>(`${BASE}/tenants/${id}`, data);
  }

  activateTenant(id: string): Observable<Tenant> {
    return this.http.patch<Tenant>(`${BASE}/tenants/${id}/activate`, {});
  }

  suspendTenant(id: string): Observable<Tenant> {
    return this.http.patch<Tenant>(`${BASE}/tenants/${id}/suspend`, {});
  }

  archiveTenant(id: string): Observable<Tenant> {
    return this.http.patch<Tenant>(`${BASE}/tenants/${id}/archive`, {});
  }

  resetManagerPassword(id: string): Observable<{ managerId: string; managerEmail: string; inviteLink: string }> {
    return this.http.post<{ managerId: string; managerEmail: string; inviteLink: string }>(
      `${BASE}/tenants/${id}/reset-manager-password`,
      {},
    );
  }

  impersonateTenant(id: string, reason: string): Observable<{
    impersonationToken: string;
    sessionToken: string;
    expiresAt: string;
    tenant: { id: string; name: string; slug: string };
    impersonatingAs: { id: string; email: string };
  }> {
    return this.http.post<any>(`${BASE}/tenants/${id}/impersonate`, { reason });
  }

  endImpersonation(sessionToken: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${BASE}/tenants/impersonation/${sessionToken}/end`,
      {},
    );
  }

  // ── Platform Users ───────────────────────────────────────────────────────

  getAdminUsers(params: { page?: number; search?: string } = {}): Observable<PaginatedResponse<AdminUser>> {
    let httpParams = new HttpParams();
    if (params.page) httpParams = httpParams.set('page', params.page);
    if (params.search) httpParams = httpParams.set('search', params.search);
    return this.http.get<PaginatedResponse<AdminUser>>(`${BASE}/users`, { params: httpParams });
  }

  createAdminUser(data: Record<string, unknown>): Observable<AdminUser> {
    return this.http.post<AdminUser>(`${BASE}/users`, data);
  }

  deactivateAdminUser(id: string): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`${BASE}/users/${id}/deactivate`, {});
  }

  reactivateAdminUser(id: string): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`${BASE}/users/${id}/reactivate`, {});
  }

  // ── Audit ────────────────────────────────────────────────────────────────

  getAuditLogs(params: {
    page?: number;
    action?: string;
    targetTenantId?: string;
    from?: string;
    to?: string;
  } = {}): Observable<PaginatedResponse<PlatformAuditLog>> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') httpParams = httpParams.set(k, String(v));
    });
    return this.http.get<PaginatedResponse<PlatformAuditLog>>(`${BASE}/audit`, { params: httpParams });
  }

  getAuditActionTypes(): Observable<string[]> {
    return this.http.get<string[]>(`${BASE}/audit/actions`);
  }

  // ── Monitoring ───────────────────────────────────────────────────────────

  getSystemHealth(): Observable<SystemHealth> {
    return this.http.get<SystemHealth>(`${BASE}/monitoring/health`);
  }

  getQueueStats(): Observable<{
    queue: string;
    counts: { waiting: number; active: number; completed: number; failed: number; delayed: number };
    recentFailures: { id: string | number; name: string; failedAt?: number; reason: string; attemptsMade: number }[];
  }> {
    return this.http.get<any>(`${BASE}/monitoring/queues`);
  }
}
