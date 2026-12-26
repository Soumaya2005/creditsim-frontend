import {
  CLASSES_STATUT,
  LIBELLES_ROLE,
  LIBELLES_STATUT,
  SITUATIONS_PRO,
  StatutDemande,
} from './models';

const STATUTS: StatutDemande[] = ['SOUMISE', 'EN_ETUDE', 'ACCEPTEE', 'REFUSEE'];

describe('models', () => {
  it('chaque statut a un libellé et une classe CSS de pastille', () => {
    for (const statut of STATUTS) {
      expect(LIBELLES_STATUT[statut]).toBeTruthy();
      expect(CLASSES_STATUT[statut]).toMatch(/^statut statut-/);
    }
    expect(LIBELLES_STATUT.EN_ETUDE).toBe('En étude');
    expect(CLASSES_STATUT.ACCEPTEE).toBe('statut statut-acceptee');
  });

  it('chaque rôle a un libellé lisible', () => {
    expect(LIBELLES_ROLE).toEqual({
      CLIENT: 'Client',
      GESTIONNAIRE: 'Gestionnaire',
      ADMIN: 'Administrateur',
    });
  });

  it('les situations professionnelles sont celles que connaît le backend', () => {
    expect(SITUATIONS_PRO.map((s) => s.valeur)).toEqual([
      'CDI', 'FONCTIONNAIRE', 'CDD', 'INDEPENDANT', 'RETRAITE', 'ETUDIANT', 'SANS_EMPLOI',
    ]);
  });
});
