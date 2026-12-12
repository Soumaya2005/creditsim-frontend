import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Login } from './login';

describe('Login', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  function remplir(racine: HTMLElement, email: string, motDePasse: string): void {
    const champEmail = racine.querySelector<HTMLInputElement>('#email')!;
    const champMdp = racine.querySelector<HTMLInputElement>('#password')!;
    champEmail.value = email;
    champEmail.dispatchEvent(new Event('input'));
    champMdp.value = motDePasse;
    champMdp.dispatchEvent(new Event('input'));
  }

  it("n'envoie rien tant que le formulaire est invalide", () => {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit'));
    TestBed.inject(HttpTestingController).expectNone('/api/auth/login');
  });

  it("connecte l'utilisateur et le dirige vers son espace", () => {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    remplir(fixture.nativeElement as HTMLElement, 'admin@creditsim.com', 'Admin1234!');
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit'));

    const requete = TestBed.inject(HttpTestingController).expectOne('/api/auth/login');
    requete.flush({
      token: 'jeton', tokenType: 'Bearer', expiresIn: 3600,
      user: { id: 1, nom: 'Système', prenom: 'Administrateur', email: 'admin@creditsim.com', role: 'ADMIN', dateCreation: '' },
    });
    expect(navigation).toHaveBeenCalledWith('/admin/utilisateurs');
  });

  it("affiche l'erreur renvoyée par le serveur", () => {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    remplir(fixture.nativeElement as HTMLElement, 'admin@creditsim.com', 'faux');
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit'));

    TestBed.inject(HttpTestingController)
      .expectOne('/api/auth/login')
      .flush({ message: 'Identifiants incorrects.' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Identifiants incorrects.');
  });
});
