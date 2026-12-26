import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { uneDemande } from '../../testing/donnees';
import { ClientAnalyse } from './client-analyse';

describe('ClientAnalyse', () => {
  let http: HttpTestingController;

  function ouvrir() {
    const fixture = TestBed.createComponent(ClientAnalyse);
    fixture.detectChanges();
    return { fixture, html: fixture.nativeElement as HTMLElement };
  }

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [ClientAnalyse],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => vi.useRealTimers());

  it("informe le client que sa demande est reçue et traitée par l'IA", () => {
    const { fixture, html } = ouvrir();
    http.expectOne('/api/client/demandes/5').flush(uneDemande({ id: 5, analyseEnCours: true }));
    fixture.detectChanges();

    expect(html.textContent).toContain('Votre demande a bien été reçue');
    expect(html.textContent).toContain('en cours de traitement par l');
    expect(html.querySelector('#voir-decision')).toBeNull();
  });

  it("vérifie toutes les 2 secondes puis propose de voir la décision de l'IA", () => {
    const { fixture, html } = ouvrir();
    http.expectOne('/api/client/demandes/5').flush(uneDemande({ id: 5, analyseEnCours: true }));

    vi.advanceTimersByTime(2000);
    http.expectOne('/api/client/demandes/5').flush(uneDemande({ id: 5, analyseEnCours: false }));
    // La cloche est rafraîchie pour afficher la notification « analyse terminée ».
    http.expectOne('/api/client/notifications').flush([]);
    fixture.detectChanges();

    const lien = html.querySelector('#voir-decision') as HTMLAnchorElement;
    expect(html.textContent).toContain('Analyse terminée');
    expect(lien.getAttribute('href')).toBe('/client/demandes/5');

    vi.advanceTimersByTime(10000);
    http.expectNone('/api/client/demandes/5');
  });

  it("affiche directement le résultat quand l'analyse est déjà terminée", () => {
    const { fixture, html } = ouvrir();
    http.expectOne('/api/client/demandes/5').flush(uneDemande({ id: 5 }));
    http.expectOne('/api/client/notifications').flush([]);
    fixture.detectChanges();

    expect(html.querySelector('#voir-decision')).not.toBeNull();
  });

  it('affiche une erreur si la demande est introuvable et cesse de vérifier', () => {
    const { fixture, html } = ouvrir();
    http.expectOne('/api/client/demandes/5').flush({ message: 'Demande introuvable.' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(html.textContent).toContain('Demande introuvable.');
    vi.advanceTimersByTime(10000);
    http.expectNone('/api/client/demandes/5');
  });

  it('arrête de vérifier quand la page est fermée', () => {
    const { fixture } = ouvrir();
    http.expectOne('/api/client/demandes/5').flush(uneDemande({ id: 5, analyseEnCours: true }));

    fixture.destroy();
    vi.advanceTimersByTime(10000);

    http.expectNone('/api/client/demandes/5');
  });
});
