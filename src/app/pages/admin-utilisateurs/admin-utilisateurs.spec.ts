import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Utilisateur } from '../../core/models';
import { unClient, unDossier } from '../../testing/donnees';
import { AdminUtilisateurs } from './admin-utilisateurs';

const ADMIN: Utilisateur = {
  id: 1, nom: 'Système', prenom: 'Administrateur', email: 'admin@creditsim.com', role: 'ADMIN',
};
const GESTIONNAIRE: Utilisateur = {
  id: 2, nom: 'Bancaire', prenom: 'Gestionnaire', email: 'gestionnaire@creditsim.com', role: 'GESTIONNAIRE',
};

/** Les membres protégés du composant, atteints par un cast : on teste sa logique sans passer par le HTML. */
interface Interne {
  clientsFiltres(): Utilisateur[];
  equipe(): Utilisateur[];
  demandesDuClient(): unknown[];
  onglet(): string;
  recherche(): string;
  fenetre(): string | null;
  clientSelectionne(): Utilisateur | null;
  message(): string;
  erreur(): string;
  formNouveauClient: { patchValue(v: object): void; invalid: boolean; getRawValue(): Record<string, string> };
  formClient: { patchValue(v: object): void; getRawValue(): Record<string, string> };
  form: { patchValue(v: object): void };
  changerRecherche(v: string): void;
  changerOnglet(o: string): void;
  ouvrir(f: string | null, c?: Utilisateur | null): void;
  fermer(): void;
  creerClient(): void;
  modifierClient(): void;
  supprimerClient(c: Utilisateur): void;
  creer(): void;
  supprimer(u: Utilisateur): void;
  nombreDemandes(id: number): number;
  estMoi(u: Utilisateur): boolean;
}

