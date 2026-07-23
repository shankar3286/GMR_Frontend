import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl?: string;
  lastLogin?: string;
}

export type UserRole =
  | 'MANAGER'
  | 'RECEPTIONIST'
  | 'TECHNICIAN'
  | 'STOREKEEPER'
  | 'ACCOUNTANT'
  | 'GATE_SECURITY';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: User;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = `${environment.apiUrl}/auth`;
  private readonly ACCESS_TOKEN_KEY = 'gms_access_token';
  private readonly REFRESH_TOKEN_KEY = 'gms_refresh_token';

  // Reactive signals
  private readonly _currentUser = signal<User | null>(this.loadUser());
  private readonly _isAuthenticated = computed(() => !!this._currentUser());

  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = this._isAuthenticated;
  readonly currentRole = computed(() => this._currentUser()?.role ?? null);
  readonly userDisplayName = computed(() => {
    const u = this._currentUser();
    return u ? `${u.firstName} ${u.lastName}` : '';
  });

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router,
  ) {}

  login(email: string, password: string): Observable<AuthTokens> {
    return this.http.post<AuthTokens>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap((response) => this.handleAuthSuccess(response)),
      catchError((err) => throwError(() => err)),
    );
  }

  logout(): void {
    const refreshToken = this.getRefreshToken();
    if (refreshToken) {
      this.http.post(`${this.apiUrl}/logout`, { refreshToken }).subscribe();
    }
    this.clearTokens();
    this._currentUser.set(null);
    this.router.navigate(['/auth/login']);
  }

  refreshToken(): Observable<AuthTokens> {
    const refreshToken = this.getRefreshToken();
    const user = this._currentUser();

    if (!refreshToken || !user) {
      this.clearTokens();
      return throwError(() => new Error('No refresh token'));
    }

    return this.http
      .post<AuthTokens>(`${this.apiUrl}/refresh`, {
        refreshToken,
        userId: user.id,
      })
      .pipe(tap((response) => this.handleAuthSuccess(response)));
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_TOKEN_KEY);
  }

  hasRole(...roles: UserRole[]): boolean {
    const role = this._currentUser()?.role;
    return role ? roles.includes(role) : false;
  }

  hasAnyRole(roles: UserRole[]): boolean {
    return this.hasRole(...roles);
  }

  isManager(): boolean {
    return this.hasRole('MANAGER');
  }

  private handleAuthSuccess(response: AuthTokens): void {
    localStorage.setItem(this.ACCESS_TOKEN_KEY, response.accessToken);
    localStorage.setItem(this.REFRESH_TOKEN_KEY, response.refreshToken);
    localStorage.setItem('gms_user', JSON.stringify(response.user));
    this._currentUser.set(response.user);
  }

  private clearTokens(): void {
    localStorage.removeItem(this.ACCESS_TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem('gms_user');
  }

  private loadUser(): User | null {
    try {
      const stored = localStorage.getItem('gms_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }
}
