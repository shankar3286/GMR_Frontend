import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: 'SUPER_ADMIN';
  isActive: boolean;
  avatarUrl?: string;
  lastLogin?: string;
}

export interface AdminTokens {
  accessToken: string;
  refreshToken: string;
  admin: AdminUser;
}

/**
 * AdminAuthService
 *
 * Manages SUPER_ADMIN authentication entirely separately from tenant AuthService.
 * Uses distinct localStorage keys ('gms_admin_*') to prevent any state bleed
 * between the platform portal and the tenant portal.
 */
@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private readonly apiUrl = `${environment.apiUrl}/platform/auth`;
  private readonly ACCESS_TOKEN_KEY = 'gms_admin_access_token';
  private readonly REFRESH_TOKEN_KEY = 'gms_admin_refresh_token';
  private readonly ADMIN_USER_KEY = 'gms_admin_user';
  // Stored when an impersonation session is active
  private readonly IMPERSONATION_KEY = 'gms_admin_impersonation';

  private readonly _currentAdmin = signal<AdminUser | null>(this.loadAdmin());
  private readonly _isAuthenticated = computed(() => !!this._currentAdmin());
  private readonly _impersonationSession = signal<ImpersonationState | null>(
    this.loadImpersonation(),
  );

  readonly currentAdmin = this._currentAdmin.asReadonly();
  readonly isAuthenticated = this._isAuthenticated;
  readonly impersonationSession = this._impersonationSession.asReadonly();
  readonly isImpersonating = computed(() => !!this._impersonationSession());
  readonly displayName = computed(() => {
    const a = this._currentAdmin();
    return a ? `${a.firstName} ${a.lastName}` : '';
  });

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router,
  ) {}

  login(email: string, password: string): Observable<AdminTokens> {
    return this.http
      .post<AdminTokens>(`${this.apiUrl}/login`, { email, password })
      .pipe(
        tap((r) => this.handleSuccess(r)),
        catchError((err) => throwError(() => err)),
      );
  }

  logout(): void {
    const refreshToken = this.getRefreshToken();
    if (refreshToken) {
      this.http.post(`${this.apiUrl}/logout`, { refreshToken }).subscribe();
    }
    this.clearAll();
    this.router.navigate(['/admin/login']);
  }

  refreshToken(): Observable<AdminTokens> {
    const token = this.getRefreshToken();
    if (!token) {
      this.clearAll();
      return throwError(() => new Error('No refresh token'));
    }
    return this.http
      .post<AdminTokens>(`${this.apiUrl}/refresh`, { refreshToken: token })
      .pipe(tap((r) => this.handleSuccess(r)));
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  // ── Impersonation ──────────────────────────────────────────────────────────

  startImpersonation(session: ImpersonationState): void {
    localStorage.setItem(this.IMPERSONATION_KEY, JSON.stringify(session));
    this._impersonationSession.set(session);
  }

  endImpersonation(): void {
    const session = this._impersonationSession();
    if (!session) return;

    // Notify backend to close the session
    const accessToken = this.getAccessToken();
    this.http
      .post(
        `${environment.apiUrl}/platform/tenants/impersonation/${session.sessionToken}/end`,
        {},
        { headers: { Authorization: `Bearer ${accessToken}` } },
      )
      .subscribe();

    localStorage.removeItem(this.IMPERSONATION_KEY);
    this._impersonationSession.set(null);
  }

  // ── Private ────────────────────────────────────────────────────────────────

  private handleSuccess(response: AdminTokens): void {
    localStorage.setItem(this.ACCESS_TOKEN_KEY, response.accessToken);
    localStorage.setItem(this.REFRESH_TOKEN_KEY, response.refreshToken);
    localStorage.setItem(this.ADMIN_USER_KEY, JSON.stringify(response.admin));
    this._currentAdmin.set(response.admin);
  }

  private clearAll(): void {
    localStorage.removeItem(this.ACCESS_TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem(this.ADMIN_USER_KEY);
    localStorage.removeItem(this.IMPERSONATION_KEY);
    this._currentAdmin.set(null);
    this._impersonationSession.set(null);
  }

  private loadAdmin(): AdminUser | null {
    try {
      const stored = localStorage.getItem(this.ADMIN_USER_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  private loadImpersonation(): ImpersonationState | null {
    try {
      const stored = localStorage.getItem(this.IMPERSONATION_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }
}

export interface ImpersonationState {
  sessionToken: string;
  impersonationToken: string;
  tenantId: string;
  tenantName: string;
  startedAt: string;
  expiresAt: string;
}
