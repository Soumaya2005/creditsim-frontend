import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Demande } from '../../core/models';
import { uneDemande } from '../../testing/donnees';
import { ClientResultat } from './client-resultat';

interface Interne {
  demande(): Demande | null;
  erreur(): string;
  decision(): string;
  classeScore(): string;
  coutTotal(): number | null;
  telecharger(): void;
}

describe('ClientResultat', () => {
  let http: HttpTestingController;
  let page: Interne;
  let racine: HTMLElement;

  function demarrer(demande: Demande | null = uneDemande({ id: 5 })): void {
    TestBed.configureTestingModule({
      imports: [ClientResultat],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ClientResultat);
    page = fixture.componentInstance as unknown as Interne;
    racine = fixture.nativeElement as HTMLElement;
    const requete = http.expectOne('/api/client/demandes/5');
    if (demande) {
      requete.flush(demande);
    } else {
      requete.flush({ message: 'Demande introuvable.' }, { status: 404, statusText: 'Not Found' });
    }
    fixture.detectChanges();
  }

  afterEach(() => vi.restoreAllMocks());

  it('affiche la demande, la décision et le coût total du crédit', () => {
    demarrer(uneDemande({ id: 5, statut: 'ACCEPTEE', mensualite: 1000, dureeMois: 60 }));

    expect(page.decision()).toBe('Accord');
    expect(page.coutTotal()).toBe(60000);
    expect(racine.textContent).toContain('Acceptée');
  });

  it("renvoie vers la page « analyse en cours » tant que l'IA n'a pas fini", () => {
    TestBed.configureTestingModule({
      imports: [ClientResultat],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } },
      ],
    });
    const navigation = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    TestBed.inject(HttpTestingController);
    TestBed.createComponent(ClientResultat);
    TestBed.inject(HttpTestingController)
      .expectOne('/api/client/demandes/5')
      .flush(uneDemande({ id: 5, analyseEnCours: true, scoreRisque: null }));

    expect(navigation).toHaveBeenCalledWith(['/client/demandes', 5, 'analyse'], { replaceUrl: true });
  });

  it('traduit chaque statut en décision lisible', () => {
    demarrer(uneDemande({ id: 5, statut: 'REFUSEE' }));
    expect(page.decision()).toBe('Refus');
  });

  it("colore en vert le score d'un bon dossier", () => {
    demarrer(uneDemande({ id: 5, scoreRisque: 88 }));
    expect(page.classeScore()).toBe('bg-success');
  });

  it("n'a pas de coût total sans mensualité (demande refusée)", () => {
    demarrer(uneDemande({ id: 5, statut: 'REFUSEE', mensualite: null, tauxPropose: null }));

    expect(page.coutTotal()).toBeNull();
  });

  it("affiche « Demande introuvable. » quand le serveur répond 404", () => {
    demarrer(null);

    expect(page.demande()).toBeNull();
    expect(page.erreur()).toBe('Demande introuvable.');
    expect(racine.textContent).toContain('Demande introuvable.');
  });

  it('télécharge le récapitulatif PDF de cette demande', () => {
    demarrer();
    const noms: string[] = [];
    URL.createObjectURL = vi.fn(() => 'blob:test') as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn() as unknown as typeof URL.revokeObjectURL;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      noms.push(this.download);
    });

    page.telecharger();

    http.expectOne({ method: 'GET', url: '/api/client/demandes/5/pdf' })
      .flush(new Blob(['%PDF'], { type: 'application/pdf' }));
    expect(noms).toEqual(['demande-5.pdf']);
  });
});
