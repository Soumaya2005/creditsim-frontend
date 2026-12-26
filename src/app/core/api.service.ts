import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AdminDemandeRequest,
  CreerUtilisateurRequest,
  DecisionRequest,
  Demande,
  DemandeDetail,
  DemandeRequest,
  NouveauClientRequest,
  Notification,
  ParametreScoring,
  Simulation,
  Utilisateur,
} from './models';

/** Tous les appels à l'API REST du backend (relayés par Nginx ou par le proxy de `ng serve`). */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  // Public
  simuler(montant: number, dureeMois: number): Observable<Simulation> {
    return this.http.post<Simulation>('/api/public/simulation', { montant, dureeMois });
  }

  // Assistant IA (chatbot)
  askAssistant(question: string): Observable<{ answer: string }> {
    return this.http.post<{ answer: string }>('/api/assistant/ask', { question });
  }

  // Client
  mesDemandes(): Observable<Demande[]> {
    return this.http.get<Demande[]>('/api/client/demandes');
  }

  maDemande(id: number): Observable<Demande> {
    return this.http.get<Demande>(`/api/client/demandes/${id}`);
  }

  deposerDemande(demande: DemandeRequest): Observable<Demande> {
    return this.http.post<Demande>('/api/client/demandes', demande);
  }

  modifierProfil(profil: {
    nom: string;
    prenom: string;
    telephone: string;
    adresse: string;
  }): Observable<Utilisateur> {
    return this.http.put<Utilisateur>('/api/client/profil', profil);
  }

  supprimerDemande(id: number): Observable<void> {
    return this.http.delete<void>(`/api/client/demandes/${id}`);
  }

  /** Récapitulatif PDF d'une demande du client connecté. */
  pdfDemandeClient(id: number): Observable<Blob> {
    return this.http.get(`/api/client/demandes/${id}/pdf`, { responseType: 'blob' });
  }

  // Notifications du client (cloche)
  mesNotifications(): Observable<Notification[]> {
    return this.http.get<Notification[]>('/api/client/notifications');
  }

  marquerNotificationLue(id: number): Observable<Notification> {
    return this.http.put<Notification>(`/api/client/notifications/${id}/lue`, {});
  }

  toutMarquerLu(): Observable<void> {
    return this.http.put<void>('/api/client/notifications/lues', {});
  }

  // Gestionnaire
  toutesLesDemandes(): Observable<DemandeDetail[]> {
    return this.http.get<DemandeDetail[]>('/api/gestionnaire/demandes');
  }

  dossier(id: number): Observable<DemandeDetail> {
    return this.http.get<DemandeDetail>(`/api/gestionnaire/demandes/${id}`);
  }

  valider(id: number, decision: DecisionRequest): Observable<DemandeDetail> {
    return this.http.post<DemandeDetail>(`/api/gestionnaire/demandes/${id}/valider`, decision);
  }

  rejeter(id: number, decision: DecisionRequest): Observable<DemandeDetail> {
    return this.http.post<DemandeDetail>(`/api/gestionnaire/demandes/${id}/rejeter`, decision);
  }

  commenter(id: number, commentaireInterne: string): Observable<DemandeDetail> {
    return this.http.put<DemandeDetail>(`/api/gestionnaire/demandes/${id}/commentaire`, {
      commentaireInterne,
    });
  }

  pdfDossier(id: number): Observable<Blob> {
    return this.http.get(`/api/gestionnaire/demandes/${id}/pdf`, { responseType: 'blob' });
  }

  // Administrateur
  utilisateurs(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>('/api/admin/utilisateurs');
  }

  creerUtilisateur(demande: CreerUtilisateurRequest): Observable<Utilisateur> {
    return this.http.post<Utilisateur>('/api/admin/utilisateurs', demande);
  }

  supprimerUtilisateur(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/utilisateurs/${id}`);
  }

  parametres(): Observable<ParametreScoring[]> {
    return this.http.get<ParametreScoring[]>('/api/admin/parametres');
  }

  modifierParametre(nom: string, valeur: string): Observable<ParametreScoring> {
    return this.http.put<ParametreScoring>(`/api/admin/parametres/${nom}`, { valeur });
  }

  // === Admin - demandes ===

  toutesLesDemandesAdmin(): Observable<DemandeDetail[]> {
    return this.http.get<DemandeDetail[]>('/api/admin/demandes');
  }

  creerDemandeAdmin(demande: AdminDemandeRequest): Observable<DemandeDetail> {
    return this.http.post<DemandeDetail>('/api/admin/demandes', demande);
  }

  modifierDemandeAdmin(id: number, demande: DemandeRequest): Observable<DemandeDetail> {
    return this.http.put<DemandeDetail>(`/api/admin/demandes/${id}`, demande);
  }

  supprimerDemandeAdmin(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/demandes/${id}`);
  }

  // === Admin - clients ===

  tousLesClients(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>('/api/admin/clients');
  }

  creerClient(client: NouveauClientRequest): Observable<Utilisateur> {
    return this.http.post<Utilisateur>('/api/admin/clients', client);
  }

  modifierClient(
    id: number,
    profil: {
      nom: string;
      prenom: string;
      telephone: string;
      adresse: string;
    },
  ): Observable<Utilisateur> {
    return this.http.put<Utilisateur>(`/api/admin/clients/${id}`, profil);
  }

  supprimerClient(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/clients/${id}`);
  }
}
