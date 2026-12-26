import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Utilisateur } from '../../core/models';
import { unClient } from '../../testing/donnees';
import { ClientProfil } from './client-profil';

interface Interne {
  form: { getRawValue(): Record<string, string>; patchValue(v: object): void; invalid: boolean };
  message(): string;
  erreur(): string;
  sauvegarder(): void;
}

function demarrer(utilisateur: Utilisateur | null): { page: Interne; http: HttpTestingController } {
  localStorage.clear();
  if (utilisateur) {
    localStorage.setItem(
      'creditsim_session',
      JSON.stringify({ token: 'jeton', expireLe: Date.now() + 60_000, utilisateur }),
    );
  }
  TestBed.configureTestingModule({
    imports: [ClientProfil],
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(ClientProfil);
  fixture.detectChanges();
  return {
    page: fixture.componentInstance as unknown as Interne,
    http: TestBed.inject(HttpTestingController),
  };
}

describe('ClientProfil', () => {
  it('préremplit le formulaire avec le client connecté', () => {
    const { page } = demarrer(unClient({ telephone: '0612345678', adresse: 'Casablanca' }));

    expect(page.form.getRawValue()).toEqual({
      nom: 'Alaoui', prenom: 'Sara', telephone: '0612345678', adresse: 'Casablanca',
    });
  });

  it('reste vide sans utilisateur connecté', () => {
    const { page } = demarrer(null);

    expect(page.form.getRawValue()['nom']).toBe('');
    expect(page.form.invalid).toBe(true);
  });

  it("n'envoie rien quand le nom est vide", () => {
    const { page, http } = demarrer(unClient());
    page.form.patchValue({ nom: '' });

    page.sauvegarder();

    http.expectNone('/api/client/profil');
  });

  it('enregistre les modifications et confirme', () => {
    const { page, http } = demarrer(unClient());
    page.form.patchValue({ telephone: '0699887766' });

    page.sauvegarder();

    const requete = http.expectOne({ method: 'PUT', url: '/api/client/profil' });
    expect(requete.request.body['telephone']).toBe('0699887766');
    requete.flush(unClient({ telephone: '0699887766' }));
    expect(page.message()).toBe('Profil mis à jour avec succès.');
    expect(page.erreur()).toBe('');
  });

  it("affiche une erreur quand l'enregistrement échoue", () => {
    const { page, http } = demarrer(unClient());

    page.sauvegarder();

    http.expectOne('/api/client/profil').flush('erreur', { status: 500, statusText: 'Server Error' });
    expect(page.erreur()).toBe('Erreur lors de la mise à jour.');
    expect(page.message()).toBe('');
  });
});
