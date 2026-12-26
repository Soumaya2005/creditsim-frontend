import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DemandeDetail } from '../../core/models';
import { unDossier } from '../../testing/donnees';
import { GestionnaireDemandes } from './gestionnaire-demandes';

interface Interne {
  demandes(): DemandeDetail[];
  filtrees(): DemandeDetail[];
  aTraiter(): number;
  acceptees(): number;
  refusees(): number;
  chargement(): boolean;
  erreur(): string;
  classeScore(couleur: string): string;
  changerStatut(v: string): void;
  changerRecherche(v: string): void;
}

const DOSSIERS: DemandeDetail[] = [
  unDossier({ id: 1, statut: 'EN_ETUDE', clientNom: 'Alaoui', clientPrenom: 'Sara', clientCin: 'AB123456' }),
  unDossier({ id: 2, statut: 'SOUMISE', clientNom: 'Benani', clientPrenom: 'Salma', clientCin: 'CD654321' }),
  unDossier({ id: 3, statut: 'ACCEPTEE', clientNom: 'Chraibi', clientPrenom: 'Omar', clientCin: 'EF000111' }),
  unDossier({ id: 4, statut: 'REFUSEE', clientNom: 'Alaoui', clientPrenom: 'Karim', clientCin: 'GH222333', couleur: 'ROUGE' }),
];

describe('GestionnaireDemandes', () => {
  let page: Interne;
  let racine: HTMLElement;

  function demarrer(): HttpTestingController {
    TestBed.configureTestingModule({
      imports: [GestionnaireDemandes],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(GestionnaireDemandes);
    page = fixture.componentInstance as unknown as Interne;
    racine = fixture.nativeElement as HTMLElement;
    http.expectOne('/api/gestionnaire/demandes').flush(DOSSIERS);
    fixture.detectChanges();
    return http;
  }

  it('charge tous les dossiers et compte ceux à traiter', () => {
    demarrer();

    expect(page.chargement()).toBe(false);
    expect(page.demandes()).toHaveLength(4);
    expect(page.aTraiter()).toBe(2);
    expect(page.acceptees()).toBe(1);
    expect(page.refusees()).toBe(1);
  });

  it('filtre par statut', () => {
    demarrer();

    page.changerStatut('ACCEPTEE');
    expect(page.filtrees().map((d) => d.id)).toEqual([3]);

    page.changerStatut('');
    expect(page.filtrees()).toHaveLength(4);
  });

  it('cherche par nom, prénom ou CIN sans tenir compte des majuscules', () => {
    demarrer();

    page.changerRecherche('  ALAOUI ');
    expect(page.filtrees().map((d) => d.id)).toEqual([1, 4]);

    page.changerRecherche('cd654321');
    expect(page.filtrees().map((d) => d.id)).toEqual([2]);

    page.changerRecherche('salma benani');
    expect(page.filtrees().map((d) => d.id)).toEqual([2]);
  });

  it('combine le filtre de statut et la recherche', () => {
    demarrer();

    page.changerRecherche('alaoui');
    page.changerStatut('REFUSEE');

    expect(page.filtrees().map((d) => d.id)).toEqual([4]);
  });

  it('associe une classe de pastille à chaque couleur de score', () => {
    demarrer();

    expect(page.classeScore('VERT')).toBe('score-vert');
    expect(page.classeScore('ORANGE')).toBe('score-orange');
    expect(page.classeScore('ROUGE')).toBe('score-rouge');
  });

  it('affiche les noms des clients dans le tableau', () => {
    demarrer();

    expect(racine.textContent).toContain('Alaoui');
    expect(racine.textContent).toContain('Benani');
  });

  it("affiche l'erreur quand le chargement échoue", () => {
    TestBed.configureTestingModule({
      imports: [GestionnaireDemandes],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(GestionnaireDemandes);
    TestBed.inject(HttpTestingController)
      .expectOne('/api/gestionnaire/demandes')
      .flush({ message: 'Accès refusé.' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();

    const interne = fixture.componentInstance as unknown as Interne;
    expect(interne.erreur()).toBe('Accès refusé.');
    expect(interne.chargement()).toBe(false);
  });
});
