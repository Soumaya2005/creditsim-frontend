import { HttpErrorResponse } from '@angular/common/http';
import { messageErreur } from './erreurs';

describe('messageErreur', () => {
  it('renvoie le message du backend', () => {
    const e = new HttpErrorResponse({ status: 409, error: { message: 'Cet email est déjà utilisé.' } });
    expect(messageErreur(e)).toBe('Cet email est déjà utilisé.');
  });

  it('signale un serveur injoignable', () => {
    expect(messageErreur(new HttpErrorResponse({ status: 0 }))).toContain('injoignable');
  });

  it('traduit les codes 401 et 403', () => {
    expect(messageErreur(new HttpErrorResponse({ status: 401 }))).toContain('Identifiants');
    expect(messageErreur(new HttpErrorResponse({ status: 403 }))).toContain('droit');
  });

  it('utilise le message par défaut pour une erreur inconnue', () => {
    expect(messageErreur(new Error('x'), 'Oups')).toBe('Oups');
  });
});
