import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DemandeDetail, Utilisateur } from '../../core/models';
import { unClient, unDossier } from '../../testing/donnees';
import { AdminDemandes } from './admin-demandes';

interface Formulaire {
  patchValue(v: object): void;
  invalid: boolean;
  getRawValue(): Record<string, unknown>;
}

/** Les membres protégés du composant, atteints par un cast. */
interface Interne {
  demandes(): DemandeDetail[];
  filtrees(): DemandeDetail[];
  acceptees(): number;
  enEtude(): number;
  refusees(): number;
  ajoutOuvert(): boolean;
  detail(): DemandeDetail | null;
  modeClient(): string;
  message(): string;
  erreur(): string;
  formExistant: Formulaire;
  formNouveau: Formulaire;
  formDemande: Formulaire;
  changerRecherche(v: string): void;
  changerStatut(v: string): void;
  changerMode(m: string): void;
  ouvrirAjout(): void;
  fermerAjout(): void;
  voir(d: DemandeDetail): void;
  fermerDetail(): void;
  creerDemande(): void;
  supprimer(id: number): void;
}

const DOSSIERS: DemandeDetail[] = [
  unDossier({ id: 1, statut: 'ACCEPTEE', clientNom: 'Alaoui', clientPrenom: 'Sara' }),
  unDossier({ id: 2, statut: 'EN_ETUDE', clientNom: 'Benani', clientPrenom: 'Salma', clientCin: 'CD654321' }),
  unDossier({ id: 3, statut: 'SOUMISE', clientNom: 'Chraibi', clientPrenom: 'Omar', clientCin: 'EF000111' }),
  unDossier({ id: 4, statut: 'REFUSEE', clientNom: 'Alaoui', clientPrenom: 'Karim', clientCin: 'GH222333' }),
];

const PRET = { montant: 50000, dureeMois: 60, revenusMensuels: 15000, chargesMensuelles: 0, situationPro: 'CDI' };

