import { inject } from '@angular/core';
import { CanActivateFn, ActivatedRouteSnapshot, Router } from '@angular/router';
import { AuthService, UserRole } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const requiredRoles = route.data?.['roles'] as UserRole[] | undefined;
  if (!requiredRoles || requiredRoles.length === 0) return true;

  if (authService.hasAnyRole(requiredRoles)) return true;

  // Redirect to dashboard with access denied
  router.navigate(['/dashboard'], { queryParams: { error: 'access_denied' } });
  return false;
};
