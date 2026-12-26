import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { unClient } from '../../testing/donnees';
import { Inscription } from './inscription';

interface Interne {
  form: { patchValue(v: object): void; invalid: boolean; controls: Record<string, { valid: boolean }> };
  erreur(): string;
  enCours(): boolean;
  inscrire(): void;
}

const REPONSE_CONNEXION = {
  token: 'jeton', tokenType: 'Bearer', expiresIn: 3600, user: unClient(),
};

describe('Inscription', () => {
  let http: HttpTestingController;
  let page: Interne;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Inscription],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(Inscription);
    fixture.detectChanges();
    page = fixture.componentInstance as unknown as Interne;
  });

  afterEach(() => vi.restoreAllMocks());

  function remplir(surcharge: object = {}): void {
    page.form.patchValue({
      nom: 'Alaoui', prenom: 'Sara', email: 'sara@creditsim.com', motDePasse: 'secret123',
      cin: 'AB123456', telephone: '0612345678', adresse: 'Casablanca', dateNaissance: '1990-05-10',
      ...surcharge,
    });
  }

  it("n'envoie rien tant que le formulaire est vide", () => {
    page.inscrire();

    http.expectNone('/api/auth/register');
    expect(page.form.invalid).toBe(true);
  });

  it('valide le format de l’e-mail et la longueur du mot de passe', () => {
    remplir({ email: 'pas-un-email' });
    expect(page.form.controls['email'].valid).toBe(false);

    remplir({ email: 'sara@creditsim.com', motDePasse: '123' });
    expect(page.form.controls['motDePasse'].valid).toBe(false);

    remplir({ motDePasse: 'secret123' });
    expect(page.form.invalid).toBe(false);
  });

  it("l'adresse est facultative", () => {
    remplir({ adresse: '' });

    expect(page.form.invalid).toBe(false);
  });

  it('crée le compte, connecte le client et ouvre ses demandes', () => {
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    remplir();

    page.inscrire();

    const inscription = http.expectOne('/api/auth/register');
    expect(inscription.request.body.cin).toBe('AB123456');
    inscription.flush(unClient());
    http.expectOne('/api/auth/login').flush(REPONSE_CONNEXION);
    expect(navigation).toHaveBeenCalledWith('/client/demandes');
  });

  it("affiche l'erreur du serveur quand l'e-mail est déjà utilisé", () => {
    remplir();

    page.inscrire();

    http.expectOne('/api/auth/register')
      .flush({ message: 'Cet email est déjà utilisé.' }, { status: 409, statusText: 'Conflict' });
    expect(page.erreur()).toBe('Cet email est déjà utilisé.');
    expect(page.enCours()).toBe(false);
  });
});
