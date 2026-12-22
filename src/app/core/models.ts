export type Role = 'CLIENT' | 'GESTIONNAIRE' | 'ADMIN';
export type StatutDemande = 'SOUMISE' | 'EN_ETUDE' | 'ACCEPTEE' | 'REFUSEE';
export type Couleur = 'VERT' | 'ORANGE' | 'ROUGE';

export interface Utilisateur {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: Role;             // <-- CHANGÉ : string → Role
  telephone?: string;
  adresse?: string;
  cin?: string;
  dateNaissance?: string;
  dateCreation?: string;  // <-- AJOUTÉ
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  user: Utilisateur;
}

export interface RegisterRequest {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  cin: string;
  telephone: string;
  adresse: string;
  dateNaissance: string;
}

export interface CreerUtilisateurRequest {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  role: Role;
}

export interface DemandeRequest {
  montant: number;
  dureeMois: number;
  revenusMensuels: number;
  chargesMensuelles: number;
  situationPro: string;
}

/** Demande vue par le client (sans la note interne). */
export interface Demande {
  id: number;
  montant: number;
  dureeMois: number;
  revenusMensuels: number;
  chargesMensuelles: number;
  situationPro: string;
  scoreRisque: number | null;
  tauxPropose: number | null;
  mensualite: number | null;
  statut: StatutDemande;
  motifDecision: string | null;
  dateSoumission: string;
}

/** Demande vue par le gestionnaire : profil du client, couleur et note interne. */
export interface DemandeDetail {
  id: number;
  clientId: number;
  clientNom: string;
  clientPrenom: string;
  clientEmail: string;
  clientCin: string;
  clientTelephone: string;
  clientAdresse: string | null;
  clientDateNaissance: string;
  clientAge: number;
  montant: number;
  dureeMois: number;
  revenusMensuels: number;
  chargesMensuelles: number;
  situationPro: string;
  scoreRisque: number | null;
  couleur: Couleur;
  tauxPropose: number | null;
  mensualite: number | null;
  statut: StatutDemande;
  motifDecision: string | null;
  commentaireInterne: string | null;
  gestionnaireNom: string | null;
  dateSoumission: string;
}

export interface DecisionRequest {
  motif: string;
  commentaireInterne: string;
}

export interface Simulation {
  montant: number;
  dureeMois: number;
  tauxAnnuel: number;
  mensualite: number;
  coutTotal: number;
  coutCredit: number;
}

export interface ParametreScoring {
  nomParametre: string;
  valeur: string;
}

export const SITUATIONS_PRO: { valeur: string; libelle: string }[] = [
  { valeur: 'CDI', libelle: 'CDI' },
  { valeur: 'FONCTIONNAIRE', libelle: 'Fonctionnaire' },
  { valeur: 'CDD', libelle: 'CDD' },
  { valeur: 'INDEPENDANT', libelle: 'Indépendant' },
  { valeur: 'RETRAITE', libelle: 'Retraité' },
  { valeur: 'ETUDIANT', libelle: 'Étudiant' },
  { valeur: 'SANS_EMPLOI', libelle: 'Sans emploi' },
];

export const LIBELLES_STATUT: Record<StatutDemande, string> = {
  SOUMISE: 'Soumise',
  EN_ETUDE: 'En étude',
  ACCEPTEE: 'Acceptée',
  REFUSEE: 'Refusée',
};

export const CLASSES_STATUT: Record<StatutDemande, string> = {
  SOUMISE: 'bg-secondary',
  EN_ETUDE: 'bg-warning text-dark',
  ACCEPTEE: 'bg-success',
  REFUSEE: 'bg-danger',
};
