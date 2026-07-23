import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AdminAuthService } from '../services/admin-auth.service';

/**
 * superAdminGuard
 *
 * Protects all /admin/* routes (except /admin/login).
 * Redirects unauthenticated users to /admin/login.
 * Uses AdminAuthService — completely independent of tenant authGuard.
 */
export const superAdminGuard: CanActivateFn = () => {
  const auth = inject(AdminAuthService);
  const router = inject(Router);

  if (auth.isAuthenticated()) return true;

  router.navigate(['/admin/login'], {
    queryParams: { returnUrl: router.routerState.snapshot.url },
  });
  return false;
};
