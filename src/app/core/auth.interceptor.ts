import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/** Ajoute le jeton JWT aux appels /api ; un 401 sur une page protégée déconnecte l'utilisateur. */
export const authInterceptor: HttpInterceptorFn = (requete, suivant) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const appelApi = requete.url.startsWith('/api');
  const requeteAuth = token && appelApi ? requete.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : requete;

  return suivant(requeteAuth).pipe(
    catchError((erreur: unknown) => {
      const pageConnexion = requete.url.includes('/api/auth/login');
      if (erreur instanceof HttpErrorResponse && erreur.status === 401 && token && !pageConnexion) {
        auth.logout();
      }
      return throwError(() => erreur);
    }),
  );
};
