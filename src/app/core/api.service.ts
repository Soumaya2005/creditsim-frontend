import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CreerUtilisateurRequest,
  DecisionRequest,
  Demande,
  DemandeDetail,
  DemandeRequest,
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
    return this.http.put<DemandeDetail>(`/api/gestionnaire/demandes/${id}/commentaire`, { commentaireInterne });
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
}
