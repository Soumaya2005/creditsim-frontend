import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controle: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpClient);
    controle = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
  });

  it("n'ajoute pas d'en-tête sans jeton", () => {
    http.get('/api/client/demandes').subscribe();
    const requete = controle.expectOne('/api/client/demandes');
    expect(requete.request.headers.has('Authorization')).toBe(false);
    requete.flush([]);
  });

  it("ajoute le jeton aux appels de l'API", () => {
    auth.token.set('mon-jeton');
    http.get('/api/client/demandes').subscribe();
    const requete = controle.expectOne('/api/client/demandes');
    expect(requete.request.headers.get('Authorization')).toBe('Bearer mon-jeton');
    requete.flush([]);
  });

  it("n'envoie pas le jeton hors de l'API", () => {
    auth.token.set('mon-jeton');
    http.get('/assets/logo.svg').subscribe();
    const requete = controle.expectOne('/assets/logo.svg');
    expect(requete.request.headers.has('Authorization')).toBe(false);
    requete.flush('');
  });

  it('déconnecte sur une réponse 401', () => {
    auth.token.set('mon-jeton');
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    http.get('/api/client/demandes').subscribe({ error: () => undefined });
    controle.expectOne('/api/client/demandes').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.connecte()).toBe(false);
    expect(navigation).toHaveBeenCalledWith(['/login']);
  });
});
