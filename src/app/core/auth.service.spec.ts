import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { LoginResponse } from './models';

const REPONSE: LoginResponse = {
  token: 'jeton-test',
  tokenType: 'Bearer',
  expiresIn: 3600,
  user: { id: 1, nom: 'Alaoui', prenom: 'Sara', email: 'sara@creditsim.com', role: 'CLIENT', dateCreation: '2026-12-01T10:00:00' },
};

describe('AuthService', () => {
  let http: HttpTestingController;

  function demarrer(): AuthService {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(AuthService);
  }

  beforeEach(() => localStorage.clear());

  it('ouvre une session après la connexion et la mémorise', () => {
    const auth = demarrer();
    expect(auth.connecte()).toBe(false);

    let role: string | undefined;
    auth.login('sara@creditsim.com', 'secret123').subscribe((u) => (role = u.role));
    const requete = http.expectOne('/api/auth/login');
    expect(requete.request.body).toEqual({ email: 'sara@creditsim.com', password: 'secret123' });
    requete.flush(REPONSE);

    expect(role).toBe('CLIENT');
    expect(auth.connecte()).toBe(true);
    expect(auth.token()).toBe('jeton-test');
    expect(auth.role()).toBe('CLIENT');
    expect(localStorage.getItem('creditsim_session')).toContain('jeton-test');
  });

  it("restaure la session au démarrage tant que le jeton n'a pas expiré", () => {
    localStorage.setItem(
      'creditsim_session',
      JSON.stringify({ token: 'ancien', expireLe: Date.now() + 60_000, utilisateur: REPONSE.user }),
    );
    const auth = demarrer();
    expect(auth.connecte()).toBe(true);
    expect(auth.utilisateur()?.prenom).toBe('Sara');
  });

  it('ignore une session expirée', () => {
    localStorage.setItem(
      'creditsim_session',
      JSON.stringify({ token: 'ancien', expireLe: Date.now() - 1000, utilisateur: REPONSE.user }),
    );
    const auth = demarrer();
    expect(auth.connecte()).toBe(false);
    expect(localStorage.getItem('creditsim_session')).toBeNull();
  });

  it('se déconnecte et revient à la page de connexion', () => {
    const auth = demarrer();
    auth.login('sara@creditsim.com', 'secret123').subscribe();
    http.expectOne('/api/auth/login').flush(REPONSE);
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    auth.logout();

    expect(auth.connecte()).toBe(false);
    expect(localStorage.getItem('creditsim_session')).toBeNull();
    expect(navigation).toHaveBeenCalledWith(['/login']);
  });

  it("l'inscription crée le compte puis connecte le client", () => {
    const auth = demarrer();
    let role: string | undefined;
    auth
      .inscrire({
        nom: 'Alaoui', prenom: 'Sara', email: 'sara@creditsim.com', motDePasse: 'secret123',
        cin: 'AB123456', telephone: '0612345678', adresse: '', dateNaissance: '1990-05-10',
      })
      .subscribe((u) => (role = u.role));
    http.expectOne('/api/auth/register').flush(REPONSE.user);
    http.expectOne('/api/auth/login').flush(REPONSE);
    expect(role).toBe('CLIENT');
    expect(auth.connecte()).toBe(true);
  });

  it("donne l'espace d'accueil de chaque rôle", () => {
    const auth = demarrer();
    expect(auth.espaceDe('CLIENT')).toBe('/client/demandes');
    expect(auth.espaceDe('GESTIONNAIRE')).toBe('/gestionnaire/demandes');
    expect(auth.espaceDe('ADMIN')).toBe('/admin/utilisateurs');
    expect(auth.espaceDe(null)).toBe('/login');
  });
});
