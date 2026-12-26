import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { DemandeDetail } from '../../core/models';
import { unDossier } from '../../testing/donnees';
import { GestionnaireDossier } from './gestionnaire-dossier';

interface Interne {
  dossier(): DemandeDetail | null;
  erreur(): string;
  message(): string;
  enCours(): boolean;
  form: {
    patchValue(v: object): void;
    getRawValue(): { motif: string; commentaireInterne: string };
  };
  valider(): void;
  rejeter(): void;
  enregistrerCommentaire(): void;
  exporterPdf(): void;
}

describe('GestionnaireDossier', () => {
  let http: HttpTestingController;
  let page: Interne;
  let racine: HTMLElement;

  function demarrer(dossier: DemandeDetail | null = unDossier({ id: 3, commentaireInterne: 'Déjà appelé' })): void {
    TestBed.configureTestingModule({
      imports: [GestionnaireDossier],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '3' }) } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(GestionnaireDossier);
    page = fixture.componentInstance as unknown as Interne;
    racine = fixture.nativeElement as HTMLElement;
    const requete = http.expectOne('/api/gestionnaire/demandes/3');
    if (dossier) {
      requete.flush(dossier);
    } else {
      requete.flush({ message: 'Demande introuvable.' }, { status: 404, statusText: 'Not Found' });
    }
    fixture.detectChanges();
  }

  afterEach(() => vi.restoreAllMocks());

  it('affiche le dossier et préremplit la note interne', () => {
    demarrer();

    expect(page.dossier()?.clientCin).toBe('AB123456');
    expect(page.form.getRawValue().commentaireInterne).toBe('Déjà appelé');
    expect(racine.textContent).toContain('Alaoui');
  });

  it('affiche « Dossier introuvable. » quand le serveur répond 404', () => {
    demarrer(null);

    expect(page.dossier()).toBeNull();
    expect(page.erreur()).toBe('Demande introuvable.');
  });

  it('valide le dossier avec le motif et la note saisis', () => {
    demarrer();
    page.form.patchValue({ motif: 'Dossier complet', commentaireInterne: 'RAS' });

    page.valider();

    const requete = http.expectOne({ method: 'POST', url: '/api/gestionnaire/demandes/3/valider' });
    expect(requete.request.body).toEqual({ motif: 'Dossier complet', commentaireInterne: 'RAS' });
    requete.flush(unDossier({ id: 3, statut: 'ACCEPTEE', gestionnaireNom: 'Anas Idrissi' }));
    expect(page.dossier()?.statut).toBe('ACCEPTEE');
    expect(page.message()).toBe('Dossier validé.');
    expect(page.enCours()).toBe(false);
  });

  it('refuse de rejeter sans motif et ne contacte pas le serveur', () => {
    demarrer();
    page.form.patchValue({ motif: '   ' });

    page.rejeter();

    http.expectNone({ method: 'POST', url: '/api/gestionnaire/demandes/3/rejeter' });
    expect(page.erreur()).toBe('Le motif du rejet est obligatoire.');
  });

  it('rejette le dossier quand un motif est donné', () => {
    demarrer();
    page.form.patchValue({ motif: 'Pièces manquantes' });

    page.rejeter();

    const requete = http.expectOne({ method: 'POST', url: '/api/gestionnaire/demandes/3/rejeter' });
    expect(requete.request.body.motif).toBe('Pièces manquantes');
    requete.flush(unDossier({ id: 3, statut: 'REFUSEE', motifDecision: 'Pièces manquantes' }));
    expect(page.dossier()?.statut).toBe('REFUSEE');
    expect(page.message()).toBe('Dossier rejeté.');
  });

  it("affiche l'erreur du serveur quand la décision échoue", () => {
    demarrer();

    page.valider();

    http.expectOne('/api/gestionnaire/demandes/3/valider')
      .flush({ message: 'Demande introuvable.' }, { status: 404, statusText: 'Not Found' });
    expect(page.erreur()).toBe('Demande introuvable.');
    expect(page.enCours()).toBe(false);
  });

  it('enregistre la note interne sans changer le statut', () => {
    demarrer();
    page.form.patchValue({ commentaireInterne: 'Appeler le client lundi' });

    page.enregistrerCommentaire();

    const requete = http.expectOne({ method: 'PUT', url: '/api/gestionnaire/demandes/3/commentaire' });
    expect(requete.request.body).toEqual({ commentaireInterne: 'Appeler le client lundi' });
    requete.flush(unDossier({ id: 3, commentaireInterne: 'Appeler le client lundi' }));
    expect(page.dossier()?.statut).toBe('EN_ETUDE');
    expect(page.message()).toBe('Commentaire enregistré.');
  });

  it('exporte la fiche PDF du dossier', () => {
    demarrer();
    const noms: string[] = [];
    URL.createObjectURL = vi.fn(() => 'blob:test') as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn() as unknown as typeof URL.revokeObjectURL;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      noms.push(this.download);
    });

    page.exporterPdf();

    http.expectOne({ method: 'GET', url: '/api/gestionnaire/demandes/3/pdf' })
      .flush(new Blob(['%PDF'], { type: 'application/pdf' }));
    expect(noms).toEqual(['dossier-3.pdf']);
  });
});
