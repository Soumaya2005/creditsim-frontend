import { Demande, DemandeDetail, Utilisateur } from '../core/models';

/** Données de test partagées par les fichiers .spec.ts. */
export function unClient(surcharge: Partial<Utilisateur> = {}): Utilisateur {
  return {
    id: 10,
    nom: 'Alaoui',
    prenom: 'Sara',
    email: 'sara@creditsim.com',
    role: 'CLIENT',
    cin: 'AB123456',
    telephone: '0612345678',
    adresse: 'Casablanca',
    dateNaissance: '1990-05-10',
    age: 36,
    dateCreation: '2026-12-01T10:00:00',
    ...surcharge,
  };
}

export function uneDemande(surcharge: Partial<Demande> = {}): Demande {
  return {
    id: 1,
    montant: 50000,
    dureeMois: 60,
    revenusMensuels: 15000,
    chargesMensuelles: 0,
    situationPro: 'CDI',
    scoreRisque: 88,
    tauxPropose: 7,
    mensualite: 990.06,
    statut: 'EN_ETUDE',
    motifDecision: 'Décision préliminaire automatique : ACCORD.',
    dateSoumission: '2026-12-20T09:30:00',
    analyseEnCours: false,
    ...surcharge,
  };
}

export function unDossier(surcharge: Partial<DemandeDetail> = {}): DemandeDetail {
  return {
    id: 1,
    clientId: 10,
    clientNom: 'Alaoui',
    clientPrenom: 'Sara',
    clientEmail: 'sara@creditsim.com',
    clientCin: 'AB123456',
    clientTelephone: '0612345678',
    clientAdresse: 'Casablanca',
    clientDateNaissance: '1990-05-10',
    clientAge: 36,
    montant: 50000,
    dureeMois: 60,
    revenusMensuels: 15000,
    chargesMensuelles: 0,
    situationPro: 'CDI',
    scoreRisque: 88,
    couleur: 'VERT',
    tauxPropose: 7,
    mensualite: 990.06,
    statut: 'EN_ETUDE',
    motifDecision: 'Décision préliminaire automatique : ACCORD.',
    commentaireInterne: null,
    gestionnaireNom: null,
    dateSoumission: '2026-12-20T09:30:00',
    analyseEnCours: false,
    ...surcharge,
  };
}
