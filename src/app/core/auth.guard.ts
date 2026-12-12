import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';

/** Réserve une route à un rôle : visiteur renvoyé vers la connexion, mauvais rôle vers son propre espace. */
export const roleGuard = (roleAttendu: Role): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.connecte()) {
    return router.createUrlTree(['/login']);
  }
  if (auth.role() !== roleAttendu) {
    return router.createUrlTree([auth.espaceDe(auth.role())]);
  }
  return true;
};
