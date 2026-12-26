import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Demande } from '../../core/models';
import { uneDemande } from '../../testing/donnees';
import { ClientDemandes } from './client-demandes';

interface Interne {
  demandes(): Demande[];
  chargement(): boolean;
  erreur(): string;
  acceptees(): number;
  enEtude(): number;
  refusees(): number;
  supprimer(id: number): void;
  telecharger(id: number): void;
}

describe('ClientDemandes', () => {
  let http: HttpTestingController;
  let page: Interne;
  let racine: HTMLElement;
  let rafraichir: () => void;

  function demarrer(liste: Demande[]): void {
    TestBed.configureTestingModule({
      imports: [ClientDemandes],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ClientDemandes);
    page = fixture.componentInstance as unknown as Interne;
    racine = fixture.nativeElement as HTMLElement;
    rafraichir = () => fixture.detectChanges();
    http.expectOne('/api/client/demandes').flush(liste);
    fixture.detectChanges();
  }

  afterEach(() => vi.restoreAllMocks());

  it('affiche les demandes du client avec leur statut', () => {
    demarrer([
      uneDemande({ id: 1, statut: 'ACCEPTEE' }),
      uneDemande({ id: 2, statut: 'EN_ETUDE' }),
      uneDemande({ id: 3, statut: 'REFUSEE' }),
      uneDemande({ id: 4, statut: 'SOUMISE' }),
    ]);

    expect(page.chargement()).toBe(false);
    expect(page.acceptees()).toBe(1);
    expect(page.enEtude()).toBe(2);
    expect(page.refusees()).toBe(1);
    expect(racine.textContent).toContain('Acceptée');
    expect(racine.textContent).toContain('Refusée');
  });

  it("affiche l'erreur quand le serveur est injoignable", () => {
    TestBed.configureTestingModule({
      imports: [ClientDemandes],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(ClientDemandes);
    TestBed.inject(HttpTestingController)
      .expectOne('/api/client/demandes')
      .error(new ProgressEvent('error'), { status: 0 });
    fixture.detectChanges();

    const interne = fixture.componentInstance as unknown as Interne;
    expect(interne.erreur()).toContain('injoignable');
    expect(interne.chargement()).toBe(false);
  });

  it('propose un bouton de téléchargement pour chaque demande', () => {
    demarrer([uneDemande({ id: 1 }), uneDemande({ id: 2 })]);

    const boutons = Array.from(racine.querySelectorAll('button')).filter((b) =>
      (b.textContent ?? '').toLowerCase().includes('pdf'),
    );
    expect(boutons.length).toBeGreaterThanOrEqual(2);
  });

  it('télécharge le récapitulatif PDF de la demande choisie', () => {
    demarrer([uneDemande({ id: 12 })]);
    const noms: string[] = [];
    URL.createObjectURL = vi.fn(() => 'blob:test') as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn() as unknown as typeof URL.revokeObjectURL;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      noms.push(this.download);
    });

    page.telecharger(12);

    const requete = http.expectOne({ method: 'GET', url: '/api/client/demandes/12/pdf' });
    expect(requete.request.responseType).toBe('blob');
    requete.flush(new Blob(['%PDF'], { type: 'application/pdf' }));
    expect(noms).toEqual(['demande-12.pdf']);
  });

  it("affiche l'erreur si le téléchargement échoue", () => {
    demarrer([uneDemande({ id: 12 })]);

    page.telecharger(12);

    http.expectOne('/api/client/demandes/12/pdf')
      .flush(new Blob(), { status: 404, statusText: 'Not Found' });
    expect(page.erreur()).not.toBe('');
  });

  it('supprime une demande après confirmation puis recharge la liste', () => {
    demarrer([uneDemande({ id: 1 }), uneDemande({ id: 2 })]);
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);

    page.supprimer(1);

    http.expectOne({ method: 'DELETE', url: '/api/client/demandes/1' }).flush(null);
    http.expectOne('/api/client/demandes').flush([uneDemande({ id: 2 })]);
    rafraichir();
    expect(page.demandes()).toHaveLength(1);
  });

  it("ne supprime rien si le client annule", () => {
    demarrer([uneDemande({ id: 1 })]);
    vi.spyOn(globalThis, 'confirm').mockReturnValue(false);

    page.supprimer(1);

    http.expectNone({ method: 'DELETE', url: '/api/client/demandes/1' });
  });
});
