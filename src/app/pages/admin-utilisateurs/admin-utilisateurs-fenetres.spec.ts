import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Utilisateur } from '../../core/models';
import { unClient, unDossier } from '../../testing/donnees';
import { AdminUtilisateurs } from './admin-utilisateurs';

interface Interne {
  ouvrir(f: string | null, c?: Utilisateur | null): void;
  fermer(): void;
  changerOnglet(o: string): void;
}

const ADMIN: Utilisateur = { id: 1, nom: 'Système', prenom: 'Administrateur', email: 'admin@creditsim.com', role: 'ADMIN' };
const GESTIONNAIRE: Utilisateur = {
  id: 2, nom: 'Bancaire', prenom: 'Gestionnaire', email: 'gestionnaire@creditsim.com', role: 'GESTIONNAIRE',
};

/** Affichage des quatre fenêtres de la gestion des utilisateurs et des deux onglets. */
describe('AdminUtilisateurs : affichage', () => {
  let fixture: ComponentFixture<AdminUtilisateurs>;
  let page: Interne;
  let html: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(
      'creditsim_session',
      JSON.stringify({ token: 'jeton', expireLe: Date.now() + 60_000, utilisateur: ADMIN }),
    );
    TestBed.configureTestingModule({
      imports: [AdminUtilisateurs],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminUtilisateurs);
    page = fixture.componentInstance as unknown as Interne;
    html = fixture.nativeElement as HTMLElement;
    http.expectOne('/api/admin/utilisateurs').flush([ADMIN, GESTIONNAIRE, unClient()]);
    http.expectOne('/api/admin/clients').flush([unClient()]);
    http.expectOne('/api/admin/demandes').flush([unDossier({ id: 1, clientId: 10 })]);
    fixture.detectChanges();
  });

  it("l'onglet « Clients » liste les clients avec leur nombre de demandes", () => {
    expect(html.querySelector('tbody')?.textContent).toContain('Alaoui');
    expect(html.querySelector('tbody')?.textContent).toContain('AB123456');
    expect(html.textContent).toContain('+ Ajouter un client');
  });

  it("l'onglet équipe liste gestionnaires et administrateurs et propose d'ajouter un compte", () => {
    page.changerOnglet('equipe');
    fixture.detectChanges();

    expect(html.querySelector('tbody')?.textContent).toContain('gestionnaire@creditsim.com');
    expect(html.textContent).toContain('+ Ajouter un compte');
    expect(html.textContent).not.toContain('+ Ajouter un client');
  });

  it("le bouton de suppression de l'administrateur connecté est désactivé", () => {
    page.changerOnglet('equipe');
    fixture.detectChanges();

    const lignes = Array.from(html.querySelectorAll('tbody tr'));
    const ligneAdmin = lignes.find((l) => l.textContent?.includes('admin@creditsim.com')) as HTMLElement;
    const ligneGestionnaire = lignes.find((l) => l.textContent?.includes('gestionnaire@creditsim.com')) as HTMLElement;
    expect((ligneAdmin.querySelector('button.btn-outline-danger') as HTMLButtonElement).disabled).toBe(true);
    expect((ligneGestionnaire.querySelector('button.btn-outline-danger') as HTMLButtonElement).disabled).toBe(false);
  });

  it("la fenêtre « Ajouter un client » contient tous les champs", () => {
    page.ouvrir('ajoutClient');
    fixture.detectChanges();

    for (const id of ['nc-nom', 'nc-prenom', 'nc-cin', 'nc-naissance', 'nc-tel', 'nc-adresse', 'nc-email', 'nc-mdp']) {
      expect(html.querySelector('#' + id), id).not.toBeNull();
    }
  });

  it("la fenêtre « Ajouter un compte » propose le choix du rôle", () => {
    page.ouvrir('ajoutCompte');
    fixture.detectChanges();

    expect(html.querySelector('#u-role')).not.toBeNull();
    expect(html.querySelector('#u-email')).not.toBeNull();
  });

  it("la fenêtre « Modifier » est préremplie avec le client", () => {
    page.ouvrir('modifierClient', unClient());
    fixture.detectChanges();

    expect(html.textContent).toContain('Modifier Sara Alaoui');
    expect((html.querySelector('#mc-nom') as HTMLInputElement).value).toBe('Alaoui');
  });

  it("la fenêtre « Voir » affiche le client et ses demandes", () => {
    page.ouvrir('voirClient', unClient());
    fixture.detectChanges();

    const fenetre = html.querySelector('.modal') as HTMLElement;
    expect(fenetre.textContent).toContain('Sara Alaoui');
    expect(fenetre.textContent).toContain('Supprimer ce client');
  });

  it('fermer retire la fenêtre', () => {
    page.ouvrir('ajoutClient');
    fixture.detectChanges();
    page.fermer();
    fixture.detectChanges();

    expect(html.querySelector('.modal')).toBeNull();
  });
});
