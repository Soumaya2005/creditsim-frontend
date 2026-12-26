import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { uneDemande } from '../../testing/donnees';
import { ClientNouvelleDemande } from './client-nouvelle-demande';

interface Interne {
  form: {
    patchValue(v: object): void;
    invalid: boolean;
    controls: Record<string, { valid: boolean; setValue(v: unknown): void }>;
  };
  erreur(): string;
  enCours(): boolean;
  invalide(nom: string): boolean;
  soumettre(): void;
}

describe('ClientNouvelleDemande', () => {
  let http: HttpTestingController;
  let page: Interne;
  let navigation: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ClientNouvelleDemande],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    navigation = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(ClientNouvelleDemande);
    fixture.detectChanges();
    page = fixture.componentInstance as unknown as Interne;
  });

  afterEach(() => vi.restoreAllMocks());

  function remplir(surcharge: object = {}): void {
    page.form.patchValue({
      montant: 50000, dureeMois: 60, revenusMensuels: 15000, chargesMensuelles: 0, situationPro: 'CDI',
      ...surcharge,
    });
  }

  it("commence avec une situation « CDI » et des charges à zéro", () => {
    expect(page.form.invalid).toBe(true); // montant, durée et revenus manquent
    expect(page.form.controls['situationPro'].valid).toBe(true);
    expect(page.form.controls['chargesMensuelles'].valid).toBe(true);
  });

  it("n'envoie rien quand le formulaire est invalide", () => {
    page.soumettre();

    http.expectNone({ method: 'POST', url: '/api/client/demandes' });
    expect(page.enCours()).toBe(false);
  });

  it('refuse un montant trop faible et une durée hors limites', () => {
    remplir({ montant: 500 });
    expect(page.form.controls['montant'].valid).toBe(false);

    remplir({ montant: 50000, dureeMois: 3 });
    expect(page.form.controls['dureeMois'].valid).toBe(false);

    remplir({ dureeMois: 400 });
    expect(page.form.controls['dureeMois'].valid).toBe(false);

    remplir({ dureeMois: 60 });
    expect(page.form.invalid).toBe(false);
  });

  it('dépose la demande avec des nombres puis ouvre la page de résultat', () => {
    remplir({ montant: '50000', dureeMois: '60' });

    page.soumettre();

    const requete = http.expectOne({ method: 'POST', url: '/api/client/demandes' });
    expect(requete.request.body).toEqual({
      montant: 50000, dureeMois: 60, revenusMensuels: 15000, chargesMensuelles: 0, situationPro: 'CDI',
    });
    requete.flush(uneDemande({ id: 42 }));
    expect(navigation).toHaveBeenCalledWith(['/client/demandes', 42]);
  });

  it("ouvre la page « analyse en cours » quand l'IA analyse encore la demande", () => {
    remplir();

    page.soumettre();

    http.expectOne({ method: 'POST', url: '/api/client/demandes' })
      .flush(uneDemande({ id: 43, analyseEnCours: true, scoreRisque: null }));
    expect(navigation).toHaveBeenCalledWith(['/client/demandes', 43, 'analyse']);
  });

  it("affiche l'erreur du serveur et permet de réessayer", () => {
    remplir();

    page.soumettre();

    http.expectOne('/api/client/demandes')
      .flush({ message: 'montant : doit être supérieur à 0' }, { status: 400, statusText: 'Bad Request' });
    expect(page.erreur()).toBe('montant : doit être supérieur à 0');
    expect(page.enCours()).toBe(false);
    expect(navigation).not.toHaveBeenCalled();
  });
});
