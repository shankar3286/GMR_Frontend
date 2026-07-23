import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AdminAuthService } from '../services/admin-auth.service';
import { environment } from '../../../environments/environment';

/**
 * adminAuthInterceptor
 *
 * Attaches the SUPER_ADMIN Bearer token to all /platform/* requests.
 * On 401, attempts a single token refresh then retries the original request.
 * On second 401, logs out and redirects to /admin/login.
 *
 * This interceptor is registered ONLY for the admin HTTP client (see admin.routes.ts),
 * so it never interferes with tenant API calls.
 */
export const adminAuthInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
) => {
  const authService = inject(AdminAuthService);

  // Only inject token for platform API calls
  if (!req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const token = authService.getAccessToken();
  const authedReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authedReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) return throwError(() => error);

      // Attempt token refresh once
      return authService.refreshToken().pipe(
        switchMap((tokens) => {
          const retryReq = req.clone({
            setHeaders: { Authorization: `Bearer ${tokens.accessToken}` },
          });
          return next(retryReq);
        }),
        catchError((refreshError) => {
          authService.logout();
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