describe('AdminUtilisateurs', () => {
  let http: HttpTestingController;
  let page: Interne;

  /** Crée la page et répond aux trois appels de chargement (comptes, clients, demandes). */
  function demarrer(): void {
    localStorage.setItem(
      'creditsim_session',
      JSON.stringify({ token: 'jeton', expireLe: Date.now() + 60_000, utilisateur: ADMIN }),
    );
    TestBed.configureTestingModule({
      imports: [AdminUtilisateurs],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AdminUtilisateurs);
    page = fixture.componentInstance as unknown as Interne;
    http.expectOne('/api/admin/utilisateurs').flush([ADMIN, GESTIONNAIRE, unClient()]);
    http.expectOne('/api/admin/clients').flush([
      unClient(),
      unClient({ id: 11, nom: 'Benani', prenom: 'Salma', email: 'salma@test.ma', cin: 'CD654321' }),
    ]);
    http.expectOne('/api/admin/demandes').flush([unDossier({ id: 1, clientId: 10 }), unDossier({ id: 2, clientId: 10 })]);
    fixture.detectChanges();
  }

  /** Après une modification, la page recharge les trois listes. */
  function repondreAuRechargement(): void {
    http.expectOne('/api/admin/clients').flush([unClient()]);
    http.expectOne('/api/admin/utilisateurs').flush([ADMIN, GESTIONNAIRE]);
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('charge les clients et sépare les clients de l’équipe', () => {
    demarrer();

    expect(page.clientsFiltres()).toHaveLength(2);
    expect(page.equipe().map((u) => u.role)).toEqual(['ADMIN', 'GESTIONNAIRE']);
    expect(page.nombreDemandes(10)).toBe(2);
    expect(page.nombreDemandes(11)).toBe(0);
  });

  it('filtre les clients par nom, e-mail ou CIN', () => {
    demarrer();

    page.changerRecherche('benani');
    expect(page.clientsFiltres().map((c) => c.id)).toEqual([11]);

    page.changerRecherche('ab123456');
    expect(page.clientsFiltres().map((c) => c.id)).toEqual([10]);

    page.changerRecherche('inconnu');
    expect(page.clientsFiltres()).toHaveLength(0);
  });

  it("vide la recherche quand on change d'onglet", () => {
    demarrer();
    page.changerRecherche('sara');

    page.changerOnglet('equipe');

    expect(page.onglet()).toBe('equipe');
    expect(page.recherche()).toBe('');
  });

  it("reconnaît le compte de l'administrateur connecté", () => {
    demarrer();

    expect(page.estMoi(ADMIN)).toBe(true);
    expect(page.estMoi(GESTIONNAIRE)).toBe(false);
  });

  it("la fenêtre « Voir » montre les demandes du client choisi", () => {
    demarrer();

    page.ouvrir('voirClient', unClient());

    expect(page.fenetre()).toBe('voirClient');
    expect(page.demandesDuClient()).toHaveLength(2);
    page.fermer();
    expect(page.fenetre()).toBeNull();
    expect(page.demandesDuClient()).toHaveLength(0);
  });

  it('la fenêtre « Modifier » préremplit le formulaire avec le client', () => {
    demarrer();

    page.ouvrir('modifierClient', unClient({ telephone: '0611111111', adresse: undefined }));

    expect(page.formClient.getRawValue()).toEqual({
      nom: 'Alaoui', prenom: 'Sara', telephone: '0611111111', adresse: '',
    });
  });

  it("n'envoie rien quand le formulaire d'ajout d'un client est incomplet", () => {
    demarrer();

    page.creerClient();

    http.expectNone('/api/admin/clients');
    expect(page.formNouveauClient.invalid).toBe(true);
  });

  it("ajoute un client sans mot de passe : le champ n'est pas envoyé", () => {
    demarrer();
    page.ouvrir('ajoutClient');
    page.formNouveauClient.patchValue({
      nom: 'Benani', prenom: 'Salma', email: 'neuf@test.ma', motDePasse: '', cin: 'EF111111',
      telephone: '0600000000', adresse: 'Rabat', dateNaissance: '1992-03-04',
    });

    page.creerClient();

    const requete = http.expectOne({ method: 'POST', url: '/api/admin/clients' });
    expect(requete.request.body.motDePasse).toBeUndefined();
    expect(requete.request.body.cin).toBe('EF111111');
    requete.flush(unClient({ id: 12, nom: 'Benani', prenom: 'Salma' }));
    repondreAuRechargement();
    expect(page.message()).toBe('Client créé : Salma Benani');
    expect(page.fenetre()).toBeNull();
  });

  it("affiche l'erreur du serveur quand l'e-mail est déjà pris", () => {
    demarrer();
    page.formNouveauClient.patchValue({
      nom: 'Benani', prenom: 'Salma', email: 'sara@creditsim.com', cin: 'EF111111',
      telephone: '0600000000', dateNaissance: '1992-03-04',
    });

    page.creerClient();

    http.expectOne('/api/admin/clients')
      .flush({ message: 'Cet email est déjà utilisé.' }, { status: 409, statusText: 'Conflict' });
    expect(page.erreur()).toBe('Cet email est déjà utilisé.');
  });

  it('modifie un client avec les nouvelles valeurs du formulaire', () => {
    demarrer();
    page.ouvrir('modifierClient', unClient());
    page.formClient.patchValue({ telephone: '0699999999' });

    page.modifierClient();

    const requete = http.expectOne({ method: 'PUT', url: '/api/admin/clients/10' });
    expect(requete.request.body).toEqual({
      nom: 'Alaoui', prenom: 'Sara', telephone: '0699999999', adresse: 'Casablanca',
    });
    requete.flush(unClient());
    repondreAuRechargement();
    http.expectOne('/api/admin/demandes').flush([]);
    expect(page.message()).toBe('Client modifié avec succès.');
  });

  it('ne supprime rien si on annule la confirmation', () => {
    demarrer();
    vi.spyOn(globalThis, 'confirm').mockReturnValue(false);

    page.supprimerClient(unClient());

    http.expectNone({ method: 'DELETE', url: '/api/admin/clients/10' });
  });

  it('prévient que les demandes du client seront supprimées avec lui', () => {
    demarrer();
    const confirmation = vi.spyOn(globalThis, 'confirm').mockReturnValue(true);

    page.supprimerClient(unClient());

    expect(String(confirmation.mock.calls[0][0])).toContain('Ses 2 demande(s)');
    const requete = http.expectOne({ method: 'DELETE', url: '/api/admin/clients/10' });
    requete.flush(null);
    repondreAuRechargement();
    http.expectOne('/api/admin/demandes').flush([]);
    expect(page.message()).toBe('Client supprimé.');
  });

  it("crée un compte gestionnaire puis recharge la liste de l'équipe", () => {
    demarrer();
    page.form.patchValue({
      nom: 'Idrissi', prenom: 'Anas', email: 'anas@creditsim.com', motDePasse: 'secret123', role: 'GESTIONNAIRE',
    });

    page.creer();

    const requete = http.expectOne({ method: 'POST', url: '/api/admin/utilisateurs' });
    expect(requete.request.body.role).toBe('GESTIONNAIRE');
    requete.flush({ ...GESTIONNAIRE, id: 3, email: 'anas@creditsim.com' });
    http.expectOne('/api/admin/utilisateurs').flush([ADMIN, GESTIONNAIRE]);
    expect(page.message()).toBe('Compte créé : anas@creditsim.com');
  });

  it("n'envoie pas la création d'un compte tant que le mot de passe est trop court", () => {
    demarrer();
    page.form.patchValue({ nom: 'Idrissi', prenom: 'Anas', email: 'anas@creditsim.com', motDePasse: '123' });

    page.creer();

    http.expectNone({ method: 'POST', url: '/api/admin/utilisateurs' });
  });

  it('supprime un compte après confirmation', () => {
    demarrer();
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);

    page.supprimer(GESTIONNAIRE);

    http.expectOne({ method: 'DELETE', url: '/api/admin/utilisateurs/2' }).flush(null);
    http.expectOne('/api/admin/utilisateurs').flush([ADMIN]);
    expect(page.message()).toBe('Compte supprimé.');
  });
});
