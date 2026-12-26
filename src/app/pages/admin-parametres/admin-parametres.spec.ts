import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ParametreScoring } from '../../core/models';
import { AdminParametres } from './admin-parametres';

interface Interne {
  parametres(): ParametreScoring[];
  valeurs(): Record<string, string>;
  erreur(): string;
  message(): string;
  libelle(nom: string): string;
  unite(nom: string): string;
  modifier(nom: string, valeur: string): void;
  enregistrer(nom: string): void;
}

const PARAMETRES: ParametreScoring[] = [
  { nomParametre: 'seuil_endettement_max', valeur: '40' },
  { nomParametre: 'taux_base', valeur: '7.0' },
  { nomParametre: 'age_min', valeur: '21' },
];

describe('AdminParametres', () => {
  let http: HttpTestingController;
  let page: Interne;

  function demarrer(): void {
    TestBed.configureTestingModule({
      imports: [AdminParametres],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AdminParametres);
    page = fixture.componentInstance as unknown as Interne;
    http.expectOne('/api/admin/parametres').flush(PARAMETRES);
    fixture.detectChanges();
  }

  it('charge les paramètres et prépare leurs valeurs', () => {
    demarrer();

    expect(page.parametres()).toHaveLength(3);
    expect(page.valeurs()).toEqual({ seuil_endettement_max: '40', taux_base: '7.0', age_min: '21' });
  });

  it('donne un libellé et une unité lisibles à chaque paramètre', () => {
    demarrer();

    expect(page.libelle('seuil_endettement_max')).toBe("Taux d'endettement maximal");
    expect(page.unite('seuil_endettement_max')).toBe('%');
    expect(page.unite('taux_base')).toBe('% par an');
    expect(page.libelle('parametre_inconnu')).toBe('parametre_inconnu');
    expect(page.unite('parametre_inconnu')).toBe('');
  });

  it("modifier met à jour la valeur saisie sans appeler le serveur", () => {
    demarrer();

    page.modifier('taux_base', '7,5');

    expect(page.valeurs()['taux_base']).toBe('7,5');
    http.expectNone({ method: 'PUT', url: '/api/admin/parametres/taux_base' });
  });

  it('enregistre la valeur saisie et confirme', () => {
    demarrer();
    page.modifier('taux_base', '7,5');

    page.enregistrer('taux_base');

    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/parametres/taux_base' });
    expect(requete.request.body).toEqual({ valeur: '7,5' });
    requete.flush({ nomParametre: 'taux_base', valeur: '7.5' });
    expect(page.valeurs()['taux_base']).toBe('7.5');
    expect(page.message()).toContain("Taux d'intérêt de base");
    expect(page.erreur()).toBe('');
  });

  it("affiche l'erreur du serveur quand la valeur est refusée", () => {
    demarrer();
    page.modifier('seuil_endettement_max', '150');

    page.enregistrer('seuil_endettement_max');

    http.expectOne('/api/admin/parametres/seuil_endettement_max').flush(
      { message: "Le seuil d'endettement doit être compris entre 0 et 100 %." },
      { status: 400, statusText: 'Bad Request' },
    );
    expect(page.erreur()).toContain('entre 0 et 100');
    expect(page.message()).toBe('');
  });
});
