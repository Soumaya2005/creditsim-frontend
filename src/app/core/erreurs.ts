import { HttpErrorResponse } from '@angular/common/http';

/** Extrait un message lisible d'une erreur HTTP (le backend renvoie {"message": "..."}). */
export function messageErreur(erreur: unknown, parDefaut = 'Une erreur est survenue. Réessayez.'): string {
  if (erreur instanceof HttpErrorResponse) {
    if (erreur.status === 0) {
      return 'Le serveur est injoignable. Vérifiez que le backend est démarré.';
    }
    const corps = erreur.error;
    if (corps && typeof corps === 'object' && typeof corps.message === 'string' && corps.message) {
      return corps.message;
    }
    if (erreur.status === 401) {
      return 'Identifiants incorrects ou session expirée.';
    }
    if (erreur.status === 403) {
      return "Vous n'avez pas le droit d'effectuer cette action.";
    }
  }
  return parDefaut;
}