describe('AdminDemandes', () => {
  let http: HttpTestingController;
  let page: Interne;

  function demarrer(clients: Utilisateur[] = [unClient()]): void {
    TestBed.configureTestingModule({
      imports: [AdminDemandes],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AdminDemandes);
    page = fixture.componentInstance as unknown as Interne;
    http.expectOne('/api/admin/demandes').flush(DOSSIERS);
    http.expectOne('/api/admin/clients').flush(clients);
    fixture.detectChanges();
  }

  function remplirNouveauClient(): void {
    page.formNouveau.patchValue({
      nom: 'Benani', prenom: 'Salma', cin: 'AD100001', dateNaissance: '1992-03-04',
      telephone: '0600000000', adresse: 'Rabat', email: 'salma@test.ma', motDePasse: '',
    });
  }

  function remplirPret(): void {
    page.formDemande.patchValue(PRET);
  }

  afterEach(() => vi.restoreAllMocks());

  it("charge les demandes et calcule les chiffres du tableau de bord", () => {
    demarrer();

    expect(page.demandes()).toHaveLength(4);
    expect(page.acceptees()).toBe(1);
    expect(page.enEtude()).toBe(2);
    expect(page.refusees()).toBe(1);
  });

  it('filtre par statut et par nom ou CIN du client', () => {
    demarrer();

    page.changerStatut('REFUSEE');
    expect(page.filtrees().map((d) => d.id)).toEqual([4]);

    page.changerStatut('');
    page.changerRecherche('alaoui');
    expect(page.filtrees().map((d) => d.id)).toEqual([1, 4]);

    page.changerStatut('ACCEPTEE');
    expect(page.filtrees().map((d) => d.id)).toEqual([1]);

    page.changerStatut('');
    page.changerRecherche('ef000111');
    expect(page.filtrees().map((d) => d.id)).toEqual([3]);
  });

  it('ouvre et ferme le détail et le formulaire d’ajout', () => {
    demarrer();

    page.voir(DOSSIERS[1]);
    expect(page.detail()?.id).toBe(2);
    page.fermerDetail();
    expect(page.detail()).toBeNull();

    page.ouvrirAjout();
    expect(page.ajoutOuvert()).toBe(true);
    page.fermerAjout();
    expect(page.ajoutOuvert()).toBe(false);
  });

  it("par défaut l'ajout se fait pour un nouveau client", () => {
    demarrer();

    expect(page.modeClient()).toBe('nouveau');
    page.changerMode('existant');
    expect(page.modeClient()).toBe('existant');
  });

  it("n'envoie rien tant que le formulaire est incomplet", () => {
    demarrer();

    page.creerDemande();
    http.expectNone({ method: 'POST', url: '/api/admin/demandes' });

    remplirNouveauClient();
    page.creerDemande(); // le prêt n'est pas encore rempli
    http.expectNone({ method: 'POST', url: '/api/admin/demandes' });
    expect(page.formDemande.invalid).toBe(true);
  });

  it('crée une demande pour un nouveau client avec toutes ses informations', () => {
    demarrer();
    page.ouvrirAjout();
    remplirNouveauClient();
    remplirPret();

    page.creerDemande();

    const requete = http.expectOne({ method: 'POST', url: '/api/admin/demandes' });
    expect(requete.request.body.clientId).toBeUndefined();
    expect(requete.request.body.nouveauClient).toMatchObject({
      nom: 'Benani', prenom: 'Salma', cin: 'AD100001', email: 'salma@test.ma', dateNaissance: '1992-03-04',
    });
    // Sans mot de passe saisi, le champ n'est pas envoyé.
    expect(requete.request.body.nouveauClient.motDePasse).toBeUndefined();
    expect(requete.request.body.demande).toEqual(PRET);
    requete.flush(unDossier({ id: 5 }));
    http.expectOne('/api/admin/demandes').flush([...DOSSIERS, unDossier({ id: 5 })]);
    http.expectOne('/api/admin/clients').flush([unClient()]);
    expect(page.message()).toBe('Demande créée avec succès.');
    expect(page.ajoutOuvert()).toBe(false);
    expect(page.demandes()).toHaveLength(5);
  });

  it('crée une demande pour un client existant', () => {
    demarrer();
    page.changerMode('existant');
    page.formExistant.patchValue({ clientId: 10 });
    remplirPret();

    page.creerDemande();

    const requete = http.expectOne({ method: 'POST', url: '/api/admin/demandes' });
    expect(requete.request.body.clientId).toBe(10);
    expect(requete.request.body.nouveauClient).toBeUndefined();
    requete.flush(unDossier({ id: 6 }));
    http.expectOne('/api/admin/demandes').flush(DOSSIERS);
    http.expectOne('/api/admin/clients').flush([unClient()]);
  });

  it("refuse d'ajouter pour un client existant sans en choisir un", () => {
    demarrer();
    page.changerMode('existant');
    remplirPret();

    page.creerDemande();

    http.expectNone({ method: 'POST', url: '/api/admin/demandes' });
  });

  it("affiche l'erreur du serveur quand le CIN existe déjà", () => {
    demarrer();
    remplirNouveauClient();
    remplirPret();

    page.creerDemande();

    http.expectOne('/api/admin/demandes')
      .flush({ message: 'Ce CIN est déjà enregistré.' }, { status: 409, statusText: 'Conflict' });
    expect(page.erreur()).toBe('Ce CIN est déjà enregistré.');
    expect(page.message()).toBe('');
  });

  it('supprime une demande après confirmation puis recharge la liste', () => {
    demarrer();
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    page.voir(DOSSIERS[0]);

    page.supprimer(1);

    http.expectOne({ method: 'DELETE', url: '/api/admin/demandes/1' }).flush(null);
    http.expectOne('/api/admin/demandes').flush(DOSSIERS.slice(1));
    expect(page.detail()).toBeNull();
    expect(page.message()).toBe('Demande supprimée.');
    expect(page.demandes()).toHaveLength(3);
  });

  it("ne supprime rien si on annule la confirmation", () => {
    demarrer();
    vi.spyOn(globalThis, 'confirm').mockReturnValue(false);

    page.supprimer(1);

    http.expectNone({ method: 'DELETE', url: '/api/admin/demandes/1' });
  });
});
