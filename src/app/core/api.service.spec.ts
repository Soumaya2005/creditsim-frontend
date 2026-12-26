import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiService } from './api.service';
import { DemandeRequest, NouveauClientRequest } from './models';

const DEMANDE: DemandeRequest = {
  montant: 50000,
  dureeMois: 60,
  revenusMensuels: 15000,
  chargesMensuelles: 0,
  situationPro: 'CDI',
};

const NOUVEAU_CLIENT: NouveauClientRequest = {
  nom: 'Benani',
  prenom: 'Salma',
  email: 'salma@test.ma',
  cin: 'AD100001',
  telephone: '0600000000',
  adresse: 'Rabat',
  dateNaissance: '1992-03-04',
};

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it("appelle les routes de l'espace client", () => {
    api.mesDemandes().subscribe();
    http.expectOne({ method: 'GET', url: '/api/client/demandes' }).flush([]);

    api.maDemande(7).subscribe();
    http.expectOne({ method: 'GET', url: '/api/client/demandes/7' }).flush({});

    api.deposerDemande(DEMANDE).subscribe();
    const depot = http.expectOne({ method: 'POST', url: '/api/client/demandes' });
    expect(depot.request.body).toEqual(DEMANDE);
    depot.flush({});

    api.supprimerDemande(7).subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/client/demandes/7' }).flush(null);

    const profil = { nom: 'A', prenom: 'B', telephone: '06', adresse: 'C' };
    api.modifierProfil(profil).subscribe();
    const modification = http.expectOne({ method: 'PUT', url: '/api/client/profil' });
    expect(modification.request.body).toEqual(profil);
    modification.flush({});
  });

  it('demande le PDF du client sous forme de fichier (blob)', () => {
    let recu: Blob | undefined;
    api.pdfDemandeClient(7).subscribe((b) => (recu = b));

    const requete = http.expectOne({ method: 'GET', url: '/api/client/demandes/7/pdf' });
    expect(requete.request.responseType).toBe('blob');
    requete.flush(new Blob(['%PDF'], { type: 'application/pdf' }));

    expect(recu).toBeInstanceOf(Blob);
  });

  it("appelle les routes de l'espace gestionnaire", () => {
    api.toutesLesDemandes().subscribe();
    http.expectOne({ method: 'GET', url: '/api/gestionnaire/demandes' }).flush([]);

    api.dossier(3).subscribe();
    http.expectOne({ method: 'GET', url: '/api/gestionnaire/demandes/3' }).flush({});

    const decision = { motif: 'Dossier complet', commentaireInterne: 'RAS' };
    api.valider(3, decision).subscribe();
    const validation = http.expectOne({ method: 'POST', url: '/api/gestionnaire/demandes/3/valider' });
    expect(validation.request.body).toEqual(decision);
    validation.flush({});

    api.rejeter(3, decision).subscribe();
    http.expectOne({ method: 'POST', url: '/api/gestionnaire/demandes/3/rejeter' }).flush({});

    api.commenter(3, 'Appeler le client').subscribe();
    const commentaire = http.expectOne({ method: 'PUT', url: '/api/gestionnaire/demandes/3/commentaire' });
    expect(commentaire.request.body).toEqual({ commentaireInterne: 'Appeler le client' });
    commentaire.flush({});

    api.pdfDossier(3).subscribe();
    const pdf = http.expectOne({ method: 'GET', url: '/api/gestionnaire/demandes/3/pdf' });
    expect(pdf.request.responseType).toBe('blob');
    pdf.flush(new Blob(['%PDF']));
  });

  it("appelle les routes d'administration des clients", () => {
    api.tousLesClients().subscribe();
    http.expectOne({ method: 'GET', url: '/api/admin/clients' }).flush([]);

    api.creerClient(NOUVEAU_CLIENT).subscribe();
    const creation = http.expectOne({ method: 'POST', url: '/api/admin/clients' });
    expect(creation.request.body).toEqual(NOUVEAU_CLIENT);
    creation.flush({});

    const profil = { nom: 'Modifie', prenom: 'Client', telephone: '0655555555', adresse: 'Tanger' };
    api.modifierClient(4, profil).subscribe();
    const modification = http.expectOne({ method: 'PUT', url: '/api/admin/clients/4' });
    expect(modification.request.body).toEqual(profil);
    modification.flush({});

    api.supprimerClient(4).subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/admin/clients/4' }).flush(null);
  });

  it("appelle les routes d'administration des demandes", () => {
    api.toutesLesDemandesAdmin().subscribe();
    http.expectOne({ method: 'GET', url: '/api/admin/demandes' }).flush([]);

    api.creerDemandeAdmin({ clientId: 4, demande: DEMANDE }).subscribe();
    const pourExistant = http.expectOne({ method: 'POST', url: '/api/admin/demandes' });
    expect(pourExistant.request.body).toEqual({ clientId: 4, demande: DEMANDE });
    pourExistant.flush({});

    api.creerDemandeAdmin({ nouveauClient: NOUVEAU_CLIENT, demande: DEMANDE }).subscribe();
    const pourNouveau = http.expectOne({ method: 'POST', url: '/api/admin/demandes' });
    expect(pourNouveau.request.body.nouveauClient.cin).toBe('AD100001');
    pourNouveau.flush({});

    api.modifierDemandeAdmin(9, DEMANDE).subscribe();
    http.expectOne({ method: 'PUT', url: '/api/admin/demandes/9' }).flush({});

    api.supprimerDemandeAdmin(9).subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/admin/demandes/9' }).flush(null);
  });

  it("appelle les routes des comptes et des paramètres d'administration", () => {
    api.utilisateurs().subscribe();
    http.expectOne({ method: 'GET', url: '/api/admin/utilisateurs' }).flush([]);

    const compte = { nom: 'Idrissi', prenom: 'Anas', email: 'anas@creditsim.com', motDePasse: 'secret123', role: 'GESTIONNAIRE' as const };
    api.creerUtilisateur(compte).subscribe();
    const creation = http.expectOne({ method: 'POST', url: '/api/admin/utilisateurs' });
    expect(creation.request.body).toEqual(compte);
    creation.flush({});

    api.supprimerUtilisateur(2).subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/admin/utilisateurs/2' }).flush(null);

    api.parametres().subscribe();
    http.expectOne({ method: 'GET', url: '/api/admin/parametres' }).flush([]);

    api.modifierParametre('taux_base', '7.5').subscribe();
    const parametre = http.expectOne({ method: 'PUT', url: '/api/admin/parametres/taux_base' });
    expect(parametre.request.body).toEqual({ valeur: '7.5' });
    parametre.flush({});
  });

  it("appelle l'assistant IA", () => {
    let reponse = '';
    api.askAssistant("Qu'est-ce que le taux d'endettement ?").subscribe((r) => (reponse = r.answer));

    const requete = http.expectOne({ method: 'POST', url: '/api/assistant/ask' });
    expect(requete.request.body).toEqual({ question: "Qu'est-ce que le taux d'endettement ?" });
    requete.flush({ answer: 'Le rapport entre vos charges et vos revenus.' });

    expect(reponse).toContain('rapport');
  });
});
