import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { roleGuard } from './auth.guard';
import { provideHttpClient } from '@angular/common/http';
import { Role } from './models';

describe('roleGuard', () => {
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    auth = TestBed.inject(AuthService);
  });

  function appliquer(role: Role): boolean | UrlTree {
    return TestBed.runInInjectionContext(
      () => roleGuard(role)({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot) as boolean | UrlTree,
    );
  }

  function connecterEn(role: Role): void {
    auth.token.set('jeton');
    auth.utilisateur.set({ id: 1, nom: 'N', prenom: 'P', email: 'e@creditsim.com', role, dateCreation: '' });
  }

  it('renvoie un visiteur vers la connexion', () => {
    const resultat = appliquer('CLIENT');
    expect(resultat instanceof UrlTree).toBe(true);
    expect((resultat as UrlTree).toString()).toBe('/login');
  });

  it('laisse passer le bon rôle', () => {
    connecterEn('CLIENT');
    expect(appliquer('CLIENT')).toBe(true);
  });

  it('renvoie le mauvais rôle vers son propre espace', () => {
    connecterEn('CLIENT');
    const resultat = appliquer('ADMIN');
    expect((resultat as UrlTree).toString()).toBe('/client/demandes');
  });
});
